const express = require('express');
const path = require('path');
const session = require('express-session');

const webRoutes = require('./routes/web');
const apiRoutes = require('./routes/api');
const { attachUser } = require('./middlewares/authMiddleware');

const app = express();
const PORT = process.env.PORT || 3000;

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session config
// Secret demo được dùng cho prototype. Production cần dùng SESSION_SECRET từ biến môi trường.
// Không lưu mật khẩu trong session.
app.use(session({
  secret: process.env.SESSION_SECRET || 'cam-nang-vnu-demo-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 // 24 hours
  }
}));

// Attach user to res.locals globally (cho topbar biết trạng thái đăng nhập)
app.use(attachUser);

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/', webRoutes);
app.use('/api', apiRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('layouts/main', {
    title: '404 - Không tìm thấy',
    page: null,
    body: '<div class="error-page"><div class="error-icon"><i data-lucide="search-x" style="width:48px;height:48px;color:var(--text-secondary)"></i></div><h2>404</h2><p>Trang bạn tìm không tồn tại</p><a href="/" class="btn btn-primary">← Về trang chủ</a></div>',
    currentPath: req.path
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('layouts/main', {
    title: 'Lỗi Server',
    page: null,
    body: '<div class="error-page"><div class="error-icon"><i data-lucide="alert-triangle" style="width:48px;height:48px;color:var(--warning)"></i></div><h2>500</h2><p>Đã xảy ra lỗi. Vui lòng thử lại.</p></div>',
    currentPath: req.path
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`📗 Cẩm Nang VNU đang chạy tại http://localhost:${PORT}`);
  console.log(`📱 Truy cập từ điện thoại cùng mạng LAN: http://<IP-máy-bạn>:${PORT}`);
});

module.exports = app;
