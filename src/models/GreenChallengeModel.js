const path = require('path');
const fs = require('fs');

const dataPath = path.join(__dirname, '../data/greenChallenges.json');

class GreenChallengeModel {
  static getAll() {
    try {
      const data = fs.readFileSync(dataPath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Error reading greenChallenges.json:', err);
      return [];
    }
  }

  static getByDay(day) {
    const challenges = this.getAll();
    return challenges.find(c => c.day === parseInt(day, 10));
  }
}

module.exports = GreenChallengeModel;
