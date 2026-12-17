const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Session = require("../models/Session");
const Store = require("../models/Store");
async function account(req) {
  const raw = (req.headers.cookie || "")
    .split(";")
    .map((s) => s.trim())
    .find((s) => s.startsWith("billflow_token="));
  if (!raw) throw new Error("Unauthorized");
  const token = decodeURIComponent(raw.slice("billflow_token=".length));
  const p = jwt.verify(token, process.env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: "billflow",
    audience: "billflow-app",
  });
  const session = await Session.findOne({
    _id: p.sid,
    userId: p.sub,
    expiresAt: { $gt: new Date() },
  }).lean();
  const user = await User.findOne({
    _id: p.sub,
    isActive: true,
    role: "owner",
  }).lean();
  if (!session || !user || (user.authVersion ?? null) !== (session.authVersion ?? null)) {
    throw new Error("Unauthorized");
  }
  const store = await Store.findOne({ ownerId: user._id }).select("_id").lean();
  if (!store) throw new Error("Unauthorized");
  return { storeId: String(store._id), sid: String(session._id) };
}
function attachRealtime(server, app) {
  const io = new Server(server, {
    transports: ["websocket"],
    allowRequest: (req, cb) =>
      cb(null, req.headers.origin === process.env.CLIENT_URL),
    maxHttpBufferSize: 10000,
  });
  app.set("billflowIO", io);
  io.use(async (socket, next) => {
    try {
      socket.data.account = await account(socket.request);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    const room = "store:" + socket.data.account.storeId;
    socket.join(room);
    let checking = false;
    const timer = setInterval(async () => {
      if (checking) return;
      checking = true;
      try {
        const a = await account(socket.request);
        if (a.storeId !== socket.data.account.storeId) socket.disconnect(true);
      } catch {
        socket.disconnect(true);
      } finally {
        checking = false;
      }
    }, 15000);
    timer.unref?.();
    socket.on("disconnect", () => clearInterval(timer));
  });
  return io;
}
module.exports = { attachRealtime };
