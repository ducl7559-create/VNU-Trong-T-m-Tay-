const express = require('express');
const router = express.Router();

const LocationModel = require('../models/LocationModel');
const LocationController = require('../controllers/LocationController');
const GuideModel = require('../models/GuideModel');
const ReportModel = require('../models/ReportModel');
const { requireAuth } = require('../middlewares/authMiddleware');

// Apply requireAuth middleware to all API routes
router.use(requireAuth);

// GET /api/locations
router.get('/locations', (req, res) => {
  const { category, q } = req.query;
  let locations;

  if (q) {
    locations = LocationModel.search(q);
  } else if (category) {
    locations = LocationModel.getByCategory(category);
  } else {
    locations = LocationModel.getAll();
  }

  res.json({ success: true, data: locations, count: locations.length });
});

// PATCH /api/locations/:id/position
router.patch('/locations/:id/position', LocationController.updatePosition);

// GET /api/locations/:id
router.get('/locations/:id', (req, res) => {
  const location = LocationModel.getById(req.params.id);
  if (!location) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy' });
  }
  res.json({ success: true, data: location });
});

// GET /api/guides
router.get('/guides', (req, res) => {
  res.json({ success: true, data: GuideModel.getAll() });
});

// GET /api/reports
router.get('/reports', (req, res) => {
  res.json({ success: true, data: ReportModel.getAll(), stats: ReportModel.getStats() });
});

module.exports = router;
