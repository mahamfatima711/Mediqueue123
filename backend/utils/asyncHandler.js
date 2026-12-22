// Wraps async controllers so rejected service errors reach errorMiddleware.
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
