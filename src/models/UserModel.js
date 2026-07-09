const { loadData, saveData } = require('../config/database');

/**
 * UserModel — Quản lý dữ liệu người dùng (sinh viên)
 * Đây là cơ chế xác thực demo. Production cần database thật, HTTPS,
 * CSRF protection, rate limiting và xác thực với hệ thống sinh viên chính thức nếu có.
 */
class UserModel {
  static getAll() {
    return loadData('users.json');
  }

  static findByStudentId(studentId) {
    const users = this.getAll();
    return users.find(u => u.studentId === studentId) || null;
  }

  static findByEmail(email) {
    const users = this.getAll();
    return users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  static findById(id) {
    const users = this.getAll();
    return users.find(u => u.id === id) || null;
  }

  static create(userData) {
    const users = this.getAll();
    const newUser = {
      id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
      studentId: userData.studentId.trim(),
      fullName: userData.fullName.trim(),
      email: userData.email.trim(),
      passwordHash: userData.passwordHash,
      role: 'student',
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    saveData('users.json', users);
    return newUser;
  }

  /**
   * Validate mã sinh viên
   * Quy tắc mã sinh viên hiện là demo, có thể điều chỉnh theo quy định thực tế.
   * - Không để trống
   * - Trim input
   * - Chỉ gồm chữ hoặc số
   * - Độ dài demo: 8-12 ký tự
   */
  static validateStudentId(studentId) {
    if (!studentId || !studentId.trim()) {
      return { valid: false, message: 'Mã sinh viên không được để trống.' };
    }

    const trimmed = studentId.trim();
    const regex = /^[A-Za-z0-9]{8,12}$/;

    if (!regex.test(trimmed)) {
      return {
        valid: false,
        message: 'Mã sinh viên phải gồm 8-12 ký tự chữ hoặc số.'
      };
    }

    return { valid: true, message: '' };
  }
}

module.exports = UserModel;
