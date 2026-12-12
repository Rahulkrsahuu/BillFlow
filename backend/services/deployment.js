"use strict";
const fs = require("node:fs");
const path = require("node:path");
const DIST = path.resolve(__dirname, "../../frontend/dist");
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);
function settings(env = process.env) {
  if (env.SERVE_FRONTEND !== "true") return null;
  if (env.NODE_ENV !== "production")
    throw new Error("SERVE_FRONTEND requires NODE_ENV=production");
  const raw = env.CLIENT_URL || env.RENDER_EXTERNAL_URL;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(
      "Set CLIENT_URL or RENDER_EXTERNAL_URL to the public HTTPS origin",
    );
  }
  if (
    url.protocol !== "https:" ||
    raw !== url.origin ||
    url.username ||
    url.password
  )
    throw new Error(
      "Public origin must be exact HTTPS origin without trailing slash",
    );
  if (
    typeof env.JWT_SECRET !== "string" ||
    Buffer.byteLength(env.JWT_SECRET) < 32 ||
    /^(change.?me|your.?secret|replace.?me)/i.test(env.JWT_SECRET)
  )
    throw new Error("Set a strong random JWT_SECRET (at least 32 bytes)");
  if (!/^mongodb(?:\+srv)?:\/\//.test(env.MONGO_URI || ""))
    throw new Error("Set MONGO_URI");
  const hops = env.TRUST_PROXY_HOPS === undefined ? "0" : env.TRUST_PROXY_HOPS;
  if (!/^[0-3]$/.test(hops))
    throw new Error(
      "TRUST_PROXY_HOPS must be 0, 1, 2 or 3; verify actual proxy topology",
    );
  return { origin: url.origin, hops: Number(hops) };
}
function configureEnvironment(env = process.env) {
  const config = settings(env);
  if (config) env.CLIENT_URL = config.origin;
  return config;
}
function isApi(url) {
  return /^\/(?:api|socket\.io)(?:\/|$)/i.test(url);
}
function isNavigation(req) {
  return (
    ["GET", "HEAD"].includes(req.method) &&
    !isApi(req.path) &&
    !req.path.split("/").some((s) => s.startsWith(".")) &&
    !path.posix.extname(req.path) &&
    /(?:^|,|\s)text\/html(?:[;,\s]|$)/i.test(req.get("accept") || "")
  );
}
function apiPolicy(req, res, next) {
  res.set("Cache-Control", "no-store, private");
  if (!SAFE.has(req.method) && req.get("origin") !== process.env.CLIENT_URL)
    return res
      .status(403)
      .json({ success: false, message: "Request origin not allowed" });
  next();
}
function installSecurity(app, config, mongoose) {
  if (!config) return;
  const { rateLimit } = require("express-rate-limit");
  app.disable("x-powered-by");
  app.set("trust proxy", config.hops || false);
  app.use("/api", apiPolicy);
  // Auth endpoints only. Do not rate-limit normal cart polling or checkout retries here.
  for (const [route, limit] of [
    ["login", 30],
    ["register", 10],
  ]) {
    app.post(
      "/api/auth/" + route,
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: {
          success: false,
          message: "Too many attempts. Try again later.",
        },
      }),
    );
  }
  app.get("/api/ready", async (_req, res) => {
    try {
      if (mongoose.connection.readyState !== 1) throw new Error();
      const hello = await mongoose.connection.db
        .admin()
        .command({ hello: 1 }, { timeoutMS: 2500 });
      if (
        !hello.isWritablePrimary ||
        !(hello.setName || hello.msg === "isdbgrid")
      )
        throw new Error();
      res.json({ success: true, status: "ready" });
    } catch {
      res.status(503).json({ success: false, status: "unavailable" });
    }
  });
}
function assertFrontend(config, dist = DIST) {
  if (config && !fs.existsSync(path.join(dist, "index.html")))
    throw new Error(
      "Missing frontend/dist/index.html; run frontend npm run build",
    );
}
function installFrontend(app, config, dist = DIST) {
  if (!config) return;
  assertFrontend(config, dist);
  const express = require("express");
  const helmet = require("helmet");
  const websocket = config.origin.replace(/^https:/, "wss:");
  const headers = helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", websocket],
      fontSrc: ["'self'", "data:"],
      mediaSrc: ["'self'", "blob:"],
      workerSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  });
  const serve = express.static(dist, {
    index: false,
    dotfiles: "ignore",
    redirect: false,
    setHeaders(res, file) {
      const relative = path.relative(dist, file).split(path.sep).join("/");
      res.setHeader(
        "Cache-Control",
        relative.startsWith("assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      );
    },
  });
  app.use((req, res, next) => {
    if (isApi(req.path)) return next();
    res.set(
      "Permissions-Policy",
      "camera=(self), microphone=(), geolocation=()",
    );
    headers(req, res, () => serve(req, res, next));
  });
  app.use((req, res, next) => {
    if (!isNavigation(req)) return next();
    res.set("Cache-Control", "no-cache");
    res.sendFile(path.join(dist, "index.html"), (err) => {
      if (err) next(err);
    });
  });
}
module.exports = {
  settings,
  configureEnvironment,
  isApi,
  isNavigation,
  apiPolicy,
  installSecurity,
  assertFrontend,
  installFrontend,
};
