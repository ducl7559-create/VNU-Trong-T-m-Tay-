const fs = require('fs');
const path = require('path');

const config = {
  dataDir: path.join(__dirname, '..', 'data'),
  files: {
    locations: 'locations.json',
    guides: 'guides.json',
    reports: 'reports.json',
    users: 'users.json'
  }
};

/**
 * Đọc dữ liệu từ file JSON
 */
function loadData(filename) {
  try {
    const filePath = path.join(config.dataDir, filename);
    delete require.cache[require.resolve(filePath)];
    return require(filePath);
  } catch (error) {
    console.error(`Lỗi khi đọc file ${filename}:`, error.message);
    return [];
  }
}

/**
 * Ghi dữ liệu vào file JSON
 */
function saveData(filename, data) {
  try {
    const filePath = path.join(config.dataDir, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (error) {
    console.error(`Lỗi khi ghi file ${filename}:`, error.message);
    return false;
  }
}

module.exports = { config, loadData, saveData };
