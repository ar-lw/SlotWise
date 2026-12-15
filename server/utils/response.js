/**
 * Consistent API envelopes.
 *
 * Success: { success: true, message?, data }
 * Error:   { success: false, message, errors? }
 */
function sendSuccess(res, statusCode, data, message) {
  const body = { success: true, data };
  if (message) body.message = message;
  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess };
