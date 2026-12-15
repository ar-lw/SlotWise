const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { config } = require('../config/env');

function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

/**
 * Register a member. The role is hard-coded to "member" here: accepting a
 * role from the request body would let anyone make themselves an admin.
 */
async function register({ name, email, password }) {
  const normalisedEmail = String(email).trim().toLowerCase();

  const existing = await User.findOne({ email: normalisedEmail }).lean();
  if (existing) {
    throw ApiError.conflict('An account with this email already exists', [
      { field: 'email', message: 'This email is already registered' },
    ]);
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name: String(name).trim(),
    email: normalisedEmail,
    passwordHash,
    role: 'member',
  });

  return { token: signToken(user), user: user.toPublicJSON() };
}

async function login({ email, password }) {
  const normalisedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalisedEmail }).select('+passwordHash');

  // Same message for "no such user" and "wrong password" so the API does not
  // reveal which emails are registered.
  if (!user) throw ApiError.unauthorized('Email or password is incorrect');

  const matches = await user.comparePassword(password);
  if (!matches) throw ApiError.unauthorized('Email or password is incorrect');

  return { token: signToken(user), user: user.toPublicJSON() };
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.unauthorized('This account no longer exists');
  return user.toPublicJSON();
}

module.exports = { register, login, getCurrentUser };
