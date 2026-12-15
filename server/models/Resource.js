const mongoose = require('mongoose');
const { RESOURCE_CATEGORIES } = require('../utils/bookingRules');

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Resource name is required'],
      trim: true,
      minlength: [2, 'Resource name must be at least 2 characters'],
      maxlength: [80, 'Resource name must be at most 80 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description must be at most 500 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: RESOURCE_CATEGORIES,
        message: 'Choose a valid category',
      },
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [120, 'Location must be at most 120 characters'],
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: [1, 'Capacity must be at least 1'],
      max: [1000, 'Capacity must be at most 1000'],
    },
    // Operating hours as wall-clock "HH:mm" strings. Bookings must fit inside.
    openTime: {
      type: String,
      required: [true, 'Opening time is required'],
      default: '08:00',
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Opening time must be HH:mm'],
    },
    closeTime: {
      type: String,
      required: [true, 'Closing time is required'],
      default: '20:00',
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Closing time must be HH:mm'],
    },
    // Soft delete: inactive resources disappear from member browsing but keep
    // their booking history intact.
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Name is used by search and sorting.
resourceSchema.index({ name: 1 });

// Expose `id` (string) instead of `_id` in API responses so the client
// always works with one identifier shape.
resourceSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

module.exports = mongoose.model('Resource', resourceSchema);
