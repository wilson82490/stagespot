import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/** Read the Bearer token and attach the user to the request. */
export const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Please log in to continue.' });
    return;
  }

  if (!process.env.JWT_SECRET) {
    res.status(500).json({ message: 'JWT_SECRET is not configured.' });
    return;
  }

  try {
    const token = header.slice('Bearer '.length).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      res.status(401).json({ message: 'This account no longer exists. Please log in again.' });
      return;
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  }
};

/** Allow the route only when the logged-in user lists spaces. */
export const isHost = (req, res, next) => {
  if (req.user?.role !== 'HOST') {
    res.status(403).json({ message: 'Only hosts can do that.' });
    return;
  }

  next();
};
