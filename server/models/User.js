const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    // Never store the real password. `select: false` keeps the hash out of
    // normal queries so it cannot leak by accident.
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    // Role is assigned by the server only. Registration always creates a
    // "member"; admins come from the seed script.
    role: {
      type: String,
      enum: ['member', 'admin'],
      default: 'member',
      index: true,
    },
  },
  { timestamps: true }
);

/** Hash a plain password so the controller never touches bcrypt directly. */
userSchema.statics.hashPassword = function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
};

/** Compare a plain password with the stored hash. */
userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

/** Shape sent to clients. */
userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
