const LocationModel = require('../models/LocationModel');

class MapController {
  static index(req, res) {
    const locations = LocationModel.getAll();
    res.render('layouts/main', {
      title: 'Bản đồ Xanh',
      page: 'pages/map',
      currentPath: '/map',
      data: { locations }
    });
  }
}

module.exports = MapController;
