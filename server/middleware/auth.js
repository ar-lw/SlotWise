const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { config } = require('../config/env');

/** Read a Bearer token from the Authorization header. */
function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/**
 * Require a valid JWT. Loads the user from the database on every request so a
 * deleted or demoted account cannot keep using an old token.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized('Please log in to continue');

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Your session expired. Please log in again.'
        : 'Invalid session. Please log in again.';
    throw ApiError.unauthorized(message);
  }

  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('This account no longer exists');

  req.user = user;
  return next();
});

/** Allow only the listed roles. Must run after `protect`. */
function authorize(...roles) {
  return function roleCheck(req, res, next) {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('This action is restricted to administrators'));
    }
    return next();
  };
}

const adminOnly = [protect, authorize('admin')];

module.exports = { protect, authorize, adminOnly, extractToken };
