import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { USER_ROLES } from '../utils/categories.js';
import { httpError } from '../utils/httpError.js';

function publicUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function signToken(userId) {
  if (!process.env.JWT_SECRET) {
    throw httpError(500, 'JWT_SECRET is not configured.');
  }

  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

export const register = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = req.body.role || 'ARTIST';

    if (!name || !email || !password) {
      throw httpError(400, 'Name, email, and password are required.');
    }

    if (!USER_ROLES.includes(role)) {
      throw httpError(400, 'Role must be ARTIST or HOST.');
    }

    const existing = await User.findOne({ email });
    if (existing) {
      throw httpError(400, 'An account with that email already exists.');
    }

    const user = await User.create({ name, email, password, role });

    res.status(201).json({
      token: signToken(user._id),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      throw httpError(400, 'Email and password are required.');
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      throw httpError(401, 'Email or password is incorrect.');
    }

    res.json({
      token: signToken(user._id),
      user: publicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.json(publicUser(req.user));
};
