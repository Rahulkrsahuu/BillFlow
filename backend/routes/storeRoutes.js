const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const {
  createStore,
  getStore,
  updateSettings,
} = require("../controllers/storeController");
const router = express.Router();
router.use(requireAuth);
router.post("/", createStore);
router.get("/me", getStore);
router.patch("/settings/:section", updateSettings);
module.exports = router;
