// 404 for unknown /api routes (used by teammate's App.js)
export const notFound = (req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => {
  // Duplicate unique field (email, transactionId, ...)
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'Already exists' });

  // Mongoose validation (bad enum, missing required field, ...)
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ success: false, message: Object.values(errors)[0] || 'Validation failed', errors });
  }

  // Malformed ids
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: `Invalid ${err.path}` });

  // Bad or expired login token
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status >= 500 && !err.status && !err.statusCode ? 'Server error' : err.message,
    ...(err.errors && { errors: err.errors }),
  });
};

export default errorHandler;