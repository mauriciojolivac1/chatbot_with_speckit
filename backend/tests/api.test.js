const request = require('supertest');
const express = require('express');
const session = require('express-session');

// Import routes
const authRoutes = require('../routes/auth');
const chatRoutes = require('../routes/chat');
const historyRoutes = require('../routes/history');

// Create test app
const createTestApp = () => {
  const app = express();
  app.use(express.json());

  // Session middleware for testing
  app.use(session({
    secret: 'test-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, httpOnly: true, maxAge: 5 * 60 * 1000 }
  }));

  // Mount routes
  app.use('/api/auth', authRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/history', historyRoutes);

  // Health check endpoint (same as in server.js)
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  });

  return app;
};

describe('API Integration Tests', () => {
  let app;

  beforeEach(() => {
    app = createTestApp();
    // Clear conversation history between tests
    if (historyRoutes.clearHistory) {
      historyRoutes.clearHistory();
    }
  });

  describe('Authentication API', () => {
    test('POST /api/auth/login - successful login', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.username).toBe('user');
      expect(response.body.user.loginTime).toBeDefined();
    });

    test('POST /api/auth/login - invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'user', password: 'wrong' })
        .expect(401);

      expect(response.body.error).toBe('Authentication failed');
    });

    test('POST /api/auth/login - missing fields', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ username: 'user' })
        .expect(400);

      expect(response.body.error).toBe('Validation error');
    });

    test('GET /api/auth/verify - with valid session', async () => {
      const agent = request.agent(app);

      // Login first
      await agent
        .post('/api/auth/login')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      // Verify session
      const response = await agent
        .get('/api/auth/verify')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.username).toBe('user');
    });

    test('GET /api/auth/verify - without session', async () => {
      const response = await request(app)
        .get('/api/auth/verify')
        .expect(401);

      expect(response.body.error).toBe('Not authenticated');
    });

    test('POST /api/auth/logout - successful logout', async () => {
      const agent = request.agent(app);

      // Login first
      await agent
        .post('/api/auth/login')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      // Logout
      const response = await agent
        .post('/api/auth/logout')
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify session is destroyed
      await agent
        .get('/api/auth/verify')
        .expect(401);
    });
  });

  describe('Chat API', () => {
    let agent;

    beforeEach(async () => {
      agent = request.agent(app);
      // Login for authenticated tests
      await agent
        .post('/api/auth/login')
        .send({ username: 'user', password: 'admin' })
        .expect(200);
    });

    test('GET /api/chat/welcome - get welcome message', async () => {
      const response = await agent
        .get('/api/chat/welcome')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBeDefined();
      expect(typeof response.body.message).toBe('string');
    });

    test('POST /api/chat/message - without authentication', async () => {
      const response = await request(app)
        .post('/api/chat/message')
        .send({ message: 'Hello' })
        .expect(401);

      expect(response.body.error).toBe('Authentication required');
    });

    test('POST /api/chat/message - missing message', async () => {
      const response = await agent
        .post('/api/chat/message')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation error');
    });

    test('POST /api/chat/message - invalid message type', async () => {
      const response = await agent
        .post('/api/chat/message')
        .send({ message: 123 })
        .expect(400);

      expect(response.body.error).toBe('Validation error');
    });

    // Note: Actual AI response test would require mocking the DeepSeek API
    // For now, we test the validation and auth requirements
  });

  describe('History API', () => {
    let agent;

    beforeEach(async () => {
      agent = request.agent(app);
      // Login for authenticated tests
      await agent
        .post('/api/auth/login')
        .send({ username: 'user', password: 'admin' })
        .expect(200);
    });

    test('GET /api/history - get empty history', async () => {
      const response = await agent
        .get('/api/history')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.history)).toBe(true);
      expect(response.body.count).toBe(0);
    });

    test('POST /api/history - save message', async () => {
      const messageData = {
        message: 'Hello AI',
        response: 'Hello human!',
        timestamp: new Date().toISOString()
      };

      const response = await agent
        .post('/api/history')
        .send(messageData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.entry.message).toBe(messageData.message);
      expect(response.body.entry.response).toBe(messageData.response);
    });

    test('POST /api/history - missing required fields', async () => {
      const response = await agent
        .post('/api/history')
        .send({ message: 'Hello' })
        .expect(400);

      expect(response.body.error).toBe('Validation error');
    });

    test('GET /api/history - after saving messages', async () => {
      // Save a message
      await agent
        .post('/api/history')
        .send({
          message: 'Test message',
          response: 'Test response'
        })
        .expect(200);

      // Get history
      const response = await agent
        .get('/api/history')
        .expect(200);

      expect(response.body.count).toBe(1);
      expect(response.body.history[0].message).toBe('Test message');
      expect(response.body.history[0].response).toBe('Test response');
    });

    test('DELETE /api/history - clear history', async () => {
      // Save a message
      await agent
        .post('/api/history')
        .send({
          message: 'Test message',
          response: 'Test response'
        })
        .expect(200);

      // Clear history
      const deleteResponse = await agent
        .delete('/api/history')
        .expect(200);

      expect(deleteResponse.body.success).toBe(true);

      // Verify history is empty
      const getResponse = await agent
        .get('/api/history')
        .expect(200);

      expect(getResponse.body.count).toBe(0);
    });

    test('GET /api/history/stats - get statistics', async () => {
      // Save some messages
      await agent
        .post('/api/history')
        .send({
          message: 'Hello world',
          response: 'Hi there! How can I help you?'
        })
        .expect(200);

      await agent
        .post('/api/history')
        .send({
          message: 'What is AI?',
          response: 'AI stands for Artificial Intelligence.'
        })
        .expect(200);

      // Get stats
      const response = await agent
        .get('/api/history/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.stats.totalMessages).toBe(2);
      expect(response.body.stats.totalWords).toBeGreaterThan(0);
      expect(response.body.stats.averageResponseLength).toBeGreaterThan(0);
    });
  });

  describe('Health Check', () => {
    test('GET /api/health - returns server status', async () => {
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.environment).toBeDefined();
    });
  });
});