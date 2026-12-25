const mongoose = require('mongoose');
const Application = require('../models/Application');
const {
  STATUSES,
  PRIORITIES,
  WORK_MODES,
  SOURCES,
  TERMINAL_STATUSES,
  RESPONSE_STATUSES,
  INTERVIEW_STAGE_STATUSES,
} = require('../config/constants');
const { applicationsToCsv, parseCsv } = require('../utils/csv');
const { createApplicationSchema } = require('../utils/validationSchemas');
const { buildSampleApplications } = require('../utils/sampleData');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getStartOfTodayUTC() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

const SORT_FIELDS = {
  appliedDate: 'appliedDate',
  followUpDate: 'followUpDate',
  company: 'company',
  role: 'role',
  status: 'status',
  priority: 'priority',
  updatedAt: 'updatedAt',
  createdAt: 'createdAt',
  salaryMax: 'salaryMax',
};

const getApplications = async (req, res, next) => {
  try {
    const {
      q,
      search,
      status,
      priority,
      workMode,
      source,
      tag,
      overdue,
      sortBy = 'appliedDate',
      sortOrder = 'desc',
      page = '1',
      limit = '50',
    } = req.query;

    const filter = { user: req.user._id };

    const keyword = (q || search || '').trim();
    if (keyword) {
      const regex = new RegExp(escapeRegex(keyword), 'i');
      filter.$or = [
        { company: regex },
        { role: regex },
        { location: regex },
        { tags: regex },
        { notes: regex },
      ];
    }

    if (status) {
      const list = String(status)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => STATUSES.includes(s));
      if (list.length === 1) filter.status = list[0];
      else if (list.length > 1) filter.status = { $in: list };
      else return res.status(400).json({ message: 'Invalid status filter value' });
    }

    if (priority) {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Invalid priority filter value' });
      }
      filter.priority = priority;
    }

    if (workMode) {
      if (!WORK_MODES.includes(workMode)) {
        return res.status(400).json({ message: 'Invalid work mode filter value' });
      }
      filter.workMode = workMode;
    }

    if (source) {
      if (!SOURCES.includes(source)) {
        return res.status(400).json({ message: 'Invalid source filter value' });
      }
      filter.source = source;
    }

    if (tag) {
      filter.tags = String(tag).trim();
    }

    if (overdue === 'true') {
      filter.followUpDate = { $ne: null, $lt: getStartOfTodayUTC() };
      filter.status = filter.status
        ? filter.status
        : { $nin: TERMINAL_STATUSES };
    }

    const safeSortField = SORT_FIELDS[sortBy] || 'appliedDate';
    const safeOrder = sortOrder === 'asc' ? 1 : -1;
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (safePage - 1) * safeLimit;

    const [data, total] = await Promise.all([
      Application.find(filter)
        .sort({ [safeSortField]: safeOrder, createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Application.countDocuments(filter),
    ]);

    res.json({
      data,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getApplication = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id }).lean();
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
    const payload = req.validatedBody;
    const app = await Application.create({
      ...payload,
      user: req.user._id,
      timeline: [
        {
          type: 'created',
          toStatus: payload.status,
          message: `Application created (${payload.status}) via ${payload.source || 'LinkedIn'}`,
          createdAt: new Date(),
        },
      ],
    });
    res.status(201).json({ data: app });
  } catch (err) {
    next(err);
  }
};

const updateApplication = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }

    const existing = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const updates = req.validatedBody;
    const prevStatus = existing.status;

    Object.entries(updates).forEach(([key, value]) => {
      if (key === 'contact' && value) {
        existing.contact = {
          name: value.name ?? existing.contact?.name ?? '',
          email: value.email ?? existing.contact?.email ?? '',
          role: value.role ?? existing.contact?.role ?? '',
        };
      } else if (value !== undefined) {
        existing[key] = value;
      }
    });

    // Cross-check salary range after merging existing values
    if (
      existing.salaryMin !== null &&
      existing.salaryMax !== null &&
      existing.salaryMax < existing.salaryMin
    ) {
      return res.status(400).json({
        message: 'Maximum salary must be greater than or equal to minimum salary',
      });
    }

    if (updates.status && updates.status !== prevStatus) {
      existing.timeline.push({
        type: 'status_change',
        fromStatus: prevStatus,
        toStatus: updates.status,
        message: `Moved from ${prevStatus} to ${updates.status}`,
        createdAt: new Date(),
      });
    } else {
      existing.timeline.push({
        type: 'updated',
        message: 'Updated application details',
        createdAt: new Date(),
      });
    }

    await existing.save();
    res.json({ data: existing });
  } catch (err) {
    next(err);
  }
};

const updateStatus = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const { status, note } = req.validatedBody;

    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const prevStatus = app.status;
    if (prevStatus !== status || note) {
      app.status = status;
      app.timeline.push({
        type: prevStatus !== status ? 'status_change' : 'note',
        fromStatus: prevStatus !== status ? prevStatus : null,
        toStatus: status,
        message: note || `Moved from ${prevStatus} to ${status}`,
        createdAt: new Date(),
      });
      await app.save();
    }

    res.json({ data: app });
  } catch (err) {
    next(err);
  }
};

const deleteApplication = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const app = await Application.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!app) {
      return res.status(404).json({ message: 'Application not found' });
    }
    res.json({ message: 'Application deleted', id: app._id });
  } catch (err) {
    next(err);
  }
};

const bulkAction = async (req, res, next) => {
  try {
    const { ids, action, status } = req.validatedBody;
    const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));

    if (action === 'delete') {
      const result = await Application.deleteMany({ _id: { $in: objectIds }, user: req.user._id });
      return res.json({ message: `Deleted ${result.deletedCount} applications`, count: result.deletedCount });
    }

    const result = await Application.updateMany(
      { _id: { $in: objectIds }, user: req.user._id, status: { $ne: status } },
      {
        $set: { status },
        $push: {
          timeline: {
            type: 'status_change',
            toStatus: status,
            message: `Bulk moved to ${status}`,
            createdAt: new Date(),
          },
        },
      }
    );

    res.json({ message: `Updated ${result.modifiedCount} applications to ${status}`, count: result.modifiedCount });
  } catch (err) {
    next(err);
  }
};

const addNote = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });

    app.timeline.push({
      type: 'note',
      message: req.validatedBody.message,
      createdAt: new Date(),
    });
    await app.save();
    res.status(201).json({ data: app });
  } catch (err) {
    next(err);
  }
};

const addInterview = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });

    app.interviews.push(req.validatedBody);
    app.timeline.push({
      type: 'interview',
      message: `Scheduled interview: ${req.validatedBody.round} (${req.validatedBody.type})`,
      createdAt: new Date(),
    });

    if (['Wishlist', 'Applied', 'Screening'].includes(app.status)) {
      const prevStatus = app.status;
      app.status = 'Interview';
      app.timeline.push({
        type: 'status_change',
        fromStatus: prevStatus,
        toStatus: 'Interview',
        message: 'Auto-moved to Interview after scheduling round',
        createdAt: new Date(),
      });
    }

    await app.save();
    res.status(201).json({ data: app });
  } catch (err) {
    next(err);
  }
};

const updateInterview = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.roundId)) {
      return res.status(400).json({ message: 'Invalid ID' });
    }
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });

    const round = app.interviews.id(req.params.roundId);
    if (!round) return res.status(404).json({ message: 'Interview round not found' });

    Object.entries(req.validatedBody).forEach(([k, v]) => {
      if (v !== undefined) round[k] = v;
    });

    app.timeline.push({
      type: 'interview',
      message: `Updated interview "${round.round}" (${round.status})`,
      createdAt: new Date(),
    });

    await app.save();
    res.json({ data: app });
  } catch (err) {
    next(err);
  }
};

const deleteInterview = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id) || !isValidObjectId(req.params.roundId)) {
      return res.status(400).json({ message: 'Invalid ID' });
    }
    const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
    if (!app) return res.status(404).json({ message: 'Application not found' });

    const round = app.interviews.id(req.params.roundId);
    if (!round) return res.status(404).json({ message: 'Interview round not found' });

    const title = round.round;
    round.deleteOne();
    app.timeline.push({
      type: 'interview',
      message: `Removed interview round "${title}"`,
      createdAt: new Date(),
    });

    await app.save();
    res.json({ data: app });
  } catch (err) {
    next(err);
  }
};

const getStats = async (req, res, next) => {
  try {
    const startOfToday = getStartOfTodayUTC();
    const sevenDaysAhead = new Date(startOfToday);
    sevenDaysAhead.setUTCDate(sevenDaysAhead.getUTCDate() + 7);
    sevenDaysAhead.setUTCHours(23, 59, 59, 999);

    const startOfWeek = new Date(startOfToday);
    const dayOfWeek = startOfWeek.getUTCDay(); // 0=Sun
    const diffToMon = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    startOfWeek.setUTCDate(startOfWeek.getUTCDate() - diffToMon);

    const sixMonthsAgo = new Date(startOfToday);
    sixMonthsAgo.setUTCDate(1);
    sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);

    const [result] = await Application.aggregate([
      { $match: { user: req.user._id } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          byWorkMode: [{ $group: { _id: '$workMode', count: { $sum: 1 } } }],
          bySource: [
            {
              $group: {
                _id: '$source',
                total: { $sum: 1 },
                interviews: {
                  $sum: {
                    $cond: [{ $in: ['$status', INTERVIEW_STAGE_STATUSES] }, 1, 0],
                  },
                },
                offers: {
                  $sum: { $cond: [{ $eq: ['$status', 'Offer'] }, 1, 0] },
                },
              },
            },
            { $sort: { total: -1 } },
          ],
          overdue: [
            {
              $match: {
                followUpDate: { $ne: null, $lt: startOfToday },
                status: { $nin: TERMINAL_STATUSES },
              },
            },
            { $count: 'count' },
          ],
          appliedThisWeek: [
            {
              $match: {
                appliedDate: { $gte: startOfWeek },
                status: { $ne: 'Wishlist' },
              },
            },
            { $count: 'count' },
          ],
          monthlyTrend: [
            { $match: { appliedDate: { $gte: sixMonthsAgo } } },
            {
              $group: {
                _id: {
                  $dateToString: { format: '%Y-%m', date: '$appliedDate' },
                },
                applications: { $sum: 1 },
                responses: {
                  $sum: {
                    $cond: [{ $in: ['$status', RESPONSE_STATUSES] }, 1, 0],
                  },
                },
                interviews: {
                  $sum: {
                    $cond: [{ $in: ['$status', INTERVIEW_STAGE_STATUSES] }, 1, 0],
                  },
                },
                offers: {
                  $sum: { $cond: [{ $eq: ['$status', 'Offer'] }, 1, 0] },
                },
              },
            },
            { $sort: { _id: 1 } },
          ],
          upcomingFollowUps: [
            {
              $match: {
                followUpDate: { $ne: null, $lte: sevenDaysAhead },
                status: { $nin: TERMINAL_STATUSES },
              },
            },
            { $sort: { followUpDate: 1 } },
            { $limit: 12 },
            {
              $project: {
                company: 1,
                role: 1,
                status: 1,
                priority: 1,
                followUpDate: 1,
              },
            },
          ],
          upcomingInterviews: [
            { $unwind: '$interviews' },
            {
              $match: {
                'interviews.status': 'Scheduled',
                'interviews.date': { $gte: startOfToday },
              },
            },
            { $sort: { 'interviews.date': 1 } },
            { $limit: 10 },
            {
              $project: {
                applicationId: '$_id',
                company: 1,
                role: 1,
                interview: '$interviews',
              },
            },
          ],
          topTags: [
            { $unwind: '$tags' },
            { $group: { _id: '$tags', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ],
          salaryStats: [
            {
              $match: {
                currency: req.user.defaultCurrency || 'INR',
                $or: [{ salaryMin: { $ne: null } }, { salaryMax: { $ne: null } }],
              },
            },
            {
              $group: {
                _id: '$currency',
                avgMin: { $avg: '$salaryMin' },
                avgMax: { $avg: '$salaryMax' },
                highest: { $max: '$salaryMax' },
                count: { $sum: 1 },
              },
            },
          ],
          recentActivity: [
            { $unwind: '$timeline' },
            { $sort: { 'timeline.createdAt': -1 } },
            { $limit: 10 },
            {
              $project: {
                applicationId: '$_id',
                company: 1,
                role: 1,
                type: '$timeline.type',
                message: '$timeline.message',
                createdAt: '$timeline.createdAt',
              },
            },
          ],
        },
      },
    ]);

    const total = result.total[0]?.count || 0;
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    result.byStatus.forEach((item) => {
      byStatus[item._id] = item.count;
    });

    const byPriority = Object.fromEntries(PRIORITIES.map((p) => [p, 0]));
    result.byPriority.forEach((item) => {
      byPriority[item._id] = item.count;
    });

    const byWorkMode = Object.fromEntries(WORK_MODES.map((w) => [w, 0]));
    result.byWorkMode.forEach((item) => {
      byWorkMode[item._id] = item.count;
    });

    const submittedCount = total - (byStatus.Wishlist || 0);
    const responseCount = RESPONSE_STATUSES.reduce((acc, s) => acc + (byStatus[s] || 0), 0);
    const interviewCount = INTERVIEW_STAGE_STATUSES.reduce((acc, s) => acc + (byStatus[s] || 0), 0);
    const offerCount = byStatus.Offer || 0;
    const activeCount = total - TERMINAL_STATUSES.reduce((acc, s) => acc + (byStatus[s] || 0), 0);

    const pct = (num, den) => (den > 0 ? Math.round((num / den) * 1000) / 10 : 0);

    // Zero-fill last 6 calendar months for smooth charts
    const trendMap = new Map(result.monthlyTrend.map((m) => [m._id, m]));
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(startOfToday);
      d.setUTCDate(1);
      d.setUTCMonth(d.getUTCMonth() - i);
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      const found = trendMap.get(key);
      monthlyTrend.push({
        month: key,
        label,
        applications: found?.applications || 0,
        responses: found?.responses || 0,
        interviews: found?.interviews || 0,
        offers: found?.offers || 0,
      });
    }

    const followUps = result.upcomingFollowUps.map((item) => ({
      ...item,
      isOverdue: item.followUpDate && new Date(item.followUpDate) < startOfToday,
    }));

    res.json({
      data: {
        total,
        submitted: submittedCount,
        active: activeCount,
        overdue: result.overdue[0]?.count || 0,
        appliedThisWeek: result.appliedThisWeek[0]?.count || 0,
        weeklyGoal: req.user.weeklyGoal || 10,
        rates: {
          responseRate: pct(responseCount, submittedCount),
          interviewRate: pct(interviewCount, submittedCount),
          offerRate: pct(offerCount, submittedCount),
        },
        byStatus,
        byPriority,
        byWorkMode,
        bySource: result.bySource.map((s) => ({
          source: s._id || 'Other',
          total: s.total,
          interviews: s.interviews,
          offers: s.offers,
          conversionRate: pct(s.interviews, s.total),
        })),
        funnel: [
          { stage: 'Applied+', count: submittedCount },
          { stage: 'Screening+', count: responseCount },
          { stage: 'Interview+', count: interviewCount },
          { stage: 'Offer', count: offerCount },
        ],
        monthlyTrend,
        upcomingFollowUps: followUps,
        upcomingInterviews: result.upcomingInterviews,
        topTags: result.topTags.map((t) => ({ tag: t._id, count: t.count })),
        salaryStats: result.salaryStats[0] || null,
        recentActivity: result.recentActivity,
      },
    });
  } catch (err) {
    next(err);
  }
};

const exportCsv = async (req, res, next) => {
  try {
    const apps = await Application.find({ user: req.user._id }).sort({ appliedDate: -1 }).lean();
    const csv = applicationsToCsv(apps);
    const filename = `jobtrail-applications-${new Date().toISOString().split('T')[0]}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

const importCsv = async (req, res, next) => {
  try {
    const { csv } = req.body || {};
    if (!csv || typeof csv !== 'string') {
      return res.status(400).json({ message: 'Please provide CSV content to import' });
    }
    const rows = parseCsv(csv);
    if (!rows.length) {
      return res.status(400).json({ message: 'No valid data rows found in CSV' });
    }
    if (rows.length > 250) {
      return res.status(400).json({ message: 'Maximum 250 rows can be imported at once' });
    }

    const docs = [];
    const errors = [];

    rows.forEach((row, index) => {
      const candidate = {
        company: row.company,
        role: row.role,
        status: STATUSES.includes(row.status) ? row.status : 'Applied',
        priority: PRIORITIES.includes(row.priority) ? row.priority : 'Medium',
        workMode: WORK_MODES.includes(row.workMode) ? row.workMode : 'Hybrid',
        location: row.location || '',
        salaryMin: row.salaryMin || undefined,
        salaryMax: row.salaryMax || undefined,
        currency: ['INR', 'USD', 'EUR', 'GBP'].includes(row.currency)
          ? row.currency
          : req.user.defaultCurrency || 'INR',
        source: SOURCES.includes(row.source) ? row.source : 'LinkedIn',
        appliedDate: row.appliedDate || new Date().toISOString().split('T')[0],
        followUpDate: row.followUpDate || null,
        jobUrl: row.jobUrl || '',
        resumeVersion: row.resumeVersion || '',
        contact: {
          name: row.contactName || '',
          email: row.contactEmail || '',
          role: '',
        },
        tags: row.tags ? row.tags.split(/[;|,]/).map((t) => t.trim()).filter(Boolean) : [],
        notes: row.notes || '',
      };

      const parsed = createApplicationSchema.safeParse(candidate);
      if (!parsed.success) {
        errors.push(`Row ${index + 2}: ${parsed.error.issues[0]?.message || 'Invalid row'}`);
      } else {
        docs.push({
          ...parsed.data,
          user: req.user._id,
          timeline: [
            {
              type: 'created',
              toStatus: parsed.data.status,
              message: 'Imported from CSV',
              createdAt: new Date(),
            },
          ],
        });
      }
    });

    if (docs.length > 0) {
      await Application.insertMany(docs);
    }

    res.status(201).json({
      message: `Imported ${docs.length} application${docs.length === 1 ? '' : 's'}${
        errors.length ? ` (${errors.length} skipped)` : ''
      }`,
      imported: docs.length,
      skipped: errors.length,
      errors: errors.slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
};

const seedSample = async (req, res, next) => {
  try {
    const existingCount = await Application.countDocuments({ user: req.user._id });
    if (existingCount > 0 && req.body?.replace === true) {
      await Application.deleteMany({ user: req.user._id });
    } else if (existingCount >= 14 && !req.body?.force) {
      return res.status(400).json({
        message: 'You already have sample-sized data. Choose replace mode or manage existing rows.',
      });
    }

    const docs = buildSampleApplications(req.user._id);
    await Application.insertMany(docs);
    res.status(201).json({
      message: `Loaded ${docs.length} realistic sample applications`,
      count: docs.length,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getApplications,
  getApplication,
  createApplication,
  updateApplication,
  updateStatus,
  deleteApplication,
  bulkAction,
  addNote,
  addInterview,
  updateInterview,
  deleteInterview,
  getStats,
  exportCsv,
  importCsv,
  seedSample,
};
