const crypto = require('crypto');
const User = require('../models/User');
const Application = require('../models/Application');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/jwt');
const { buildSampleApplications } = require('../utils/sampleData');

const DEMO_EMAIL = 'demo@jobtrail.app';

const register = async (req, res, next) => {
  try {
    const { name, email, password, targetRole, defaultCurrency } = req.validatedBody;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name,
      email,
      password,
      targetRole: targetRole || '',
      defaultCurrency: defaultCurrency || 'INR',
    });

    const token = signToken(user._id);
    setAuthCookie(res, token);

    res.status(201).json({
      data: { user: user.toSafeJSON(), token },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email }).select('+password');
    if (!user || user.isDemo) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    setAuthCookie(res, token);

    res.json({
      data: { user: user.toSafeJSON(), token },
    });
  } catch (err) {
    next(err);
  }
};

const demoLogin = async (_req, res, next) => {
  try {
    let demoUser = await User.findOne({ email: DEMO_EMAIL });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Demo Candidate',
        email: DEMO_EMAIL,
        password: crypto.randomBytes(24).toString('hex'),
        targetRole: 'Full Stack Engineer (SDE-1)',
        defaultCurrency: 'INR',
        weeklyGoal: 10,
        isDemo: true,
      });
    }

    const count = await Application.countDocuments({ user: demoUser._id });
    if (count === 0) {
      await Application.insertMany(buildSampleApplications(demoUser._id));
    }

    const token = signToken(demoUser._id);
    setAuthCookie(res, token);

    res.json({
      data: { user: demoUser.toSafeJSON(), token },
    });
  } catch (err) {
    next(err);
  }
};

const logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out successfully' });
};

const getMe = (req, res) => {
  res.json({ data: { user: req.user.toSafeJSON() } });
};

const updateProfile = async (req, res, next) => {
  try {
    const allowed = req.validatedBody;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: allowed },
      { new: true, runValidators: true }
    );
    res.json({ data: { user: user.toSafeJSON() } });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  demoLogin,
  logout,
  getMe,
  updateProfile,
};
