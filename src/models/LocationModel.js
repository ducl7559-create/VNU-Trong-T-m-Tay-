const { loadData } = require('../config/database');

class LocationModel {
  /**
   * Lấy tất cả địa điểm
   * @returns {Array} Danh sách tất cả địa điểm
   */
  static getAll() {
    return loadData('locations.json');
  }

  /**
   * Cập nhật vị trí của địa điểm
   * @param {number} id 
   * @param {string} layerName 
   * @param {number} x 
   * @param {number} y 
   */
  static updatePosition(id, layerName, x, y) {
    const locations = this.getAll();
    const index = locations.findIndex(loc => loc.id === parseInt(id));
    if (index === -1) throw new Error('Địa điểm không tồn tại');
    
    if (!locations[index].positions) {
      locations[index].positions = {};
    }
    locations[index].positions[layerName] = { x: parseInt(x), y: parseInt(y) };
    
    const { saveData } = require('../config/database');
    const success = saveData('locations.json', locations);
    if (!success) throw new Error('Lỗi khi lưu dữ liệu');
    return locations[index];
  }

  /**
   * Tìm địa điểm theo ID
   * @param {number} id
   * @returns {Object|null}
   */
  static getById(id) {
    const locations = this.getAll();
    return locations.find(loc => loc.id === parseInt(id)) || null;
  }

  /**
   * Lọc địa điểm theo danh mục
   * @param {string} category - study | transport | food | support | green
   * @returns {Array}
   */
  static getByCategory(category) {
    const locations = this.getAll();
    return locations.filter(loc => loc.category === category);
  }

  /**
   * Tìm kiếm địa điểm theo từ khóa
   * @param {string} keyword
   * @returns {Array}
   */
  static search(keyword) {
    const locations = this.getAll();
    const kw = keyword.toLowerCase().trim();
    if (!kw) return locations;

    return locations.filter(loc =>
      loc.name.toLowerCase().includes(kw) ||
      loc.description.toLowerCase().includes(kw) ||
      loc.type.toLowerCase().includes(kw) ||
      loc.category.toLowerCase().includes(kw)
    );
  }

  /**
   * Đếm số địa điểm theo từng danh mục
   * @returns {Object}
   */
  static getStats() {
    const locations = this.getAll();
    return {
      total: locations.length,
      study: locations.filter(l => l.category === 'study').length,
      transport: locations.filter(l => l.category === 'transport').length,
      food: locations.filter(l => l.category === 'food').length,
      support: locations.filter(l => l.category === 'support').length,
      green: locations.filter(l => l.category === 'green').length
    };
  }
}

module.exports = LocationModel;
