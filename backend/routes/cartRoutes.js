const router = require("express").Router();
const requireAuth = require("../middleware/authMiddleware");
const { requireStore } = require("../controllers/productController");
const c = require("../controllers/cartController");
router.use(requireAuth, requireStore);
router.get("/", c.get);
router.post("/change", c.change);
module.exports = router;
