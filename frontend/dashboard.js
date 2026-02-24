// frontend/dashboard.js
const API_BASE_URL = 'http://localhost:5000/api';

// Sidebar toggle for mobile
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const mainContent = document.getElementById('mainContent');
    
    sidebar.classList.toggle('active');
    
    if (window.innerWidth <= 768) {
        mainContent.style.marginLeft = sidebar.classList.contains('active') ? '250px' : '0';
    }
}

// Logout function
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('healthtrack_token');
        localStorage.removeItem('healthtrack_user');
        window.location.href = 'index.html';
    }
}

// Load user data from API
async function loadUserData() {
    const token = localStorage.getItem('healthtrack_token');
    
    if (!token) {
        window.location.href = 'index.html';
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const user = data.user;
            
            // Update UI with user data
            document.querySelectorAll('.user-name').forEach(el => {
                el.textContent = user.full_name || 'User';
            });
            
            const welcomeMessage = document.getElementById('welcomeMessage');
            if (welcomeMessage) {
                welcomeMessage.textContent = `Welcome back, ${user.full_name.split(' ')[0]}!`;
            }
            
            // Update avatar initials
            const initials = user.full_name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
            document.querySelectorAll('.avatar').forEach(el => {
                if (!el.querySelector('i')) { // Don't replace icon avatars
                    el.textContent = initials;
                }
            });
            
            // Load dashboard stats
            loadDashboardStats();
        } else {
            logout();
        }
    } catch (error) {
        console.error('Failed to load user data:', error);
    }
}

// Load dashboard statistics
async function loadDashboardStats() {
    const token = localStorage.getItem('healthtrack_token');
    
    try {
        // Load appointments count
        const appointmentsResponse = await fetch(`${API_BASE_URL}/appointments`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const appointmentsData = await appointmentsResponse.json();
        
        if (appointmentsData.success) {
            const appointments = appointmentsData.appointments;
            const upcoming = appointments.filter(a => a.status === 'upcoming').length;
            const completed = appointments.filter(a => a.status === 'completed').length;
            
            // Update stats
            const statNumbers = document.querySelectorAll('.stat-number');
            if (statNumbers.length >= 1) statNumbers[0].textContent = appointments.length; // Total
            if (statNumbers.length >= 2) statNumbers[1].textContent = upcoming; // Upcoming
            if (statNumbers.length >= 3) statNumbers[2].textContent = completed; // Completed
        }
    } catch (error) {
        console.error('Failed to load stats:', error);
    }
}

// ===== PROFILE DROPDOWN FUNCTIONS =====
function toggleProfileDropdown() {
    const dropdown = document.getElementById('profileDropdown');
    const overlay = document.getElementById('profileOverlay');
    
    dropdown.classList.toggle('active');
    overlay.style.display = dropdown.classList.contains('active') ? 'block' : 'none';
}

function closeProfileDropdown() {
    document.getElementById('profileDropdown').classList.remove('active');
    document.getElementById('profileOverlay').style.display = 'none';
}

async function viewProfile() {
    closeProfileDropdown();
    
    try {
        const token = localStorage.getItem('healthtrack_token');
        const response = await fetch(`${API_BASE_URL}/auth/profile`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            const user = data.user;
            const profileInfo = `
                === PROFILE INFORMATION ===
                
                Name: ${user.full_name}
                Email: ${user.email}
                Phone: ${user.phone || 'Not set'}
                Age: ${user.age || 'Not set'}
                Gender: ${user.gender || 'Not set'}
                City: ${user.city || 'Haripur'}
                Member Since: ${new Date(user.created_at).toLocaleDateString()}
                Last Login: ${user.last_login ? new Date(user.last_login).toLocaleString() : 'First time'}
            `;
            alert(profileInfo);
        }
    } catch (error) {
        alert('Failed to load profile');
    }
}

function editProfile() {
    closeProfileDropdown();
    
    const newPhone = prompt('Enter new phone number:', '+92 300 1234567');
    if (newPhone) {
        showToast('Profile update feature coming soon!', 'info');
    }
}

function changePassword() {
    closeProfileDropdown();
    
    const currentPass = prompt('Enter current password:');
    if (!currentPass) return;
    
    const newPass = prompt('Enter new password (min 8 characters):');
    if (!newPass || newPass.length < 8) {
        alert('Password must be at least 8 characters long');
        return;
    }
    
    const confirmPass = prompt('Confirm new password:');
    if (newPass !== confirmPass) {
        alert('Passwords do not match');
        return;
    }
    
    showToast('Password change feature coming soon!', 'info');
}

// Show toast message
function showToast(message, type = 'info') {
    const existingToast = document.querySelector('.toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 3000);
}

// Setup profile dropdown
function setupProfileDropdown() {
    const userProfile = document.querySelector('.user-profile');
    if (userProfile) {
        userProfile.onclick = function(event) {
            event.stopPropagation();
            toggleProfileDropdown();
        };
    }
    
    document.addEventListener('click', function(event) {
        const dropdown = document.getElementById('profileDropdown');
        const profile = document.querySelector('.user-profile');
        
        if (dropdown && dropdown.classList.contains('active') && 
            !dropdown.contains(event.target) && 
            !profile.contains(event.target)) {
            closeProfileDropdown();
        }
    });
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    loadUserData();
    setupProfileDropdown();
});

// Add toast styles
const toastStyles = document.createElement('style');
toastStyles.textContent = `
    .toast {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        padding: 15px 20px;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 9999;
        animation: slideIn 0.3s ease;
        min-width: 300px;
        max-width: 400px;
    }
    .toast-success { border-left: 4px solid #10b981; }
    .toast-error { border-left: 4px solid #ef4444; }
    .toast-info { border-left: 4px solid #3b82f6; }
    .toast i:first-child { font-size: 1.2rem; }
    .toast-success i:first-child { color: #10b981; }
    .toast-error i:first-child { color: #ef4444; }
    .toast-info i:first-child { color: #3b82f6; }
    .toast span { flex: 1; }
    .toast button {
        background: none;
        border: none;
        color: #64748b;
        cursor: pointer;
        padding: 5px;
    }
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(toastStyles);