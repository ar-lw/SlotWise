const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/env');
const { extractToken } = require('./auth');

/**
 * Attach req.user when a valid token is present, but never fail.
 * Used by public endpoints that show extra data to signed-in users
 * (for example, admins listing inactive resources).
 */
async function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (user) req.user = user;
  } catch (error) {
    // Ignore invalid tokens on public routes.
  }
  return next();
}

module.exports = optionalAuth;
