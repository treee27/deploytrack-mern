const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const { getStats } = require('../controllers/dashboardController');

const router = express.Router();

const authenticateUser = (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.user.id)) {
    return res.status(401).json({ success: false, message: 'Invalid authentication token' });
  }

  req.user._id = new mongoose.Types.ObjectId(req.user.id);
  return next();
};

router.use(auth, authenticateUser);
router.get('/stats', getStats);

module.exports = router;
