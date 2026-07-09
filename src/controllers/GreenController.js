const GreenStreakModel = require('../models/GreenStreakModel');
const GreenChallengeModel = require('../models/GreenChallengeModel');

class GreenController {
  static index(req, res) {
    const greenActions = [
      { icon: 'footprints', title: 'Đi bộ trong nội khu', desc: 'Giảm 2.3kg CO₂ mỗi chuyến so với xe máy. Tuyến đi bộ xanh có cây che bóng mát.' },
      { icon: 'bus', title: 'Dùng xe buýt', desc: 'Tuyến 74, 107 từ nội thành. Vé tháng ưu đãi cho sinh viên chỉ 100.000đ.' },
      { icon: 'recycle', title: 'Phân loại rác', desc: '4 loại thùng: hữu cơ (xanh), tái chế (vàng), nguy hại (đỏ), còn lại (xám).' },
      { icon: 'battery-charging', title: 'Thu gom pin đúng nơi', desc: 'Bỏ pin cũ, sạc dự phòng hỏng tại điểm thu gom, tránh ô nhiễm đất và nước.' },
      { icon: 'trees', title: 'Giữ gìn không gian xanh', desc: 'Tham gia trồng cây, chăm sóc vườn sinh thái campus cùng CLB Môi trường.' }
    ];

    const challenges = [
      'Đi bộ hoặc xe buýt ít nhất 1 chuyến hôm nay',
      'Phân loại rác đúng thùng trong cả ngày',
      'Mang bình nước cá nhân, không mua chai nhựa'
    ];
    
    // Green Streak logic
    let streakProgress = null;
    let streakChallenges = [];
    if (req.session.user) {
      streakProgress = GreenStreakModel.getCurrentProgress(req.session.user.id);
      streakChallenges = GreenChallengeModel.getAll();
    }

    res.render('layouts/main', {
      title: 'Sống Xanh',
      page: 'pages/green',
      currentPath: '/green',
      data: { greenActions, challenges, streakProgress, streakChallenges }
    });
  }
}

module.exports = GreenController;
