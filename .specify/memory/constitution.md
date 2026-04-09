<!-- Sync Impact Report
Version change: N/A → 1.0.0
List of modified principles: N/A (initial creation)
Added sections: Core Principles, Additional Requirements, Development Workflow
Removed sections: N/A
Templates requiring updates: plan-template.md (constitution check), spec-template.md (alignment section), tasks-template.md (principle categories)
Follow-up TODOs: None
-->
# SpectKit Chatbot Constitution

## Core Principles

### I. Security and Privacy
All sensitive data including API keys and user credentials must be stored securely in environment variables. Backend must proxy all external API calls to prevent exposure in frontend code. No hardcoding of credentials allowed.

### II. User Authentication and Session Management
Implement simple username/password authentication with validation: no empty fields, trim whitespace. Sessions expire after 5 minutes of inactivity with automatic redirect to login.

### III. Real-time Chat Integration
Provide seamless integration with DeepSeek AI through secure backend proxy. Ensure response times under 3 seconds for optimal user experience.

### IV. Data Persistence and Management
Store conversation history persistently in backend. Allow users to clear their history. Maintain data integrity and privacy.

### V. Modern User Experience
Deliver responsive, animated UI with modern design principles. Include loading indicators, clear error messages, and smooth transitions.

## Additional Requirements

Technology Stack: Frontend - HTML5/CSS3/JavaScript ES6+, Backend - Node.js with Express. Deployment on Render.com with separate static site and web service.

Performance Standards: Initial load <2 seconds, bot response <3 seconds, uptime 99%.

Security Requirements: Use HTTPS in production, hash passwords with bcrypt, validate all inputs.

## Development Workflow

Code Review Requirements: All changes must verify compliance with constitution principles.

Testing Gates: Unit tests for core functionality, integration tests for API calls.

Deployment Approval: Automatic deploys from main branch after passing checks.

## Governance

Constitution supersedes all other practices. Amendments require maintainer approval and documentation. Semantic versioning for constitution changes. All PRs must verify compliance with principles.

**Version**: 1.0.0 | **Ratified**: 2026-04-08 | **Last Amended**: 2026-04-08
