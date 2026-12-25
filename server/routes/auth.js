const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
} = require('../utils/validationSchemas');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please wait a few minutes.' },
});

router.post('/register', authLimiter, validateBody(registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(loginSchema), authController.login);
router.post('/demo', authLimiter, authController.demoLogin);
router.post('/logout', authController.logout);

router.get('/me', protect, authController.getMe);
router.put('/profile', protect, validateBody(profileUpdateSchema), authController.updateProfile);

module.exports = router;
