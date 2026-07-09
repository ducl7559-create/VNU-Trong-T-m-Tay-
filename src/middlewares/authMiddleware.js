/**
 * Auth Middleware — Kiểm soát quyền truy cập
 * Đây là cơ chế xác thực demo. Production cần database thật, HTTPS,
 * CSRF protection, rate limiting và xác thực với hệ thống sinh viên chính thức nếu có.
 */

/**
 * requireAuth — Yêu cầu đăng nhập
 * Nếu chưa đăng nhập thì redirect về /login
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  
  if (req.originalUrl && req.originalUrl.startsWith('/api')) {
    return res.status(401).json({ success: false, message: 'Bạn cần đăng nhập để sử dụng chức năng này.' });
  }

  req.session.returnTo = req.originalUrl;
  return res.redirect('/login');
}

/**
 * guestOnly — Chỉ cho phép khách (chưa đăng nhập)
 * Nếu đã đăng nhập thì redirect về /
 */
function guestOnly(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  return next();
}

/**
 * attachUser — Gán thông tin user vào res.locals
 * Dùng để topbar/view biết trạng thái đăng nhập
 */
function attachUser(req, res, next) {
  res.locals.currentUser = (req.session && req.session.user) ? req.session.user : null;
  next();
}

module.exports = { requireAuth, guestOnly, attachUser };
