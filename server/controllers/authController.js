const authService = require('../services/authService');
const { sendSuccess } = require('../utils/response');

/** POST /api/auth/register */
async function register(req, res) {
  const { name, email, password } = req.body;
  const result = await authService.register({ name, email, password });
  return sendSuccess(res, 201, result, 'Welcome to SlotWise');
}

/** POST /api/auth/login */
async function login(req, res) {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  return sendSuccess(res, 200, result, 'Logged in successfully');
}

/** GET /api/auth/me */
async function me(req, res) {
  const user = await authService.getCurrentUser(req.user._id);
  return sendSuccess(res, 200, { user });
}

module.exports = { register, login, me };
