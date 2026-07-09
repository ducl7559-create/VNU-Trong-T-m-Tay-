const express = require('express');
const router = express.Router();

const HomeController = require('../controllers/HomeController');
const MapController = require('../controllers/MapController');
const LocationController = require('../controllers/LocationController');
const GuideController = require('../controllers/GuideController');
const GreenController = require('../controllers/GreenController');
const ReportController = require('../controllers/ReportController');
const AboutController = require('../controllers/AboutController');
const AuthController = require('../controllers/AuthController');
const GreenStreakController = require('../controllers/GreenStreakController');
const { requireAuth, guestOnly } = require('../middlewares/authMiddleware');

const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../public/uploads/green-streak'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'user-' + (req.session.user ? req.session.user.id : 'unknown') + '-' + uniqueSuffix + ext);
  }
});
const upload = multer({ 
  storage: storage,
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file ảnh.'));
    }
  }
});

// Protected routes
router.get('/', requireAuth, HomeController.index);
router.get('/map', requireAuth, MapController.index);
router.get('/locations', requireAuth, LocationController.index);
router.get('/locations/:id', requireAuth, LocationController.show);
router.get('/guide', requireAuth, GuideController.index);
router.get('/green', requireAuth, GreenController.index);
router.post('/green/streak/complete', requireAuth, upload.single('proofImage'), GreenStreakController.completeChallenge);
router.get('/green/streak/share', requireAuth, GreenStreakController.shareStreak);
router.get('/report', requireAuth, ReportController.index);
router.post('/report', requireAuth, ReportController.create);
router.get('/about', requireAuth, AboutController.index);

// Auth routes
router.get('/login', guestOnly, AuthController.showLogin);
router.post('/login', guestOnly, AuthController.login);
router.get('/register', guestOnly, AuthController.showRegister);
router.post('/register', guestOnly, AuthController.register);
router.post('/logout', requireAuth, AuthController.logout);
router.get('/profile', requireAuth, AuthController.profile);

module.exports = router;
