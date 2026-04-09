const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// In-memory storage for MVP
// In production: use database like MongoDB, PostgreSQL, etc.
let conversationHistory = {};

/**
 * GET /api/history
 * Get conversation history for current user
 */
router.get('/', requireAuth, (req, res) => {
  try {
    const username = req.session.user.username;
    const history = conversationHistory[username] || [];

    res.json({
      success: true,
      history: history,
      count: history.length
    });

  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({
      error: 'History retrieval failed',
      message: 'An error occurred while retrieving conversation history'
    });
  }
});

/**
 * POST /api/history
 * Save conversation message to history
 */
router.post('/', requireAuth, (req, res) => {
  try {
    const { message, response, timestamp } = req.body;
    const username = req.session.user.username;

    // Validate input
    if (!message || !response) {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Message and response are required'
      });
    }

    // Initialize user history if not exists
    if (!conversationHistory[username]) {
      conversationHistory[username] = [];
    }

    // Add to history
    const historyEntry = {
      id: Date.now().toString(),
      message: message,
      response: response,
      timestamp: timestamp || new Date().toISOString(),
      user: username
    };

    conversationHistory[username].push(historyEntry);

    // Keep only last 100 messages per user
    if (conversationHistory[username].length > 100) {
      conversationHistory[username] = conversationHistory[username].slice(-100);
    }

    res.json({
      success: true,
      message: 'History saved successfully',
      entry: historyEntry
    });

  } catch (error) {
    console.error('Save history error:', error);
    res.status(500).json({
      error: 'History save failed',
      message: 'An error occurred while saving conversation history'
    });
  }
});

/**
 * DELETE /api/history
 * Clear conversation history for current user
 */
router.delete('/', requireAuth, (req, res) => {
  try {
    const username = req.session.user.username;

    // Clear history
    conversationHistory[username] = [];

    res.json({
      success: true,
      message: 'Conversation history cleared successfully'
    });

  } catch (error) {
    console.error('Clear history error:', error);
    res.status(500).json({
      error: 'History clear failed',
      message: 'An error occurred while clearing conversation history'
    });
  }
});

/**
 * GET /api/history/stats
 * Get conversation statistics for current user
 */
router.get('/stats', requireAuth, (req, res) => {
  try {
    const username = req.session.user.username;
    const history = conversationHistory[username] || [];

    const stats = {
      totalMessages: history.length,
      totalWords: history.reduce((sum, entry) => {
        return sum + (entry.message.split(' ').length + entry.response.split(' ').length);
      }, 0),
      averageResponseLength: history.length > 0 ?
        Math.round(history.reduce((sum, entry) => sum + entry.response.split(' ').length, 0) / history.length) : 0,
      firstMessage: history.length > 0 ? history[0].timestamp : null,
      lastMessage: history.length > 0 ? history[history.length - 1].timestamp : null
    };

    res.json({
      success: true,
      stats: stats
    });

  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      error: 'Stats retrieval failed',
      message: 'An error occurred while retrieving conversation statistics'
    });
  }
});

module.exports = router;

// Export for testing
module.exports.clearHistory = () => {
  conversationHistory = {};
};