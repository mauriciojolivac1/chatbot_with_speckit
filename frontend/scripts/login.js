/**
 * SpectKit Login Page JavaScript
 * Handles user authentication and login form interactions
 */

class LoginManager {
    constructor() {
        this.form = document.getElementById('loginForm');
        this.usernameInput = document.getElementById('username');
        this.passwordInput = document.getElementById('password');
        this.loginBtn = document.getElementById('loginBtn');
        this.btnText = document.querySelector('.btn-text');
        this.btnSpinner = document.querySelector('.btn-spinner');
        this.errorMessage = document.getElementById('errorMessage');

        this.apiBaseUrl = this.getApiBaseUrl();
        this.init();
    }

    init() {
        this.form.addEventListener('submit', this.handleLogin.bind(this));
        this.usernameInput.addEventListener('input', this.validateForm.bind(this));
        this.passwordInput.addEventListener('input', this.validateForm.bind(this));

        // Check if already logged in
        this.checkExistingSession();

        // Focus on username field
        this.usernameInput.focus();
    }

    getApiBaseUrl() {
        // Backend server is running on localhost:3002
        return 'http://localhost:3002/api';
    }

    async checkExistingSession() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/verify`, {
                method: 'GET',
                credentials: 'include'
            });

            if (response.ok) {
                // Already logged in, redirect to chat
                this.redirectToChat();
            }
        } catch (error) {
            // Not logged in or error, stay on login page
            console.log('No existing session found');
        }
    }

    validateForm() {
        const username = this.usernameInput.value.trim();
        const password = this.passwordInput.value.trim();
        const isValid = username.length > 0 && password.length > 0;

        this.loginBtn.disabled = !isValid;
        return isValid;
    }

    async handleLogin(event) {
        event.preventDefault();

        if (!this.validateForm()) {
            return;
        }

        const username = this.usernameInput.value.trim();
        const password = this.passwordInput.value.trim();

        this.setLoadingState(true);
        this.hideError();

        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                this.showSuccess();
                setTimeout(() => {
                    this.redirectToChat();
                }, 500);
            } else {
                this.showError(data.message || 'Login failed');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showError('Network error. Please check your connection and try again.');
        } finally {
            this.setLoadingState(false);
        }
    }

    setLoadingState(loading) {
        this.loginBtn.disabled = loading;
        this.btnText.style.display = loading ? 'none' : 'inline';
        this.btnSpinner.style.display = loading ? 'block' : 'none';

        if (loading) {
            this.loginBtn.classList.add('loading');
        } else {
            this.loginBtn.classList.remove('loading');
        }
    }

    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.style.display = 'block';
        this.errorMessage.style.animation = 'none';
        setTimeout(() => {
            this.errorMessage.style.animation = 'fadeIn 0.3s ease';
        }, 10);
    }

    hideError() {
        this.errorMessage.style.display = 'none';
    }

    showSuccess() {
        this.loginBtn.classList.add('success');
        this.btnText.textContent = 'Success!';
    }

    redirectToChat() {
        window.location.href = 'chat.html';
    }
}

// Initialize login manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new LoginManager();
});

// Add some utility functions for better UX
document.addEventListener('keydown', (event) => {
    // Allow Ctrl+Enter to submit form
    if (event.ctrlKey && event.key === 'Enter') {
        const loginBtn = document.getElementById('loginBtn');
        if (!loginBtn.disabled) {
            loginBtn.click();
        }
    }
});