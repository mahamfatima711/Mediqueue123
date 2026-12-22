// protect: verifies the Bearer JWT and attaches { id, role } to req.user.
// authorize(...roles): role gate that must run after protect.
const { verifyToken } = require("../utils/tokenUtils");

const protect = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "No token. Access denied." });
  }
  try {
    req.user = verifyToken(header.split(" ")[1]);
    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === "TokenExpiredError" ? "Token expired. Please log in again." : "Invalid token.",
    });
  }
};

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Requires role: ${roles.join(" or ")}`,
    });
  }
  return next();
};

module.exports = { protect, authorize };
