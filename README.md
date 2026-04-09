# SpectKit Chatbot

A modern web-based chatbot application with AI integration using DeepSeek API, featuring user authentication, session management, and conversation history.

## Features

- 🔐 Secure user authentication with session management
- 🤖 AI-powered chat using DeepSeek API
- 💬 Real-time conversation with typing animations
- 📚 Conversation history persistence
- 🎨 Modern, responsive UI design
- ⚡ Fast response times (< 3 seconds)
- 🔄 Automatic session timeout (5 minutes)

## Architecture

### Frontend
- **HTML5/CSS3/JavaScript ES6+**
- Responsive design for mobile and desktop
- Modern UI with animations and transitions

### Backend
- **Node.js + Express**
- RESTful API design
- Secure session management
- DeepSeek API proxy integration

### Deployment
- **Render.com**: Static Site + Web Service
- Automatic deployments from GitHub
- Environment-based configuration

## Quick Start

### Prerequisites
- Node.js 18+
- Git
- Modern web browser

### Local Development

1. **Clone the repository**
   ```bash
   git clone https://github.com/mauriciojolivac1/spectkit.git
   cd spectkit
   ```

2. **Setup Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your DeepSeek API key
   npm run dev
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   # Serve static files (use any static server)
   python -m http.server 3000
   ```

4. **Access Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3000/api

### Login Credentials
- Username: `user`
- Password: `admin`

## Project Structure

```
spectkit/
├── backend/                 # Node.js/Express API server
│   ├── server.js           # Main server file
│   ├── routes/             # API route handlers
│   ├── middleware/         # Custom middleware
│   ├── package.json        # Dependencies
│   └── .env.example        # Environment template
├── frontend/               # Static web files
│   ├── index.html          # Login page
│   ├── chat.html           # Chat interface
│   ├── styles/             # CSS stylesheets
│   └── scripts/            # JavaScript files
└── specs/                  # Feature specifications
    └── 002-implement-chatbot/
        ├── spec.md         # Feature specification
        ├── plan.md         # Implementation plan
        ├── tasks.md        # Task breakdown
        └── research.md     # Technical research
```

## API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/verify` - Session verification

### Chat Endpoints
- `POST /api/chat/message` - Send message to AI
- `GET /api/chat/welcome` - Get welcome message

### History Endpoints
- `GET /api/history` - Get conversation history
- `POST /api/history` - Save conversation history
- `DELETE /api/history` - Clear conversation history

## Development

### Testing
```bash
cd backend
npm test
```

### Code Style
- JavaScript ES6+ features
- Async/await for asynchronous operations
- Modular code organization
- Consistent error handling

## Deployment

### Render.com Configuration

1. **Frontend Static Site**
   - Repository: `mauriciojolivac1/spectkit`
   - Root Directory: `frontend`
   - Build Command: (empty for static)
   - Publish Directory: `.`

2. **Backend Web Service**
   - Repository: `mauriciojolivac1/spectkit`
   - Root Directory: `backend`
   - Runtime: Node.js
   - Build Command: `npm install`
   - Start Command: `npm start`

### Environment Variables
```
DEEPSEEK_API_KEY=sk-...
SESSION_SECRET=secure-random-string
FRONTEND_URL=https://your-frontend.onrender.com
NODE_ENV=production
```

## Security

- API keys stored securely in environment variables
- Backend proxy prevents frontend API key exposure
- Session-based authentication with automatic timeout
- Input validation and sanitization
- HTTPS required in production

## Performance

- Target response time: < 3 seconds for AI responses
- Initial page load: < 2 seconds
- Uptime target: 99%
- Optimized for mobile devices

## Contributing

1. Follow the Speckit development workflow
2. Create feature branches for new functionality
3. Write tests for new features
4. Ensure all tests pass before merging
5. Update documentation as needed

## License

MIT License - see LICENSE file for details.

## Support

For issues or questions:
1. Check existing GitHub issues
2. Review documentation
3. Create a new issue with detailed information