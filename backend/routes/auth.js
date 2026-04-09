const express = require('express');
const {
  validateCredentials,
  createSession,
  destroySession,
  getCurrentUser
} = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/login
 * Authenticate user and create session
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Username and password are required'
      });
    }

    // Validate credentials
    const isValid = await validateCredentials(username, password);
    if (!isValid) {
      return res.status(401).json({
        error: 'Authentication failed',
        message: 'Invalid username or password'
      });
    }

    // Create session
    createSession(req, username);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        username: username,
        loginTime: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      message: 'An error occurred during login'
    });
  }
});

/**
 * POST /api/auth/logout
 * Destroy user session
 */
router.post('/logout', (req, res) => {
  try {
    destroySession(req);
    res.json({
      success: true,
      message: 'Logout successful'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      message: 'An error occurred during logout'
    });
  }
});

/**
 * GET /api/auth/verify
 * Verify current session and return user info
 */
router.get('/verify', (req, res) => {
  try {
    const user = getCurrentUser(req);

    if (!user) {
      return res.status(401).json({
        error: 'Not authenticated',
        message: 'No active session found'
      });
    }

    res.json({
      success: true,
      user: user
    });

  } catch (error) {
    console.error('Session verification error:', error);
    res.status(500).json({
      error: 'Verification failed',
      message: 'An error occurred during session verification'
    });
  }
});

/**
 * GET /api/auth/status
 * Get authentication status (for debugging)
 */
router.get('/status', (req, res) => {
  const user = getCurrentUser(req);
  res.json({
    authenticated: !!user,
    user: user,
    sessionId: req.session.id,
    sessionExpiry: req.session.cookie.expires
  });
});

module.exports = router;