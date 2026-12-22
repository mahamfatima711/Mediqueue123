// Uniform JSON error rendering: validation arrays, typed HttpErrors,
// Postgres unique violations, and anything unexpected.
const { HttpError } = require("../utils/httpError");

const notFound = (req, res) =>
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found.` });

const errorHandler = (err, req, res, next) => {
  if (err && err.code === "23505") {
    return res.status(409).json({ success: false, message: "Duplicate record rejected by a database constraint." });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ success: false, message: err.message, code: err.code || undefined });
  }
  console.error("Unhandled error:", err);
  return res.status(500).json({ success: false, message: "Internal server error." });
};

module.exports = { notFound, errorHandler };
