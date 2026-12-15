const express = require('express');
const bookingController = require('../controllers/bookingController');
const asyncHandler = require('../utils/asyncHandler');
const { createValidator, rules } = require('../utils/validation');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Every booking route requires a signed-in user.
router.use(protect);

const createSchema = {
  body: {
    resourceId: [rules.required('Resource'), rules.objectId('Resource')],
    date: [rules.required('Date'), rules.date('Date')],
    startTime: [rules.required('Start time'), rules.time('Start time')],
    endTime: [rules.required('End time'), rules.time('End time')],
    purpose: [
      rules.required('Purpose'),
      rules.string({ label: 'Purpose', min: 5, max: 300 }),
    ],
  },
};

const availabilitySchema = {
  query: {
    resourceId: [rules.required('Resource'), rules.objectId('Resource')],
    date: [rules.required('Date'), rules.date('Date')],
  },
};

// Specific paths first so ":id" cannot swallow them.
router.get('/availability', createValidator(availabilitySchema), asyncHandler(bookingController.availability));
router.get('/my', asyncHandler(bookingController.myBookings));
router.get('/my/stats', asyncHandler(bookingController.myStats));
router.get('/', authorize('admin'), asyncHandler(bookingController.listAll));

router.post('/', createValidator(createSchema), asyncHandler(bookingController.create));
router.get('/:id', asyncHandler(bookingController.getOne));

router.patch('/:id/cancel', asyncHandler(bookingController.cancel));

router.put(
  '/:id',
  createValidator({
    body: {
      date: [rules.required('Date'), rules.date('Date')],
      startTime: [rules.required('Start time'), rules.time('Start time')],
      endTime: [rules.required('End time'), rules.time('End time')],
    },
  }),
  asyncHandler(bookingController.reschedule)
);

module.exports = router;
