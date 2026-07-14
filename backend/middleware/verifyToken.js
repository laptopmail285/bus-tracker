const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, async (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token. Please log in again.' });
    }

    try {
      const user = await User.findById(decoded.id).select('activeSessionId');
      if (!user || user.activeSessionId !== decoded.sid) {
        return res.status(401).json({
          error: 'You have been logged out because this account was signed in on another device.',
          code: 'SESSION_REPLACED'
        });
      }
    } catch (dbErr) {
      console.error('Session check error:', dbErr);
      return res.status(500).json({ error: 'Could not verify session.' });
    }

    req.driver = decoded;
    next();
  });
}

module.exports = verifyToken;
