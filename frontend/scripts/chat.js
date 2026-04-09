/**
 * SpectKit Chat Interface JavaScript
 * Handles real-time chat with AI, message history, and UI interactions
 */

class ChatManager {
    constructor() {
        this.apiBaseUrl = this.getApiBaseUrl();
        this.messageInput = document.getElementById('messageInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.chatForm = document.getElementById('chatForm');
        this.chatMessages = document.getElementById('chatMessages');
        this.typingIndicator = document.getElementById('typingIndicator');
        this.charCount = document.getElementById('charCount');
        this.statusText = document.getElementById('statusText');
        this.welcomeText = document.getElementById('welcomeText');
        this.welcomeTime = document.getElementById('welcomeTime');

        // Modal elements
        this.clearModal = document.getElementById('clearModal');
        this.logoutModal = document.getElementById('logoutModal');
        this.errorToast = document.getElementById('errorToast');

        this.conversationHistory = [];
        this.isTyping = false;
        this.init();
    }

    init() {
        this.checkAuthentication();
        this.setupEventListeners();
        this.loadWelcomeMessage();
        this.updateCharCount();

        this.sessionWarning = document.getElementById('sessionWarning');
        this.sessionWarningTime = document.getElementById('sessionWarningTime');
        this.warningThresholdSeconds = 60;
        this.sessionCheckInterval = null;

        this.refreshSessionInfo();
        this.sessionCheckInterval = setInterval(() => {
            this.refreshSessionInfo();
        }, 30000);
    }

    getApiBaseUrl() {
        return 'http://localhost:3002/api';
    }

    async checkAuthentication() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/verify`, {
                credentials: 'include'
            });

            if (!response.ok) {
                this.redirectToLogin();
                return;
            }

            await this.loadConversationHistory();
        } catch (error) {
            console.error('Auth check failed:', error);
            this.redirectToLogin();
        }
    }

    async verifySession() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/verify`, {
                credentials: 'include'
            });

            if (!response.ok) {
                this.showErrorToast('Sesión expirada. Redirigiendo al login...');
                this.redirectToLogin();
            }
        } catch (error) {
            console.error('Session verification failed:', error);
            // Keep user on page; actual redirect occurs when next protected request fails.
        }
    }

    async refreshSessionInfo() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/status`, {
                credentials: 'include'
            });

            if (!response.ok) {
                this.hideSessionWarning();
                this.verifySession();
                return;
            }

            const data = await response.json();
            const expiry = data.sessionExpiry ? new Date(data.sessionExpiry) : null;

            if (!data.authenticated) {
                this.showErrorToast('Sesión expirada. Redirigiendo al login...');
                this.redirectToLogin();
                return;
            }

            if (!expiry) {
                this.hideSessionWarning();
                return;
            }

            const secondsLeft = Math.max(0, Math.round((expiry - new Date()) / 1000));

            if (secondsLeft <= 0) {
                this.showErrorToast('Sesión expirada. Redirigiendo al login...');
                this.redirectToLogin();
                return;
            }

            if (secondsLeft <= this.warningThresholdSeconds) {
                this.showSessionWarning(secondsLeft);
            } else {
                this.hideSessionWarning();
            }
        } catch (error) {
            console.error('Failed to refresh session info:', error);
            this.hideSessionWarning();
        }
    }

    showSessionWarning(secondsLeft) {
        if (!this.sessionWarning) {
            return;
        }

        const minutes = Math.floor(secondsLeft / 60);
        const seconds = secondsLeft % 60;
        const formatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        this.sessionWarningTime.textContent = formatted;
        this.sessionWarning.style.display = 'flex';
    }

    hideSessionWarning() {
        if (this.sessionWarning) {
            this.sessionWarning.style.display = 'none';
        }
    }

    setupEventListeners() {
        // Chat form
        this.chatForm.addEventListener('submit', this.handleSendMessage.bind(this));
        this.messageInput.addEventListener('input', this.updateCharCount.bind(this));
        this.messageInput.addEventListener('keydown', this.handleKeyDown.bind(this));

        // Header buttons
        document.getElementById('backBtn').addEventListener('click', async () => {
            try {
                await fetch(`${this.apiBaseUrl}/auth/logout`, {
                    method: 'POST',
                    credentials: 'include'
                });
            } catch (error) {
                console.error('Logout error:', error);
            }
            this.redirectToLogin();
        });

        document.getElementById('clearBtn').addEventListener('click', this.showClearModal.bind(this));
        document.getElementById('logoutBtn').addEventListener('click', this.showLogoutModal.bind(this));

        // Modal actions
        document.getElementById('clearConfirm').addEventListener('click', this.clearConversation.bind(this));
        document.getElementById('clearCancel').addEventListener('click', this.hideClearModal.bind(this));
        document.getElementById('logoutConfirm').addEventListener('click', this.handleLogout.bind(this));
        document.getElementById('logoutCancel').addEventListener('click', this.hideLogoutModal.bind(this));

        // Click outside modal to close
        this.clearModal.addEventListener('click', (e) => {
            if (e.target === this.clearModal) this.hideClearModal();
        });
        this.logoutModal.addEventListener('click', (e) => {
            if (e.target === this.logoutModal) this.hideLogoutModal();
        });
    }

    async loadWelcomeMessage() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/chat/welcome`, {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.welcomeText.textContent = data.message;
                this.welcomeTime.textContent = 'Just now';
            }
        } catch (error) {
            console.error('Failed to load welcome message:', error);
        }
    }

    async loadConversationHistory() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/history`, {
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                const rawHistory = data.history || [];

                // Convert saved history entries into messages with role/content format
                this.conversationHistory = rawHistory.reduce((messages, entry) => {
                    if (entry.message && typeof entry.message === 'string') {
                        messages.push({ role: 'user', content: entry.message });
                    }
                    if (entry.response && typeof entry.response === 'string') {
                        messages.push({ role: 'assistant', content: entry.response });
                    }
                    return messages;
                }, []);

                // Render existing messages
                rawHistory.forEach(entry => {
                    if (entry.message) {
                        this.addMessageToUI('user', entry.message, new Date(entry.timestamp));
                    }
                    if (entry.response) {
                        this.addMessageToUI('ai', entry.response, new Date(entry.timestamp));
                    }
                });
            }
        } catch (error) {
            console.error('Failed to load conversation history:', error);
            this.showErrorToast('Failed to load conversation history');
        }
    }

    updateCharCount() {
        const length = this.messageInput.value.length;
        this.charCount.textContent = `${length}/1000`;

        // Update send button state
        this.sendBtn.disabled = length === 0 || length > 1000;
    }

    handleKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            if (!this.sendBtn.disabled) {
                this.chatForm.dispatchEvent(new Event('submit'));
            }
        }
    }

    async handleSendMessage(event) {
        event.preventDefault();

        const message = this.messageInput.value.trim();
        if (!message || message.length > 1000) {
            return;
        }

        // Clear input and disable form
        this.messageInput.value = '';
        this.updateCharCount();
        this.setFormDisabled(true);
        this.statusText.textContent = 'Sending...';

        // Add user message to UI
        const userMessageTime = new Date();
        this.addMessageToUI('user', message, userMessageTime);

        // Show typing indicator
        this.showTypingIndicator();

        try {
            // Send to AI
            const response = await fetch(`${this.apiBaseUrl}/chat/message`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    message: message,
                    conversationHistory: this.conversationHistory.slice(-10) // Last 10 messages for context
                })
            });

            if (response.status === 401) {
                this.redirectToLogin();
                return;
            }

            const data = await response.json();

            if (response.ok && data.success) {
                const aiMessageTime = new Date();
                this.addMessageToUI('ai', data.message, aiMessageTime);

                // Save to history
                await this.saveToHistory(message, data.message, aiMessageTime);

                // Update conversation history
                this.conversationHistory.push({
                    role: 'user',
                    content: message
                });
                this.conversationHistory.push({
                    role: 'assistant',
                    content: data.message
                });

            } else {
                this.showErrorToast(data.message || 'Failed to get AI response');
                // Re-enable form on error
                this.setFormDisabled(false);
            }

        } catch (error) {
            console.error('Chat error:', error);
            this.showErrorToast('Network error. Please check your connection.');
            this.setFormDisabled(false);
        } finally {
            this.hideTypingIndicator();
            this.statusText.textContent = 'Ready';
        }
    }

    addMessageToUI(sender, message, timestamp) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;

        const avatar = document.createElement('div');
        avatar.className = `message-avatar ${sender}-avatar`;
        avatar.textContent = sender === 'user' ? '👤' : '🤖';

        const content = document.createElement('div');
        content.className = 'message-content';

        const text = document.createElement('div');
        text.className = 'message-text';
        text.textContent = message;

        const time = document.createElement('div');
        time.className = 'message-time';
        time.textContent = this.formatTime(timestamp);

        content.appendChild(text);
        content.appendChild(time);

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(content);

        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - date;

        if (diff < 60000) { // Less than 1 minute
            return 'Just now';
        } else if (diff < 3600000) { // Less than 1 hour
            const minutes = Math.floor(diff / 60000);
            return `${minutes}m ago`;
        } else if (diff < 86400000) { // Less than 1 day
            const hours = Math.floor(diff / 3600000);
            return `${hours}h ago`;
        } else {
            return date.toLocaleDateString();
        }
    }

    showTypingIndicator() {
        this.typingIndicator.style.display = 'flex';
        this.isTyping = true;
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        this.typingIndicator.style.display = 'none';
        this.isTyping = false;
    }

    setFormDisabled(disabled) {
        this.messageInput.disabled = disabled;
        this.sendBtn.disabled = disabled || this.messageInput.value.length === 0;
    }

    scrollToBottom() {
        setTimeout(() => {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }, 100);
    }

    async saveToHistory(message, response, timestamp) {
        try {
            await fetch(`${this.apiBaseUrl}/history`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    message: message,
                    response: response,
                    timestamp: timestamp.toISOString()
                })
            });
        } catch (error) {
            console.error('Failed to save to history:', error);
        }
    }

    showClearModal() {
        this.clearModal.style.display = 'flex';
    }

    hideClearModal() {
        this.clearModal.style.display = 'none';
    }

    showLogoutModal() {
        this.logoutModal.style.display = 'flex';
    }

    hideLogoutModal() {
        this.logoutModal.style.display = 'none';
    }

    async clearConversation() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/history`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (response.status === 401) {
                this.redirectToLogin();
                return;
            }

            if (response.ok) {
                // Clear UI messages (keep welcome message)
                const messages = this.chatMessages.querySelectorAll('.message');
                messages.forEach(msg => msg.remove());

                // Clear conversation history
                this.conversationHistory = [];

                this.showSuccessToast('Conversation cleared');
            } else {
                this.showErrorToast('Failed to clear conversation');
            }
        } catch (error) {
            console.error('Clear conversation error:', error);
            this.showErrorToast('Network error while clearing conversation');
        }

        this.hideClearModal();
    }

    async handleLogout() {
        try {
            await fetch(`${this.apiBaseUrl}/auth/logout`, {
                method: 'POST',
                credentials: 'include'
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            this.hideLogoutModal();
            this.redirectToLogin();
        }
    }

    redirectToLogin() {
        clearInterval(this.sessionCheckInterval);
        window.location.href = 'index.html';
    }

    redirectToLogin() {
        window.location.href = 'index.html';
    }

    showErrorToast(message) {
        const toast = this.errorToast;
        document.getElementById('errorToastMessage').textContent = message;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
        }, 5000);
    }

    showSuccessToast(message) {
        // For now, just use error toast styling but green
        const toast = this.errorToast;
        toast.style.background = '#4caf50';
        document.getElementById('errorToastMessage').textContent = message;
        toast.style.display = 'block';

        setTimeout(() => {
            toast.style.display = 'none';
            toast.style.background = '#ff6b6b'; // Reset color
        }, 3000);
    }
}

// Initialize chat manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new ChatManager();
});