const express = require('express');
const authController = require('../controllers/authController');
const asyncHandler = require('../utils/asyncHandler');
const { createValidator, rules } = require('../utils/validation');
const { protect } = require('../middleware/auth');
const loginRateLimiter = require('../middleware/loginRateLimiter');

const router = express.Router();

const registerSchema = {
  body: {
    name: [rules.required('Name'), rules.string({ label: 'Name', min: 2, max: 60 })],
    email: [rules.required('Email'), rules.email()],
    password: [rules.required('Password'), rules.password()],
  },
};

const loginSchema = {
  body: {
    email: [rules.required('Email'), rules.email()],
    password: [rules.required('Password')],
  },
};

router.post('/register', createValidator(registerSchema), asyncHandler(authController.register));
router.post(
  '/login',
  loginRateLimiter,
  createValidator(loginSchema),
  asyncHandler(authController.login)
);
router.get('/me', protect, asyncHandler(authController.me));

module.exports = router;
