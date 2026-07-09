const GreenStreakModel = require('../models/GreenStreakModel');
const GreenChallengeModel = require('../models/GreenChallengeModel');

class GreenStreakController {
  static completeChallenge(req, res) {
    const user = req.session.user;
    if (!user) {
      return res.status(401).send('Unauthorized');
    }

    const { challengeDay, note } = req.body;
    
    // Validate challengeDay
    const dayInt = parseInt(challengeDay, 10);
    if (!dayInt || dayInt < 1 || dayInt > 7) {
      return res.status(400).send('Invalid challenge day');
    }

    const challenge = GreenChallengeModel.getByDay(dayInt);
    if (!challenge) {
      return res.status(404).send('Challenge not found');
    }

    // Check if already completed
    if (GreenStreakModel.hasCompletedChallenge(user.id, dayInt)) {
      return res.redirect('/green?error=already_completed');
    }

    // Allow multiple completions for demo purposes if needed, but normally we check if it's the current active day.
    // Progress logic is handled by the UI, so we just accept it if they submit the form.
    
    let proofImage = null;
    if (req.file) {
      proofImage = '/uploads/green-streak/' + req.file.filename;
    }

    GreenStreakModel.completeChallenge({
      userId: user.id,
      studentId: user.studentId,
      challengeDay: dayInt,
      challengeTitle: challenge.title,
      note: note,
      proofImage: proofImage
    });

    return res.redirect('/green?success=streak_completed&day=' + dayInt);
  }

  static shareStreak(req, res) {
    const user = req.session.user;
    if (!user) {
      return res.status(401).send('Unauthorized');
    }

    const progress = GreenStreakModel.getCurrentProgress(user.id);
    return res.json({
      success: true,
      data: progress
    });
  }
}

module.exports = GreenStreakController;
