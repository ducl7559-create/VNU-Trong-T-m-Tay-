const { loadData, saveData } = require('../config/database');

class ReportModel {
  static getAll() {
    return loadData('reports.json');
  }

  static create(reportData) {
    const reports = this.getAll();
    const newReport = {
      id: reports.length > 0 ? Math.max(...reports.map(r => r.id)) + 1 : 1,
      userId: reportData.userId || null,
      studentId: reportData.studentId || null,
      name: reportData.name || 'Ẩn danh',
      category: reportData.category || 'khac',
      location: reportData.location || '',
      description: reportData.description || '',
      contact: reportData.contact || '',
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    reports.push(newReport);
    saveData('reports.json', reports);
    return newReport;
  }

  static getStats() {
    const reports = this.getAll();
    return {
      total: reports.length,
      pending: reports.filter(r => r.status === 'pending').length,
      inProgress: reports.filter(r => r.status === 'in-progress').length,
      resolved: reports.filter(r => r.status === 'resolved').length
    };
  }
}

module.exports = ReportModel;
