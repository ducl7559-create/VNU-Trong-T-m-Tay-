const { loadData } = require('../config/database');

class GuideModel {
  /**
   * Lấy tất cả bài hướng dẫn
   * @returns {Array}
   */
  static getAll() {
    return loadData('guides.json');
  }

  /**
   * Tìm bài hướng dẫn theo ID
   * @param {number} id
   * @returns {Object|null}
   */
  static getById(id) {
    const guides = this.getAll();
    return guides.find(g => g.id === parseInt(id)) || null;
  }
}

module.exports = GuideModel;
