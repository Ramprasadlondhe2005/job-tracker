const Application = require('../models/Application');

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const validateApplication = (req, res, next) => {
  const body = req.body || {};
  const isCreate = req.method === 'POST';
  const errors = [];

  if (isCreate) {
    if (!body.company || !String(body.company).trim()) errors.push('Company is required');
    if (!body.role || !String(body.role).trim()) errors.push('Role is required');
    if (!body.status || !STATUSES.includes(body.status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
    if (!body.appliedDate || isNaN(new Date(body.appliedDate).getTime())) errors.push('Applied date is required and must be a valid date');
  } else if (Object.keys(body).length === 0) {
    return res.status(400).json({ errors: ['At least one field is required'] });
  }

  if (isCreate) {
    // continue checks
  } else if (Object.keys(body).length > 0) {
    if (body.company !== undefined && !String(body.company).trim()) errors.push('Company cannot be empty');
    if (body.role !== undefined && !String(body.role).trim()) errors.push('Role cannot be empty');
    if (body.status !== undefined && !STATUSES.includes(body.status)) errors.push(`Status must be one of: ${STATUSES.join(', ')}`);
    if (body.appliedDate !== undefined && isNaN(new Date(body.appliedDate).getTime())) errors.push('Applied date must be a valid date');
  }

  if (body.followUpDate !== undefined && isNaN(new Date(body.followUpDate).getTime())) {
    errors.push('Follow up date must be a valid date');
  }

  if (errors.length) {
    return res.status(400).json({ errors });
  }

  next();
};

const getApplications = async (req, res, next) => {
  try {
    const keyword = req.query.q || req.query.search;
    const status = req.query.status;
    const filter = {};

    if (keyword) {
      const regex = new RegExp(escapeRegex(String(keyword)), 'i');
      filter.$or = [{ company: regex }, { role: regex }];
    }

    if (status) {
      filter.status = status;
    }

    const data = await Application.find(filter).sort({ appliedDate: -1 });
    res.json({ data });
  } catch (err) {
    next(err);
  }
};

const getApplication = async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id);
    if (!app) {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.json({ data: app });
  } catch (err) {
    next(err);
  }
};

const createApplication = async (req, res, next) => {
  try {
    const { company, role, status, appliedDate, followUpDate, notes } = req.body;
    const app = await Application.create({ company, role, status, appliedDate, followUpDate, notes });
    res.status(201).json({ data: app });
  } catch (err) {
    next(err);
  }
};

const updateApplication = async (req, res, next) => {
  try {
    const { company, role, status, appliedDate, followUpDate, notes } = req.body;
    const updates = {};

    if (company !== undefined) updates.company = company;
    if (role !== undefined) updates.role = role;
    if (status !== undefined) updates.status = status;
    if (appliedDate !== undefined) updates.appliedDate = appliedDate;
    if (followUpDate !== undefined) updates.followUpDate = followUpDate;
    if (notes !== undefined) updates.notes = notes;

    const app = await Application.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true });

    if (!app) {
      return res.status(404).json({ message: 'Application not found' });
    }

    res.json({ data: app });
  } catch (err) {
    next(err);
  }
};

const deleteApplication = async (req, res, next) => {
  try {
    const app = await Application.findByIdAndDelete(req.params.id);
    if (!app) {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.json({ message: 'Application deleted' });
  } catch (err) {
    next(err);
  }
};

const getStats = async (req, res, next) => {
  try {
    const total = await Application.countDocuments();

    const byStatus = {};
    for (const s of STATUSES) {
      byStatus[s] = await Application.countDocuments({ status: s });
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const overdue = await Application.countDocuments({ followUpDate: { $lt: startOfToday } });

    res.json({ data: { total, byStatus, overdue } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  validateApplication,
  getApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  getStats,
};
