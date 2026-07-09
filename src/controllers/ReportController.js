const ReportModel = require('../models/ReportModel');

class ReportController {
  static index(req, res) {
    const reports = ReportModel.getAll();
    const stats = ReportModel.getStats();
    const success = req.query.success === '1';

    res.render('layouts/main', {
      title: 'Phản ánh',
      page: 'pages/report',
      currentPath: '/report',
      data: { reports, stats, success }
    });
  }

  static create(req, res) {
    const { name, category, location, description, contact } = req.body;

    // Validate
    if (!category || !location || !description) {
      const reports = ReportModel.getAll();
      const stats = ReportModel.getStats();
      return res.render('layouts/main', {
        title: 'Phản ánh',
        page: 'pages/report',
        currentPath: '/report',
        data: {
          reports, stats, success: false,
          error: 'Vui lòng điền đầy đủ: loại phản ánh, vị trí và mô tả.',
          formData: req.body
        }
      });
    }

    // Tích hợp thông tin user bắt buộc (đã qua requireAuth)
    const reportData = { name, category, location, description, contact };
    reportData.userId = req.session.user.id;
    reportData.studentId = req.session.user.studentId;
    reportData.name = req.session.user.fullName;
    reportData.contact = req.session.user.email;

    ReportModel.create(reportData);
    res.redirect('/report?success=1');
  }
}

module.exports = ReportController;
