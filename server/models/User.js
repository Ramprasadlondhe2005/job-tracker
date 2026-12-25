const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { CURRENCIES } = require('../config/constants');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    weeklyGoal: {
      type: Number,
      default: 10,
      min: 1,
      max: 100,
    },
    defaultCurrency: {
      type: String,
      enum: CURRENCIES,
      default: 'INR',
    },
    targetRole: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    weeklyGoal: this.weeklyGoal,
    defaultCurrency: this.defaultCurrency,
    targetRole: this.targetRole,
    isDemo: this.isDemo,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
