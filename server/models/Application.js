const mongoose = require('mongoose');
const {
  STATUSES,
  PRIORITIES,
  WORK_MODES,
  SOURCES,
  CURRENCIES,
  INTERVIEW_TYPES,
  INTERVIEW_STATUSES,
} = require('../config/constants');

const interviewRoundSchema = new mongoose.Schema(
  {
    round: { type: String, required: true, trim: true, maxlength: 100 },
    date: { type: Date, required: true },
    type: { type: String, enum: INTERVIEW_TYPES, default: 'Technical' },
    interviewer: { type: String, trim: true, maxlength: 120, default: '' },
    status: { type: String, enum: INTERVIEW_STATUSES, default: 'Scheduled' },
    meetingLink: { type: String, trim: true, maxlength: 500, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true }
);

const timelineEntrySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['created', 'status_change', 'note', 'interview', 'updated'],
      required: true,
    },
    fromStatus: { type: String, default: null },
    toStatus: { type: String, default: null },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 140 },
    status: {
      type: String,
      required: true,
      enum: STATUSES,
      default: 'Applied',
    },
    priority: {
      type: String,
      enum: PRIORITIES,
      default: 'Medium',
    },
    workMode: {
      type: String,
      enum: WORK_MODES,
      default: 'Hybrid',
    },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    salaryMin: { type: Number, min: 0, default: null },
    salaryMax: { type: Number, min: 0, default: null },
    currency: { type: String, enum: CURRENCIES, default: 'INR' },
    source: { type: String, enum: SOURCES, default: 'LinkedIn' },
    jobUrl: { type: String, trim: true, maxlength: 500, default: '' },
    resumeVersion: { type: String, trim: true, maxlength: 100, default: '' },
    contact: {
      name: { type: String, trim: true, maxlength: 100, default: '' },
      email: { type: String, trim: true, lowercase: true, maxlength: 150, default: '' },
      role: { type: String, trim: true, maxlength: 100, default: '' },
    },
    tags: {
      type: [{ type: String, trim: true, maxlength: 32 }],
      default: [],
      validate: [(arr) => arr.length <= 12, 'Maximum 12 tags allowed'],
    },
    appliedDate: { type: Date, required: true },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    interviews: { type: [interviewRoundSchema], default: [] },
    timeline: { type: [timelineEntrySchema], default: [] },
  },
  { timestamps: true }
);

// Compound indexes tuned for dashboard stats, filtering, and pagination
applicationSchema.index({ user: 1, appliedDate: -1 });
applicationSchema.index({ user: 1, status: 1, updatedAt: -1 });
applicationSchema.index({ user: 1, followUpDate: 1 });
applicationSchema.index({ user: 1, priority: 1 });
applicationSchema.index({ user: 1, company: 'text', role: 'text', notes: 'text', location: 'text' });

module.exports = mongoose.model('Application', applicationSchema);
