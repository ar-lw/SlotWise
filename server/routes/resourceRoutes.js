const express = require('express');
const resourceController = require('../controllers/resourceController');
const asyncHandler = require('../utils/asyncHandler');
const { createValidator, rules } = require('../utils/validation');
const { protect, authorize } = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const { RESOURCE_CATEGORIES } = require('../utils/bookingRules');

const router = express.Router();

const resourceFields = {
  name: [rules.required('Name'), rules.string({ label: 'Name', min: 2, max: 80 })],
  description: [
    rules.required('Description'),
    rules.string({ label: 'Description', min: 5, max: 500 }),
  ],
  category: [rules.required('Category'), rules.oneOf(RESOURCE_CATEGORIES, 'Category')],
  location: [rules.required('Location'), rules.string({ label: 'Location', max: 120 })],
  capacity: [
    rules.required('Capacity'),
    rules.integer({ label: 'Capacity', min: 1, max: 1000 }),
  ],
  openTime: [rules.required('Opening time'), rules.time('Opening time')],
  closeTime: [rules.required('Closing time'), rules.time('Closing time')],
};

// Public (with optional auth so admins can ask for inactive resources).
router.get('/', optionalAuth, asyncHandler(resourceController.list));
router.get('/:id', optionalAuth, asyncHandler(resourceController.getOne));

// Admin only.
router.post(
  '/',
  protect,
  authorize('admin'),
  createValidator({ body: resourceFields }),
  asyncHandler(resourceController.create)
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  asyncHandler(resourceController.update)
);

router.patch(
  '/:id/status',
  protect,
  authorize('admin'),
  createValidator({ body: { isActive: [rules.required('Status'), rules.boolean('Status')] } }),
  asyncHandler(resourceController.updateStatus)
);

module.exports = router;
