const bcrypt = require('bcrypt');

/**
 * Authentication middleware for session-based auth
 * Checks if user is logged in via session
 */
const requireAuth = (req, res, next) => {
  if (!req.session.user) {
    return res.status(401).json({
      error: 'Authentication required',
      message: 'Please log in to access this resource'
    });
  }

  // Refresh session expiry on activity
  req.session.cookie.maxAge = 5 * 60 * 1000; // 5 minutes
  next();
};

/**
 * Optional authentication middleware
 * Adds user info to request if logged in, but doesn't block access
 */
const optionalAuth = (req, res, next) => {
  if (req.session.user) {
    req.session.cookie.maxAge = 5 * 60 * 1000; // 5 minutes
  }
  next();
};

/**
 * Validate login credentials
 * In production, this would check against a database
 */
const validateCredentials = async (username, password) => {
  // Simple hardcoded credentials for MVP
  // In production: check against database with hashed passwords
  const validCredentials = {
    user: 'admin'
  };

  if (!validCredentials[username]) {
    return false;
  }

  // For MVP, direct password comparison
  // In production: return await bcrypt.compare(password, storedHash);
  return password === validCredentials[username];
};

/**
 * Create user session
 */
const createSession = (req, username) => {
  req.session.user = {
    username: username,
    loginTime: new Date().toISOString(),
    sessionId: req.session.id
  };
};

/**
 * Destroy user session
 */
const destroySession = (req) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destruction error:', err);
    }
  });
};

/**
 * Get current user from session
 */
const getCurrentUser = (req) => {
  return req.session.user || null;
};

module.exports = {
  requireAuth,
  optionalAuth,
  validateCredentials,
  createSession,
  destroySession,
  getCurrentUser
};