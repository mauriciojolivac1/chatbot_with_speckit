const express = require('express');
const axios = require('axios');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// DeepSeek API configuration
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_MODEL = 'deepseek-chat';

/**
 * POST /api/chat/message
 * Send message to DeepSeek AI and get response
 */
router.post('/message', requireAuth, async (req, res) => {
  try {
    const { message, conversationHistory = [] } = req.body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Validation error',
        message: 'Message is required and must be a string'
      });
    }

    // Check API key
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: 'Configuration error',
        message: 'DeepSeek API key not configured'
      });
    }

    // Validate and prepare messages for DeepSeek API
    const validConversationHistory = Array.isArray(conversationHistory)
      ? conversationHistory.filter((item) => item && typeof item.role === 'string' && typeof item.content === 'string')
      : [];

    const messages = [
      {
        role: 'system',
        content: 'You are a helpful AI assistant. Provide clear, concise, and accurate responses. Keep your answers under 500 words unless specifically asked for longer content.'
      },
      ...validConversationHistory.slice(-10), // Keep last 10 messages for context
      {
        role: 'user',
        content: message
      }
    ];

    // Call DeepSeek API
    const response = await axios.post(DEEPSEEK_API_URL, {
      model: DEEPSEEK_MODEL,
      messages: messages,
      max_tokens: 1000,
      temperature: 0.7,
      stream: false
    }, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30 second timeout
    });

    // Extract response
    const aiResponse = response.data.choices[0]?.message?.content;

    if (!aiResponse) {
      throw new Error('Invalid response from DeepSeek API');
    }

    // Return response
    res.json({
      success: true,
      message: aiResponse,
      timestamp: new Date().toISOString(),
      model: DEEPSEEK_MODEL
    });

  } catch (error) {
    console.error('Chat API error:', error);

    // Handle different error types
    if (error.response) {
      // DeepSeek API error
      const status = error.response.status;
      const message = error.response.data?.error?.message || 'AI service error';

      if (status === 401) {
        return res.status(500).json({
          error: 'Authentication error',
          message: 'Invalid API key configuration'
        });
      } else if (status === 429) {
        return res.status(429).json({
          error: 'Rate limit exceeded',
          message: 'Too many requests. Please try again later.'
        });
      } else {
        return res.status(status).json({
          error: 'AI service error',
          message: message
        });
      }
    } else if (error.code === 'ECONNABORTED') {
      return res.status(504).json({
        error: 'Timeout error',
        message: 'AI service took too long to respond'
      });
    } else {
      return res.status(500).json({
        error: 'Chat service error',
        message: 'An error occurred while processing your message'
      });
    }
  }
});

/**
 * GET /api/chat/welcome
 * Get welcome message for new conversations
 */
router.get('/welcome', requireAuth, (req, res) => {
  res.json({
    success: true,
    message: "Hello! I'm your AI assistant. How can I help you today?",
    timestamp: new Date().toISOString()
  });
});

/**
 * POST /api/chat/typing
 * Simulate typing indicator (for frontend UX)
 */
router.post('/typing', requireAuth, (req, res) => {
  // Simulate AI "thinking" time
  setTimeout(() => {
    res.json({
      success: true,
      typing: false,
      estimatedResponseTime: Math.floor(Math.random() * 2000) + 1000 // 1-3 seconds
    });
  }, 500);
});

module.exports = router;