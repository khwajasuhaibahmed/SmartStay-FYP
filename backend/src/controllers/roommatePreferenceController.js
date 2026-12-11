const { validationResult } = require('express-validator');
const roommatePreferenceModel = require('../models/roommatePreferenceModel');
const residentModel = require('../models/residentModel');

// =========================================================
// ROOMMATE PREFERENCES (Module 4 - Resident Portal)
// =========================================================

// Resident: their own saved preferences (if any yet).
async function getMine(req, res) {
  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.json({ preferences: null });
    }
    const preferences = await roommatePreferenceModel.findByResident(resident.id);
    return res.json({ preferences: preferences || null });
  } catch (err) {
    console.error('GetMyRoommatePreferences error:', err);
    return res.status(500).json({ message: 'Server error while fetching your preferences' });
  }
}

// Resident: fill in or edit their questionnaire (upsert).
async function saveMine(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const resident = await residentModel.findResidentByUserId(req.user.id);
    if (!resident) {
      return res.status(409).json({ message: 'Only onboarded residents can set roommate preferences.' });
    }

    const { sleepSchedule, cleanlinessLevel, noiseTolerance, studyHabits, socialHabits, smokes, notes } = req.body;
    const preferences = await roommatePreferenceModel.upsert({
      residentId: resident.id,
      sleepSchedule,
      cleanlinessLevel,
      noiseTolerance,
      studyHabits,
      socialHabits,
      smokes: !!smokes,
      notes,
    });
    return res.json({ message: 'Preferences saved.', preferences });
  } catch (err) {
    console.error('SaveMyRoommatePreferences error:', err);
    return res.status(500).json({ message: 'Server error while saving your preferences' });
  }
}

// Admin/Warden: every active resident's preferences, to judge compatibility.
async function listPreferences(req, res) {
  try {
    const preferences = await roommatePreferenceModel.listForHostel(req.user.hostelId);
    return res.json({ preferences });
  } catch (err) {
    console.error('ListRoommatePreferences error:', err);
    return res.status(500).json({ message: 'Server error while fetching roommate preferences' });
  }
}

module.exports = { getMine, saveMine, listPreferences };
