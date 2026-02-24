// frontend/auth.js
const API_BASE_URL = 'http://localhost:5000/api';

// Tab switching
function switchTab(tabName) {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const loginTab = document.querySelector('.login-tab:nth-child(1)');
    const registerTab = document.querySelector('.login-tab:nth-child(2)');
    
    if (tabName === 'login') {
        loginForm.style.display = 'block';
        registerForm.style.display = 'none';
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
    } else {
        loginForm.style.display = 'none';
        registerForm.style.display = 'block';
        loginTab.classList.remove('active');
        registerTab.classList.add('active');
    }
}

// Toggle password visibility
function togglePassword(fieldId) {
    const field = document.getElementById(fieldId);
    const toggleBtn = field.parentElement.querySelector('.toggle-password i');
    
    if (field.type === 'password') {
        field.type = 'text';
        toggleBtn.classList.remove('fa-eye');
        toggleBtn.classList.add('fa-eye-slash');
    } else {
        field.type = 'password';
        toggleBtn.classList.remove('fa-eye-slash');
        toggleBtn.classList.add('fa-eye');
    }
}

// Form submission
document.addEventListener('DOMContentLoaded', function() {
    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            if (!email || !password) {
                showAuthError('Please fill in all fields');
                return;
            }
            
            if (!validateEmail(email)) {
                showAuthError('Please enter a valid email address');
                return;
            }
            
            await loginUser(email, password);
        });
    }
    
    // Registration form
    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const firstName = document.getElementById('firstName').value;
            const lastName = document.getElementById('lastName').value;
            const email = document.getElementById('regEmail').value;
            const phone = document.getElementById('phone').value;
            const dob = document.getElementById('dob').value;
            const gender = document.getElementById('gender').value;
            const password = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const terms = document.getElementById('terms').checked;
            
            if (!firstName || !lastName || !email || !phone || !dob || !gender || !password || !confirmPassword) {
                showAuthError('Please fill in all required fields');
                return;
            }
            
            if (!validateEmail(email)) {
                showAuthError('Please enter a valid email address');
                return;
            }
            
            if (!validatePhone(phone)) {
                showAuthError('Please enter a valid phone number');
                return;
            }
            
            if (password !== confirmPassword) {
                showAuthError('Passwords do not match');
                return;
            }
            
            if (password.length < 8) {
                showAuthError('Password must be at least 8 characters long');
                return;
            }
            
            if (!terms) {
                showAuthError('Please accept the Terms of Service');
                return;
            }
            
            // Calculate age from DOB
            const age = calculateAge(dob);
            
            await registerUser({
                full_name: `${firstName} ${lastName}`,
                email,
                phone,
                age,
                gender,
                password,
                city: 'Haripur'
            });
        });
    }
    
    // Check if already logged in
    checkAuth();
});

// Validation functions
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    return phone.replace(/\D/g, '').length >= 10;
}

function calculateAge(dob) {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
}

// API Calls
async function loginUser(email, password) {
    showAuthLoading('Authenticating...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.setItem('healthtrack_token', data.token);
            localStorage.setItem('healthtrack_user', JSON.stringify(data.user));
            
            showAuthSuccess('Login successful! Redirecting...');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } else {
            resetFormState();
            showAuthError(data.error || 'Login failed');
        }
    } catch (error) {
        resetFormState();
        showAuthError('Network error. Please try again.');
        console.error('Login error:', error);
    }
}

async function registerUser(userData) {
    showAuthLoading('Creating your account...');
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (data.success) {
            localStorage.setItem('healthtrack_token', data.token);
            localStorage.setItem('healthtrack_user', JSON.stringify(data.user));
            
            showAuthSuccess('Account created successfully! Redirecting...');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
        } else {
            resetFormState();
            showAuthError(data.error || 'Registration failed');
        }
    } catch (error) {
        resetFormState();
        showAuthError('Network error. Please try again.');
        console.error('Registration error:', error);
    }
}

// UI Helper Functions
function showAuthError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'auth-error';
    errorDiv.innerHTML = `
        <i class="fas fa-exclamation-circle"></i>
        <span>${message}</span>
    `;
    
    // Remove existing error
    const existingError = document.querySelector('.auth-error');
    if (existingError) existingError.remove();
    
    // Insert error
    const form = document.querySelector('.login-form[style*="display: block"]');
    if (form) {
        form.insertBefore(errorDiv, form.firstChild);
    }
    
    setTimeout(() => {
        if (errorDiv.parentElement) {
            errorDiv.remove();
        }
    }, 5000);
}

function showAuthLoading(message) {
    const submitBtn = document.querySelector('.login-form[style*="display: block"] .login-btn');
    
    if (submitBtn) {
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = `
            <div class="spinner" style="width: 20px; height: 20px; border: 2px solid rgba(255,255,255,0.3); border-top-color: white; border-radius: 50%; animation: spin 1s linear infinite;"></div>
            <span>${message}</span>
        `;
        submitBtn.disabled = true;
        submitBtn.dataset.original = originalText;
    }
}

function showAuthSuccess(message) {
    const submitBtn = document.querySelector('.login-form[style*="display: block"] .login-btn');
    
    if (submitBtn) {
        submitBtn.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span>${message}</span>
        `;
        submitBtn.style.background = '#10b981';
    }
}

function resetFormState() {
    const submitBtn = document.querySelector('.login-form[style*="display: block"] .login-btn');
    
    if (submitBtn && submitBtn.dataset.original) {
        submitBtn.innerHTML = submitBtn.dataset.original;
        submitBtn.disabled = false;
        submitBtn.style.background = '';
    }
}

function checkAuth() {
    const token = localStorage.getItem('healthtrack_token');
    const user = localStorage.getItem('healthtrack_user');
    
    if (token && user && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
    }
}

// Add spinner animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        to { transform: rotate(360deg); }
    }
    .auth-error {
        background: #fee2e2;
        color: #dc2626;
        padding: 12px 15px;
        border-radius: 8px;
        margin-bottom: 20px;
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 0.9rem;
        animation: fadeIn 0.3s ease;
    }
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(-10px); }
        to { opacity: 1; transform: translateY(0); }
    }
`;
document.head.appendChild(style);