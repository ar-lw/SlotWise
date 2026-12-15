const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { config } = require('../config/env');

/** 404 for unknown API routes. */
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} does not exist`));
}

/**
 * Central error handler. Turns known errors into the standard error envelope
 * and hides internal details in production.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let errors = err.errors;

  // Mongoose schema validation -> 400 with per-field errors.
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Please fix the highlighted fields';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Bad ObjectId, e.g. /api/resources/abc
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = 'Invalid identifier';
    errors = [{ field: err.path, message: `${err.path} is not valid` }];
  }

  // Unique index violation (duplicate email, duplicate lock document).
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message =
      field === 'email'
        ? 'An account with this email already exists'
        : 'This record already exists';
    errors = [{ field, message }];
  }

  // JSON body parse errors from express.json()
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  if (statusCode >= 500) {
    // Log the real error for the developer, but do not leak it.
    console.error('[error]', err);
    if (config.env === 'production') {
      message = 'Something went wrong on our side. Please try again.';
      errors = undefined;
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}

module.exports = { errorHandler, notFoundHandler };
