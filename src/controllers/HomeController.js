const LocationModel = require('../models/LocationModel');
const GuideModel = require('../models/GuideModel');

class HomeController {
  static index(req, res) {
    const locations = LocationModel.getAll().slice(0, 6);
    const guides = GuideModel.getAll().slice(0, 3);

    res.render('layouts/main', {
      title: 'VNU Trong Tầm Tay',
      page: 'pages/home',
      currentPath: '/',
      data: { locations, guides }
    });
  }
}

module.exports = HomeController;
