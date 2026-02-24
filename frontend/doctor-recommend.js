// frontend/doctor-recommend.js
const API_BASE_URL = 'http://localhost:5000/api';

let doctorsData = [];
let selectedDoctorForBooking = null;

document.addEventListener('DOMContentLoaded', function() {
    loadDoctors();
    checkAuth();
    
    // Check if disease parameter is in URL (from symptom checker)
    const urlParams = new URLSearchParams(window.location.search);
    const disease = urlParams.get('disease');
    if (disease) {
        searchByDisease(disease);
    }
});

async function loadDoctors(filteredDoctors = null) {
    try {
        const specialty = document.getElementById('specialtyFilter')?.value || '';
        
        let url = `${API_BASE_URL}/doctors?city=Haripur`;
        if (specialty) {
            url += `&specialty=${encodeURIComponent(specialty)}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.success) {
            doctorsData = data.doctors;
            displayDoctors(doctorsData);
        } else {
            showError('Failed to load doctors');
        }
    } catch (error) {
        console.error('Error loading doctors:', error);
        showError('Network error. Please try again.');
    }
}

async function searchByDisease(disease) {
    try {
        const response = await fetch(`${API_BASE_URL}/doctors/recommend-by-disease`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ disease })
        });
        
        const data = await response.json();
        
        if (data.success) {
            doctorsData = data.doctors;
            displayDoctors(doctorsData, `Recommended doctors for ${disease.replace(/_/g, ' ')}`);
            
            // Update filter to show recommended specialty
            const specialtyFilter = document.getElementById('specialtyFilter');
            if (specialtyFilter && data.recommended_specialty) {
                // Check if option exists
                let optionExists = false;
                for (let i = 0; i < specialtyFilter.options.length; i++) {
                    if (specialtyFilter.options[i].value === data.recommended_specialty) {
                        optionExists = true;
                        break;
                    }
                }
                if (!optionExists) {
                    const option = document.createElement('option');
                    option.value = data.recommended_specialty;
                    option.text = data.recommended_specialty;
                    option.selected = true;
                    specialtyFilter.appendChild(option);
                }
            }
        }
    } catch (error) {
        console.error('Error searching by disease:', error);
    }
}

function displayDoctors(doctors, title = null) {
    const grid = document.getElementById('doctorsGrid');
    const noResults = document.getElementById('noResults');
    const pageHeader = document.querySelector('.page-header h1');
    
    if (!grid) return;
    
    if (title && pageHeader) {
        pageHeader.innerHTML = `<i class="fas fa-user-md"></i> ${title}`;
    }
    
    if (doctors.length === 0) {
        grid.innerHTML = '';
        noResults?.classList.remove('hidden');
        return;
    }
    
    noResults?.classList.add('hidden');
    
    grid.innerHTML = doctors.map(doctor => `
        <div class="doctor-card">
            <div class="doctor-header">
                <div class="doctor-avatar">
                    ${getInitials(doctor.name)}
                </div>
                <div class="doctor-info">
                    <h3>${doctor.name}</h3>
                    <div class="specialty">${doctor.specialty}</div>
                    <div class="rating">
                        ${generateStars(doctor.rating || 4.5)}
                        <span>${doctor.rating || 4.5} (${doctor.total_reviews || 0} reviews)</span>
                    </div>
                </div>
            </div>
            
            <div class="doctor-details">
                <div class="detail-row">
                    <span class="detail-label">Experience</span>
                    <span class="detail-value">${doctor.experience_years} years</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Hospital</span>
                    <span class="detail-value">${doctor.hospital}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Timings</span>
                    <span class="detail-value">${doctor.timings}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Consultation Fee</span>
                    <span class="detail-value">Rs. ${doctor.fee || 1500}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Languages</span>
                    <span class="detail-value">${doctor.languages ? doctor.languages.join(', ') : 'Urdu, English'}</span>
                </div>
            </div>
            
            <div class="doctor-actions">
                <button class="btn btn-outline" onclick="viewDoctorDetails(${doctor.id})">
                    <i class="fas fa-eye"></i> View Details
                </button>
                <button class="btn btn-primary" onclick="showTimeSlots(${doctor.id}, '${doctor.name}', '${doctor.specialty}')">
                    <i class="fas fa-calendar-check"></i> Book Appointment
                </button>
            </div>
        </div>
    `).join('');
}

function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
}

function generateStars(rating) {
    let stars = '';
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    
    for (let i = 1; i <= 5; i++) {
        if (i <= fullStars) {
            stars += '<i class="fas fa-star"></i>';
        } else if (i === fullStars + 1 && hasHalfStar) {
            stars += '<i class="fas fa-star-half-alt"></i>';
        } else {
            stars += '<i class="far fa-star"></i>';
        }
    }
    
    return stars;
}

function filterDoctors() {
    loadDoctors();
}

async function searchDoctors() {
    const searchInput = document.getElementById('doctorSearch');
    if (!searchInput) return;
    
    const query = searchInput.value.trim();
    if (query.length < 2) {
        loadDoctors();
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/doctors/search?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        if (data.success) {
            displayDoctors(data.doctors, `Search results for "${query}"`);
        }
    } catch (error) {
        console.error('Error searching doctors:', error);
    }
}

async function viewDoctorDetails(doctorId) {
    try {
        const response = await fetch(`${API_BASE_URL}/doctors/${doctorId}`);
        const data = await response.json();
        
        if (data.success) {
            const doctor = data.doctor;
            const languages = doctor.languages ? doctor.languages.join(', ') : 'Urdu, English';
            
            const details = `
                Name: ${doctor.name}
                Specialty: ${doctor.specialty}
                Qualification: ${doctor.qualification}
                Experience: ${doctor.experience_years} years
                Hospital: ${doctor.hospital}
                Timings: ${doctor.timings}
                Fee: Rs. ${doctor.fee || 1500}
                Languages: ${languages}
                Rating: ${doctor.rating || 4.5}/5
            `;
            
            alert(details);
        }
    } catch (error) {
        console.error('Error loading doctor details:', error);
        alert('Failed to load doctor details');
    }
}

function showTimeSlots(doctorId, doctorName, specialty) {
    selectedDoctorForBooking = { id: doctorId, name: doctorName, specialty };
    
    document.getElementById('selectedDoctorName').textContent = doctorName;
    document.getElementById('selectedDoctorSpecialty').textContent = specialty;
    
    // Generate time slots based on typical clinic hours
    const timeSlots = [
        "9:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
        "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"
    ];
    
    const slotsGrid = document.getElementById('timeSlotsGrid');
    slotsGrid.innerHTML = timeSlots.map(slot => `
        <div class="time-slot-option" onclick="selectTimeSlot(this, '${slot}')">
            ${slot}
        </div>
    `).join('');
    
    document.getElementById('timeSlotsModal').classList.add('active');
}

function selectTimeSlot(element, time) {
    document.querySelectorAll('.time-slot-option').forEach(el => {
        el.classList.remove('selected');
    });
    
    element.classList.add('selected');
    selectedDoctorForBooking.time = time;
}

function closeTimeSlots() {
    document.getElementById('timeSlotsModal').classList.remove('active');
    selectedDoctorForBooking = null;
}

async function confirmBooking() {
    if (!selectedDoctorForBooking || !selectedDoctorForBooking.time) {
        alert('Please select a time slot');
        return;
    }
    
    const token = localStorage.getItem('healthtrack_token');
    const user = JSON.parse(localStorage.getItem('healthtrack_user') || '{}');
    
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const day = String(tomorrow.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;
    
    try {
        const response = await fetch(`${API_BASE_URL}/appointments`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                doctor_id: selectedDoctorForBooking.id,
                patient_name: user.name || 'Patient',
                patient_phone: user.phone || 'Not provided',
                appointment_date: formattedDate,
                appointment_time: selectedDoctorForBooking.time,
                symptoms: [],
                notes: ''
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`Appointment booked successfully! Booking ID: ${data.booking_id}`);
            closeTimeSlots();
            
            setTimeout(() => {
                window.location.href = 'appointment.html';
            }, 1500);
        } else {
            alert(data.error || 'Booking failed');
        }
    } catch (error) {
        console.error('Booking error:', error);
        alert('Failed to book appointment. Please try again.');
    }
}

function showError(message) {
    const noResults = document.getElementById('noResults');
    if (noResults) {
        noResults.innerHTML = `
            <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--danger); margin-bottom: 20px;"></i>
            <h3>Error</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="loadDoctors()" style="margin-top: 20px;">
                <i class="fas fa-redo"></i> Try Again
            </button>
        `;
        noResults.classList.remove('hidden');
    }
}

function checkAuth() {
    const token = localStorage.getItem('healthtrack_token');
    if (!token) {
        window.location.href = 'index.html';
    }
}