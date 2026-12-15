const { MemoryStore, rateLimit } = require('express-rate-limit');

const store = new MemoryStore();
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store,
  handler(req, res) {
    return res.status(429).json({
      success: false,
      message: 'Too many login attempts. Please try again later.',
    });
  },
});

loginRateLimiter.resetAllForTests = () => store.resetAll();

module.exports = loginRateLimiter;
