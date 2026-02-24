// frontend/appointment.js
const API_BASE_URL = 'http://localhost:5000/api';

document.addEventListener('DOMContentLoaded', function() {
    loadAppointments();
    checkAuth();
});

async function loadAppointments() {
    const token = localStorage.getItem('healthtrack_token');
    
    try {
        const response = await fetch(`${API_BASE_URL}/appointments`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayAppointments(data.appointments);
            updateStats(data.appointments);
        } else {
            showError('Failed to load appointments');
        }
    } catch (error) {
        console.error('Error loading appointments:', error);
        showError('Network error. Please try again.');
    }
}

function displayAppointments(appointments) {
    const listContainer = document.getElementById('appointmentsList');
    const noAppointments = document.getElementById('noAppointments');
    
    if (!listContainer) return;
    
    if (appointments.length === 0) {
        listContainer.innerHTML = '';
        noAppointments?.classList.remove('hidden');
        return;
    }
    
    noAppointments?.classList.add('hidden');
    
    // Sort by date (newest first)
    appointments.sort((a, b) => new Date(b.appointment_date) - new Date(a.appointment_date));
    
    listContainer.innerHTML = appointments.map(appointment => `
        <div class="doctor-card" style="margin-bottom: 20px;">
            <div class="doctor-header">
                <div class="doctor-avatar">
                    ${appointment.doctor_name.split(' ').map(n => n[0]).join('')}
                </div>
                <div class="doctor-info">
                    <h3>${appointment.doctor_name}</h3>
                    <div class="specialty">${appointment.specialty}</div>
                    <div class="rating">
                        <i class="fas fa-calendar"></i>
                        <span>${new Date(appointment.appointment_date).toLocaleDateString()} at ${appointment.appointment_time}</span>
                    </div>
                </div>
                <div class="status-badge status-${appointment.status}" style="background: ${getStatusColor(appointment.status)}; color: white; padding: 5px 15px; border-radius: 20px; font-size: 0.9rem;">
                    ${appointment.status.toUpperCase()}
                </div>
            </div>
            
            <div class="doctor-details">
                <div class="detail-row">
                    <span class="detail-label">Hospital</span>
                    <span class="detail-value">${appointment.hospital}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Patient</span>
                    <span class="detail-value">${appointment.patient_name}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Booking ID</span>
                    <span class="detail-value">${appointment.booking_id}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Booked On</span>
                    <span class="detail-value">${new Date(appointment.created_at).toLocaleDateString()}</span>
                </div>
            </div>
            
            ${appointment.status === 'upcoming' ? `
                <div class="doctor-actions">
                    <button class="btn btn-outline" onclick="cancelAppointment(${appointment.id})">
                        <i class="fas fa-times"></i>
                        Cancel
                    </button>
                    <button class="btn btn-primary" onclick="rescheduleAppointment(${appointment.id})">
                        <i class="fas fa-calendar-alt"></i>
                        Reschedule
                    </button>
                </div>
            ` : ''}
        </div>
    `).join('');
}

function getStatusColor(status) {
    switch(status) {
        case 'upcoming': return '#10b981';
        case 'completed': return '#3b82f6';
        case 'cancelled': return '#ef4444';
        case 'no_show': return '#f59e0b';
        default: return '#64748b';
    }
}

function updateStats(appointments) {
    const total = appointments.length;
    const upcoming = appointments.filter(a => a.status === 'upcoming').length;
    const completed = appointments.filter(a => a.status === 'completed').length;
    
    document.getElementById('totalAppointments').textContent = total;
    document.getElementById('upcomingAppointments').textContent = upcoming;
    document.getElementById('completedAppointments').textContent = completed;
}

function filterAppointments(filter) {
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.getElementById(`filter${filter.charAt(0).toUpperCase() + filter.slice(1)}`).classList.add('active');
    
    // Reload with filter
    loadAppointmentsWithFilter(filter);
}

async function loadAppointmentsWithFilter(status) {
    const token = localStorage.getItem('healthtrack_token');
    
    try {
        let url = `${API_BASE_URL}/appointments`;
        if (status !== 'all') {
            url += `?status=${status}`;
        }
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            displayAppointments(data.appointments);
        }
    } catch (error) {
        console.error('Error loading filtered appointments:', error);
    }
}

async function cancelAppointment(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) return;
    
    const token = localStorage.getItem('healthtrack_token');
    
    try {
        const response = await fetch(`${API_BASE_URL}/appointments/${appointmentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ status: 'cancelled' })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Appointment cancelled successfully');
            loadAppointments();
        } else {
            alert(data.error || 'Failed to cancel appointment');
        }
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        alert('Network error. Please try again.');
    }
}

function rescheduleAppointment(appointmentId) {
    alert('To reschedule, please book a new appointment with the doctor.');
    window.location.href = 'doctor-recommend.html';
}

function exportAppointments() {
    alert('Export feature coming soon!');
}

function showError(message) {
    const noAppointments = document.getElementById('noAppointments');
    if (noAppointments) {
        noAppointments.innerHTML = `
            <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--danger); margin-bottom: 20px;"></i>
            <h3>Error</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadAppointments()" style="margin-top: 20px;">
                <i class="fas fa-redo"></i> Try Again
            </button>
        `;
        noAppointments.classList.remove('hidden');
    }
}

function checkAuth() {
    const token = localStorage.getItem('healthtrack_token');
    if (!token) {
        window.location.href = 'index.html';
    }
}