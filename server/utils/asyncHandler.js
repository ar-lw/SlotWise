/**
 * Wrap async route handlers so rejected promises reach Express' error
 * handler. Without this every controller needs its own try/catch.
 */
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
