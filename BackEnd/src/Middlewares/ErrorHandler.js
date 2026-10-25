// ErrorHandler.js
const errorHandler = (err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'Already exists' });

  // Mongoose validation (bad enum, missing required field, ...)
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ success: false, message: Object.values(errors)[0] || 'Validation failed', errors });
  }
  // Malformed ids
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: `Invalid ${err.path}` });

  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' });
};
export default errorHandler;