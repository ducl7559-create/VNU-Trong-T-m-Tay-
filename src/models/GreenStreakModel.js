const path = require('path');
const fs = require('fs');

const dataPath = path.join(__dirname, '../data/greenStreaks.json');

class GreenStreakModel {
  static getAll() {
    try {
      if (!fs.existsSync(dataPath)) return [];
      const data = fs.readFileSync(dataPath, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Error reading greenStreaks.json:', err);
      return [];
    }
  }

  static _saveAll(records) {
    fs.writeFileSync(dataPath, JSON.stringify(records, null, 2), 'utf8');
  }

  static getByUserId(userId) {
    const all = this.getAll();
    return all.filter(r => r.userId === userId);
  }

  static getCompletedDays(userId) {
    const records = this.getByUserId(userId);
    return records.map(r => r.challengeDay);
  }

  static getCurrentProgress(userId) {
    const completedDays = this.getCompletedDays(userId);
    const completedCount = completedDays.length;
    const totalDays = 7;
    const currentDay = completedCount < totalDays ? completedCount + 1 : totalDays;
    const journeyCompleted = completedCount >= totalDays;
    const records = this.getByUserId(userId);

    return {
      completedCount,
      totalDays,
      currentDay,
      journeyCompleted,
      completedDays,
      records
    };
  }

  static hasCompletedChallenge(userId, challengeDay) {
    const completedDays = this.getCompletedDays(userId);
    return completedDays.includes(parseInt(challengeDay, 10));
  }

  static completeChallenge(data) {
    const records = this.getAll();
    const newRecord = {
      id: records.length > 0 ? Math.max(...records.map(r => r.id)) + 1 : 1,
      userId: data.userId,
      studentId: data.studentId,
      challengeDay: parseInt(data.challengeDay, 10),
      challengeTitle: data.challengeTitle,
      note: data.note || '',
      proofImage: data.proofImage || null,
      completedAt: new Date().toISOString()
    };
    records.push(newRecord);
    this._saveAll(records);
    return newRecord;
  }
}

module.exports = GreenStreakModel;
