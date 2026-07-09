const bcrypt = require('bcrypt');
const UserModel = require('../models/UserModel');

/**
 * AuthController — Xử lý đăng nhập, đăng ký, đăng xuất, hồ sơ cá nhân
 * Đây là cơ chế xác thực demo. Production cần database thật, HTTPS,
 * CSRF protection, rate limiting và xác thực với hệ thống sinh viên chính thức nếu có.
 */
class AuthController {

  /**
   * GET /login — Hiển thị trang đăng nhập
   */
  static showLogin(req, res) {
    if (req.session && req.session.user) {
      return res.redirect('/');
    }
    res.render('layouts/main', {
      title: 'Đăng nhập',
      page: 'pages/login',
      currentPath: '/login',
      data: {
        error: req.query.error || null,
        success: req.query.success || null
      }
    });
  }

  /**
   * POST /login — Xử lý đăng nhập
   */
  static async login(req, res) {
    try {
      const studentId = (req.body.studentId || '').trim();
      const password = (req.body.password || '').trim();

      // Validate không rỗng
      if (!studentId || !password) {
        return res.render('layouts/main', {
          title: 'Đăng nhập',
          page: 'pages/login',
          currentPath: '/login',
          data: {
            error: 'Vui lòng nhập đầy đủ mã sinh viên và mật khẩu.',
            success: null
          }
        });
      }

      // Tìm user theo studentId
      const user = UserModel.findByStudentId(studentId);

      // Nếu không tìm thấy — báo lỗi chung chung
      if (!user) {
        return res.render('layouts/main', {
          title: 'Đăng nhập',
          page: 'pages/login',
          currentPath: '/login',
          data: {
            error: 'Mã sinh viên hoặc mật khẩu không đúng.',
            success: null
          }
        });
      }

      // So sánh password
      const match = await bcrypt.compare(password, user.passwordHash);
      if (!match) {
        return res.render('layouts/main', {
          title: 'Đăng nhập',
          page: 'pages/login',
          currentPath: '/login',
          data: {
            error: 'Mã sinh viên hoặc mật khẩu không đúng.',
            success: null
          }
        });
      }

      // Đăng nhập thành công — lưu session (không lưu password)
      req.session.user = {
        id: user.id,
        studentId: user.studentId,
        fullName: user.fullName,
        email: user.email,
        role: user.role
      };

      const redirectTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      if (redirectTo === '/login' || redirectTo === '/register') {
        return res.redirect('/');
      }

      return res.redirect(redirectTo);
    } catch (err) {
      console.error('Login error:', err);
      return res.render('layouts/main', {
        title: 'Đăng nhập',
        page: 'pages/login',
        currentPath: '/login',
        data: {
          error: 'Đã xảy ra lỗi. Vui lòng thử lại.',
          success: null
        }
      });
    }
  }

  /**
   * GET /register — Hiển thị trang đăng ký
   */
  static showRegister(req, res) {
    if (req.session && req.session.user) {
      return res.redirect('/');
    }
    res.render('layouts/main', {
      title: 'Đăng ký',
      page: 'pages/register',
      currentPath: '/register',
      data: {
        error: null,
        formData: null
      }
    });
  }

  /**
   * POST /register — Xử lý đăng ký
   */
  static async register(req, res) {
    try {
      const studentId = (req.body.studentId || '').trim();
      const fullName = (req.body.fullName || '').trim();
      const email = (req.body.email || '').trim();
      const password = (req.body.password || '');
      const confirmPassword = (req.body.confirmPassword || '');

      const formData = { studentId, fullName, email };

      // Helper render error
      const renderError = (msg) => {
        return res.render('layouts/main', {
          title: 'Đăng ký',
          page: 'pages/register',
          currentPath: '/register',
          data: { error: msg, formData }
        });
      };

      // Validate bắt buộc
      if (!studentId) return renderError('Mã sinh viên không được để trống.');
      if (!fullName) return renderError('Họ và tên không được để trống.');
      if (!email) return renderError('Email không được để trống.');
      if (!password) return renderError('Mật khẩu không được để trống.');

      // Validate mã sinh viên
      const validation = UserModel.validateStudentId(studentId);
      if (!validation.valid) return renderError(validation.message);

      // Validate email cơ bản
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) return renderError('Email không hợp lệ.');

      // Validate password
      if (password.length < 6) return renderError('Mật khẩu phải có ít nhất 6 ký tự.');
      if (password !== confirmPassword) return renderError('Mật khẩu nhập lại không khớp.');

      // Kiểm tra trùng mã sinh viên
      if (UserModel.findByStudentId(studentId)) {
        return renderError('Mã sinh viên này đã được đăng ký.');
      }

      // Kiểm tra trùng email
      if (UserModel.findByEmail(email)) {
        return renderError('Email này đã được sử dụng.');
      }

      // Hash password bằng bcrypt
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Tạo user mới
      const newUser = UserModel.create({
        studentId,
        fullName,
        email,
        passwordHash
      });

      // Tự động đăng nhập sau khi đăng ký thành công
      req.session.user = {
        id: newUser.id,
        studentId: newUser.studentId,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role
      };

      return res.redirect('/');
    } catch (err) {
      console.error('Register error:', err);
      return res.render('layouts/main', {
        title: 'Đăng ký',
        page: 'pages/register',
        currentPath: '/register',
        data: {
          error: 'Đã xảy ra lỗi. Vui lòng thử lại.',
          formData: req.body
        }
      });
    }
  }

  /**
   * POST /logout — Đăng xuất
   */
  static logout(req, res) {
    req.session.destroy((err) => {
      if (err) {
        console.error('Logout error:', err);
      }
      res.redirect('/login');
    });
  }

  /**
   * GET /profile — Trang hồ sơ cá nhân
   */
  static profile(req, res) {
    // Lấy thông tin user từ session (không truyền passwordHash ra view)
    const user = req.session.user;
    res.render('layouts/main', {
      title: 'Hồ sơ cá nhân',
      page: 'pages/profile',
      currentPath: '/profile',
      data: { user }
    });
  }
}

module.exports = AuthController;
