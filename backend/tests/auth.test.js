const request = require('supertest');
const express = require('express');
const session = require('express-session');
const { requireAuth, validateCredentials, createSession } = require('../middleware/auth');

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

  // Test routes
  app.get('/protected', requireAuth, (req, res) => {
    res.json({ success: true, user: req.session.user });
  });

  app.post('/login-test', async (req, res) => {
    const { username, password } = req.body;
    const isValid = await validateCredentials(username, password);

    if (isValid) {
      createSession(req, username);
      res.json({ success: true });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  });

  return app;
};

describe('Authentication Middleware', () => {
  let app;

  beforeEach(() => {
    app = createTestApp();
  });

  describe('validateCredentials', () => {
    test('should validate correct credentials', async () => {
      const result = await validateCredentials('user', 'admin');
      expect(result).toBe(true);
    });

    test('should reject incorrect username', async () => {
      const result = await validateCredentials('invalid', 'admin');
      expect(result).toBe(false);
    });

    test('should reject incorrect password', async () => {
      const result = await validateCredentials('user', 'wrong');
      expect(result).toBe(false);
    });

    test('should reject empty credentials', async () => {
      const result1 = await validateCredentials('', 'admin');
      const result2 = await validateCredentials('user', '');
      const result3 = await validateCredentials('', '');

      expect(result1).toBe(false);
      expect(result2).toBe(false);
      expect(result3).toBe(false);
    });
  });

  describe('requireAuth middleware', () => {
    test('should allow access with valid session', async () => {
      const agent = request.agent(app);

      // First login to create session
      await agent
        .post('/login-test')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      // Then access protected route
      const response = await agent
        .get('/protected')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user.username).toBe('user');
    });

    test('should deny access without session', async () => {
      const response = await request(app)
        .get('/protected')
        .expect(401);

      expect(response.body.error).toBe('Authentication required');
    });

    test('should deny access with invalid session', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Cookie', ['connect.sid=invalid-session-id'])
        .expect(401);

      expect(response.body.error).toBe('Authentication required');
    });
  });

  describe('session management', () => {
    test('should create session on valid login', async () => {
      const response = await request(app)
        .post('/login-test')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      expect(response.body.success).toBe(true);

      // Check that session cookie is set
      expect(response.headers['set-cookie']).toBeDefined();
      expect(response.headers['set-cookie'][0]).toMatch(/connect\.sid/);
    });

    test('should maintain session across requests', async () => {
      const agent = request.agent(app);

      // Login
      await agent
        .post('/login-test')
        .send({ username: 'user', password: 'admin' })
        .expect(200);

      // Access protected route multiple times
      await agent.get('/protected').expect(200);
      await agent.get('/protected').expect(200);

      // Session should still be valid
      const response = await agent.get('/protected').expect(200);
      expect(response.body.user.username).toBe('user');
    });
  });
});