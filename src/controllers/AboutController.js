class AboutController {
  static index(req, res) {
    res.render('layouts/main', {
      title: 'Giới thiệu',
      page: 'pages/about',
      currentPath: '/about',
      data: {}
    });
  }
}

module.exports = AboutController;
