const { isValidDate, isValidTime } = require('./dateTime');

/**
 * Tiny declarative validator. Each rule is a function (value) => error|null.
 * This keeps route files short and readable without adding a dependency.
 */
const rules = {
  required: (label = 'This field') => (value) =>
    value === undefined || value === null || value === ''
      ? `${label} is required`
      : null,

  string: ({ label = 'This field', min = 1, max = 255 } = {}) => (value) => {
    if (typeof value !== 'string') return `${label} must be text`;
    const trimmed = value.trim();
    if (trimmed.length < min) return `${label} must be at least ${min} characters`;
    if (trimmed.length > max) return `${label} must be at most ${max} characters`;
    return null;
  },

  email: (label = 'Email') => (value) => {
    if (typeof value !== 'string') return `${label} is required`;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
      ? null
      : 'Enter a valid email address';
  },

  password: (label = 'Password') => (value) => {
    if (typeof value !== 'string' || value.length < 8) {
      return `${label} must be at least 8 characters`;
    }
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
      return `${label} must contain both letters and numbers`;
    }
    return null;
  },

  oneOf: (values, label = 'Value') => (value) =>
    values.includes(value) ? null : `${label} must be one of: ${values.join(', ')}`,

  boolean: (label = 'Value') => (value) =>
    typeof value === 'boolean' ? null : `${label} must be true or false`,

  integer: ({ label = 'Value', min = 0, max = Number.MAX_SAFE_INTEGER } = {}) => (value) => {
    const number = Number(value);
    if (!Number.isInteger(number)) return `${label} must be a whole number`;
    if (number < min) return `${label} must be at least ${min}`;
    if (number > max) return `${label} must be at most ${max}`;
    return null;
  },

  time: (label = 'Time') => (value) =>
    isValidTime(value) ? null : `${label} must be a valid HH:mm time`,

  date: (label = 'Date') => (value) =>
    isValidDate(value) ? null : `${label} must be a valid YYYY-MM-DD date`,

  objectId: (label = 'ID') => (value) =>
    typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value)
      ? null
      : `${label} is not valid`,
};

/**
 * createValidator({ body: { email: [rules.required('Email'), rules.email()] } })
 * Returns 400 with a field-by-field error list on the first failure per field.
 */
function createValidator(schema) {
  return function validate(req, res, next) {
    const errors = [];

    Object.entries(schema).forEach(([source, fields]) => {
      const data = req[source] || {};
      Object.entries(fields).forEach(([field, fieldRules]) => {
        for (const rule of fieldRules) {
          const message = rule(data[field]);
          if (message) {
            errors.push({ field, message });
            break;
          }
        }
      });
    });

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Please fix the highlighted fields',
        errors,
      });
    }
    return next();
  };
}

module.exports = { rules, createValidator };
