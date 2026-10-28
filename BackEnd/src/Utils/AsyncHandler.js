// Express 4 doesn't catch rejected promises from async handlers - this forwards them to ErrorHandler.
// Exported both ways: `import { asyncHandler }` (traveller/admin code) and `import asyncHandler` (agency code).
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
