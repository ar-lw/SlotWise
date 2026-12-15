const mongoose = require('mongoose');
const { config } = require('../config/env');
const { zonedDateTimeToUtc } = require('../utils/dateTime');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    resource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resource',
      required: true,
    },
    // Calendar day, "YYYY-MM-DD". Kept as a string so it is timezone-neutral
    // and compares exactly with another day.
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    // Wall-clock "HH:mm" strings. Zero padded, so string comparison in
    // MongoDB matches chronological comparison.
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be HH:mm'],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'End time must be HH:mm'],
    },
    // Derived UTC timestamps: used for sorting, "upcoming" queries and the
    // "is this in the past?" rule. Built from the wall-clock date and times in
    // the configured timezone. Never accepted from the client.
    startsAt: { type: Date, required: true },
    endsAt: { type: Date, required: true },
    purpose: {
      type: String,
      required: [true, 'Purpose is required'],
      trim: true,
      minlength: [5, 'Purpose must be at least 5 characters'],
      maxlength: [300, 'Purpose must be at most 300 characters'],
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
    cancelledAt: { type: Date, default: null },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
  },
  { timestamps: true }
);

/**
 * The hot path of the whole app: "does this new booking overlap an existing
 * one for the same resource on the same day?". This compound index lets Mongo
 * answer it by scanning only the bookings of one resource on one day.
 */
bookingSchema.index({ resource: 1, date: 1, status: 1 });
// "My bookings" list and dashboard summaries.
bookingSchema.index({ user: 1, startsAt: -1 });
// Admin lists and upcoming-booking queries.
bookingSchema.index({ startsAt: -1 });
bookingSchema.index({ status: 1, startsAt: 1 });

/**
 * Build the derived timestamps from date + times before validation runs,
 * so a manually constructed booking (e.g. in a seed script) stays consistent.
 */
bookingSchema.pre('validate', function setDerivedTimes(next) {
  if (this.date && this.startTime && this.endTime) {
    // Wall-clock time in the configured timezone -> real UTC instant.
    this.startsAt = zonedDateTimeToUtc(this.date, this.startTime, config.timeZone);
    this.endsAt = zonedDateTimeToUtc(this.date, this.endTime, config.timeZone);
  }
  next();
});

module.exports = mongoose.model('Booking', bookingSchema);
