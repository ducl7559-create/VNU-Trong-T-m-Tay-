const LocationModel = require('../models/LocationModel');
const { loadData } = require('../config/database');

class LocationController {
  static index(req, res) {
    const { category, q } = req.query;
    let locations;
    if (q) {
      locations = LocationModel.search(q);
    } else if (category) {
      locations = LocationModel.getByCategory(category);
    } else {
      locations = LocationModel.getAll();
    }

    res.render('layouts/main', {
      title: 'Địa điểm',
      page: 'pages/locations',
      currentPath: '/locations',
      data: { locations, query: q || '', category: category || '' }
    });
  }

  static show(req, res) {
    const location = LocationModel.getById(req.params.id);
    if (!location) {
      return res.status(404).render('layouts/main', {
        title: '404',
        page: null,
        body: '<div class="empty-state"><i data-lucide="map-pin-off" class="empty-icon-svg"></i><h2>Không tìm thấy</h2><p>Địa điểm không tồn tại</p><a href="/locations" class="primary-button">Quay lại</a></div>',
        currentPath: '/locations'
      });
    }
    // Load room comparison data for USSH (id: 3)
    let roomComparison = null;
    if (location.id === 3) {
      try {
        roomComparison = loadData('roomComparison.json');
      } catch (e) {
        roomComparison = null;
      }
    }

    res.render('layouts/main', {
      title: location.name,
      page: 'pages/location-detail',
      currentPath: '/locations',
      data: { location, roomComparison }
    });
  }

  static updatePosition(req, res) {
    try {
      const { id } = req.params;
      const { layerName, x, y } = req.body;

      if (!layerName || typeof x === 'undefined' || typeof y === 'undefined') {
        return res.status(400).json({ success: false, message: 'Dữ liệu không hợp lệ' });
      }

      if (layerName !== 'phan-khu' && layerName !== 'quy-hoach') {
        return res.status(400).json({ success: false, message: 'Layer không hợp lệ' });
      }

      const numX = parseInt(x);
      const numY = parseInt(y);

      if (isNaN(numX) || isNaN(numY) || numX < 0 || numY < 0) {
        return res.status(400).json({ success: false, message: 'Tọa độ không hợp lệ' });
      }

      const updatedLocation = LocationModel.updatePosition(id, layerName, numX, numY);
      return res.json({ success: true, message: 'Đã cập nhật vị trí marker.', location: updatedLocation });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = LocationController;
