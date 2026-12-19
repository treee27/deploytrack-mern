const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required');
  }

  return process.env.JWT_SECRET;
};

const publicUser = (user) => {
  const { password, ...userData } = user.toObject();
  return userData;
};

const createToken = (userId) => {
  return jwt.sign({ id: userId.toString() }, getJwtSecret(), { expiresIn: '7d' });
};

const register = async (req, res) => {
  getJwtSecret();
  const password = await bcrypt.hash(req.body.password, 10);
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    password,
  });

  return res.status(201).json({
    success: true,
    token: createToken(user._id),
    user: publicUser(user),
  });
};

const login = async (req, res) => {
  getJwtSecret();
  const user = await User.findOne({ email: req.body.email }).select('+password');
  const passwordMatches = user && await bcrypt.compare(req.body.password, user.password);

  if (!passwordMatches) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  return res.status(200).json({
    success: true,
    token: createToken(user._id),
    user: publicUser(user),
  });
};

const me = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  return res.status(200).json({ success: true, user: publicUser(user) });
};

module.exports = { register, login, me };
