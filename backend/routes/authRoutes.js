const express = require("express");
const auth = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { registerRules, loginRules, passwordRules, accountRules } = require("../validators/authValidator");

const router = express.Router();

router.post("/register", registerRules, validate, auth.register);
router.post("/login", loginRules, validate, auth.login);
router.get("/me", protect, auth.me);
router.put("/password", protect, passwordRules, validate, auth.changePassword);
router.put("/account", protect, accountRules, validate, auth.updateAccount);

module.exports = router;
