const { validationResult } = require('express-validator');
const reviewModel = require('../models/reviewModel');

// Resident rates the hostel they belong to. One review per resident per
// hostel: submitting again edits the existing one instead of adding a new row.
async function submitReview(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { rating, comment } = req.body;

  try {
    const review = await reviewModel.upsertReview({
      hostelId: req.user.hostelId,
      userId: req.user.id,
      rating,
      comment,
    });
    return res.json({ message: 'Thanks for your review!', review });
  } catch (err) {
    console.error('SubmitReview error:', err);
    return res.status(500).json({ message: 'Server error while saving your review' });
  }
}

// The resident's own review for their hostel, to pre-fill the form if they
// want to edit it.
async function getMyReview(req, res) {
  try {
    const review = await reviewModel.findMyReview(req.user.hostelId, req.user.id);
    return res.json({ review: review || null });
  } catch (err) {
    console.error('GetMyReview error:', err);
    return res.status(500).json({ message: 'Server error while fetching your review' });
  }
}

module.exports = { submitReview, getMyReview };
