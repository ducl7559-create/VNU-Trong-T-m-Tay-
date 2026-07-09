const GuideModel = require('../models/GuideModel');

class GuideController {
  static index(req, res) {
    const guides = GuideModel.getAll();
    res.render('layouts/main', {
      title: 'Cẩm nang',
      page: 'pages/guide',
      currentPath: '/guide',
      data: { guides }
    });
  }
}

module.exports = GuideController;
