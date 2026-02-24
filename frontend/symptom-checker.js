// frontend/symptom-checker.js
const API_BASE_URL = 'http://localhost:5000/api';

let currentPrediction = null;
let allSymptoms = [];
let selectedSymptoms = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    loadSymptoms();
    checkAIStatus();
    loadSymptomCategories();
    checkAuth();
});

// Load symptoms from API
async function loadSymptoms() {
    try {
        const response = await fetch(`${API_BASE_URL}/ai/symptoms`);
        const data = await response.json();
        
        if (data.success) {
            allSymptoms = data.model_features || [];
            displaySymptomsList(allSymptoms);
        }
    } catch (error) {
        console.error('Failed to load symptoms:', error);
        // Fallback to default symptoms
        loadDefaultSymptoms();
    }
}

function loadDefaultSymptoms() {
    const defaultSymptoms = [
        'itching', 'skin_rash', 'fatigue', 'headache', 'fever', 
        'cough', 'nausea', 'joint_pain', 'stomach_pain', 'chest_pain',
        'dizziness', 'vomiting', 'diarrhoea', 'constipation', 'back_pain'
    ];
    allSymptoms = defaultSymptoms;
    displaySymptomsList(defaultSymptoms);
}

function displaySymptomsList(symptoms) {
    const container = document.getElementById('symptomsList');
    if (!container) return;
    
    container.innerHTML = symptoms.map(symptom => {
        const displayName = symptom.replace(/_/g, ' ');
        const isSelected = selectedSymptoms.includes(symptom);
        return `
            <div class="symptom-item ${isSelected ? 'selected' : ''}" 
                 onclick="toggleSymptom('${symptom}')">
                <span class="symptom-name">${displayName}</span>
                <i class="fas ${isSelected ? 'fa-check-circle' : 'fa-plus-circle'}"></i>
            </div>
        `;
    }).join('');
}

// Check AI Status
async function checkAIStatus() {
    try {
        const response = await fetch(`${API_BASE_URL}/ai/status`);
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ AI Service Ready');
            
            const statusBar = document.createElement('div');
            statusBar.className = 'ai-status-bar';
            statusBar.innerHTML = `
                <span>🤖 AI Symptom Checker Ready</span>
                <span>${data.model.symptoms_count} symptoms • ${data.model.diseases_count} diseases</span>
            `;
            document.querySelector('.symptom-header')?.appendChild(statusBar);
        }
    } catch (error) {
        console.error('AI Status Check Failed:', error);
    }
}

// Load symptom categories
async function loadSymptomCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}/ai/symptoms`);
        const data = await response.json();
        
        if (data.success && data.symptoms) {
            const categoriesContainer = document.getElementById('symptom-categories');
            if (categoriesContainer) {
                // Group symptoms by category
                const categorized = {};
                data.symptoms.forEach(s => {
                    const category = s.category || 'other';
                    if (!categorized[category]) categorized[category] = [];
                    categorized[category].push(s.symptom_code);
                });
                
                let html = '<h3>Quick Select by Category</h3>';
                
                for (const [category, symptoms] of Object.entries(categorized)) {
                    html += `
                        <div class="category-group">
                            <h4>${category.toUpperCase()}</h4>
                            <div class="category-symptoms">
                                ${symptoms.slice(0, 6).map(symptom => `
                                    <button class="symptom-quick-btn" onclick="addSymptom('${symptom}')">
                                        ${symptom.replace(/_/g, ' ')}
                                    </button>
                                `).join('')}
                            </div>
                        </div>
                    `;
                }
                
                categoriesContainer.innerHTML = html;
            }
        }
    } catch (error) {
        console.error('Failed to load categories:', error);
    }
}

// Toggle symptom selection
function toggleSymptom(symptom) {
    const index = selectedSymptoms.indexOf(symptom);
    
    if (index === -1) {
        selectedSymptoms.push(symptom);
        showNotification(`✅ Added: ${symptom.replace(/_/g, ' ')}`);
    } else {
        selectedSymptoms.splice(index, 1);
        showNotification(`❌ Removed: ${symptom.replace(/_/g, ' ')}`);
    }
    
    updateSelectedSymptoms();
    displaySymptomsList(allSymptoms);
}

// Add symptom
function addSymptom(symptom) {
    if (!selectedSymptoms.includes(symptom)) {
        selectedSymptoms.push(symptom);
        updateSelectedSymptoms();
        displaySymptomsList(allSymptoms);
        showNotification(`✅ Added: ${symptom.replace(/_/g, ' ')}`);
    }
}

// Remove symptom
function removeSymptom(symptom) {
    const index = selectedSymptoms.indexOf(symptom);
    if (index !== -1) {
        selectedSymptoms.splice(index, 1);
        updateSelectedSymptoms();
        displaySymptomsList(allSymptoms);
        showNotification(`❌ Removed: ${symptom.replace(/_/g, ' ')}`);
    }
}

// Update selected symptoms display
function updateSelectedSymptoms() {
    const tagsContainer = document.getElementById('selectedTags');
    const selectedContainer = document.getElementById('selectedSymptoms');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const aiCheckBtn = document.getElementById('aiCheckBtn');
    const countEl = document.getElementById('selectedCount');
    
    if (tagsContainer) {
        tagsContainer.innerHTML = selectedSymptoms.map(symptom => `
            <div class="symptom-tag">
                ${symptom.replace(/_/g, ' ')}
                <button class="remove-tag" onclick="removeSymptom('${symptom}')">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `).join('');
    }
    
    if (selectedContainer) {
        selectedContainer.style.display = selectedSymptoms.length > 0 ? 'block' : 'none';
    }
    
    if (analyzeBtn) analyzeBtn.disabled = selectedSymptoms.length === 0;
    if (aiCheckBtn) aiCheckBtn.disabled = selectedSymptoms.length === 0;
    if (countEl) countEl.textContent = selectedSymptoms.length;
}

// Clear all symptoms
function clearAllSymptoms() {
    selectedSymptoms = [];
    updateSelectedSymptoms();
    displaySymptomsList(allSymptoms);
    showNotification('🗑️ All symptoms cleared');
}

// Filter symptoms
function filterSymptoms() {
    const searchTerm = document.getElementById('symptomSearch').value.toLowerCase();
    
    if (!searchTerm) {
        displaySymptomsList(allSymptoms);
        return;
    }
    
    const filtered = allSymptoms.filter(s => 
        s.toLowerCase().includes(searchTerm) || 
        s.replace(/_/g, ' ').toLowerCase().includes(searchTerm)
    );
    
    displaySymptomsList(filtered);
}

// Filter by category
function filterByCategory(category) {
    // Update active filter
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.remove('active');
    });
    event.target.classList.add('active');
    
    if (category === 'all') {
        displaySymptomsList(allSymptoms);
    } else {
        // Filter symptoms by category (simplified)
        const categorySymptoms = allSymptoms.filter(s => 
            s.includes(category) || s.includes(category.replace('_', ''))
        );
        displaySymptomsList(categorySymptoms);
    }
}

// ============================================
// AI PREDICTION FUNCTIONS
// ============================================

async function checkWithAI() {
    if (selectedSymptoms.length === 0) {
        alert('Please select at least one symptom');
        return;
    }
    
    const resultsDiv = document.getElementById('ai-results');
    if (resultsDiv) {
        resultsDiv.innerHTML = `
            <div class="ai-loading">
                <div class="spinner"></div>
                <h3>🤖 AI is analyzing your symptoms...</h3>
                <p>Analyzing ${selectedSymptoms.length} symptoms</p>
            </div>
        `;
        resultsDiv.style.display = 'block';
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/ai/predict`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                symptoms: selectedSymptoms
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentPrediction = data;
            displayAIPrediction(data);
            
            if (data.primary_prediction) {
                fetchDoctorRecommendations(data.primary_prediction.disease);
            }
            
            saveToHistory(data);
        } else {
            showAIError(data.error || 'Prediction failed');
        }
        
    } catch (error) {
        console.error('AI Prediction Error:', error);
        showAIError('Failed to connect to AI service. Please try again.');
    }
}

function displayAIPrediction(data) {
    const container = document.getElementById('ai-results');
    if (!container) return;
    
    const primary = data.primary_prediction;
    let confidenceClass = 'confidence-low';
    
    if (data.confidence_level === 'high') {
        confidenceClass = 'confidence-high';
    } else if (data.confidence_level === 'medium') {
        confidenceClass = 'confidence-medium';
    }
    
    let html = `
        <div class="ai-result-card">
            <div class="ai-header">
                <h3>🤖 AI Diagnosis Results</h3>
                <span class="prediction-id">ID: #${data.prediction_id}</span>
            </div>
            
            <div class="primary-diagnosis">
                <h4>Primary Diagnosis</h4>
                <div class="disease-name">${primary.disease_display}</div>
                <div class="confidence-container">
                    <span class="confidence-label">Confidence:</span>
                    <span class="confidence-value ${confidenceClass}">
                        ${primary.confidence_percent}
                    </span>
                </div>
                <div class="confidence-meter">
                    <div class="confidence-fill ${confidenceClass}" 
                         style="width: ${primary.confidence * 100}%"></div>
                </div>
            </div>
    `;
    
    if (data.all_predictions && data.all_predictions.length > 1) {
        html += `
            <div class="differential-diagnosis">
                <h4>Other Possible Conditions</h4>
                <ul>
        `;
        
        data.all_predictions.slice(1, 4).forEach(p => {
            html += `
                <li>
                    ${p.disease.replace(/_/g, ' ')}
                    <span class="confidence-small">${p.confidence_percent}</span>
                </li>
            `;
        });
        
        html += `</ul></div>`;
    }
    
    html += `
            <div class="symptoms-analyzed">
                <h4>Symptoms Analyzed (${data.symptom_count})</h4>
                <div class="symptom-tags">
                    ${data.symptoms_analyzed.map(s => 
                        `<span class="symptom-tag">${s.replace(/_/g, ' ')}</span>`
                    ).join('')}
                </div>
            </div>
            
            <div class="feedback-section">
                <p>Was this diagnosis helpful?</p>
                <button onclick="submitFeedback(${data.prediction_id}, true)" class="btn-feedback yes">
                    ✅ Yes, correct
                </button>
                <button onclick="submitFeedback(${data.prediction_id}, false)" class="btn-feedback no">
                    ❌ No, incorrect
                </button>
            </div>
            
            <div class="disclaimer">
                ⚕️ This is an AI-generated prediction based on your symptoms. 
                Always consult a healthcare professional for proper diagnosis.
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    container.style.display = 'block';
    
    container.scrollIntoView({ behavior: 'smooth' });
}

async function fetchDoctorRecommendations(disease) {
    try {
        const response = await fetch(`${API_BASE_URL}/ai/recommend-doctors`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ disease })
        });
        
        const data = await response.json();
        
        if (data.success && data.recommendations.length > 0) {
            displayDoctorRecommendations(data);
        }
        
    } catch (error) {
        console.error('Doctor Recommendation Error:', error);
    }
}

function displayDoctorRecommendations(data) {
    const container = document.getElementById('doctor-recommendations');
    if (!container) return;
    
    let html = `
        <div class="doctor-recommendations-card">
            <h3>👨‍⚕️ Recommended Doctors in Haripur</h3>
            <p>Based on your diagnosis, we recommend consulting:</p>
            <div class="doctor-list">
    `;
    
    data.recommendations.forEach((doctor, index) => {
        html += `
            <div class="doctor-item">
                <div class="doctor-rank">#${index + 1}</div>
                <div class="doctor-info">
                    <h4>${doctor.name}</h4>
                    <p class="specialization">${doctor.specialty}</p>
                    <p class="qualification">${doctor.qualification?.substring(0, 80) || ''}...</p>
                    <p class="hospital">🏥 ${doctor.hospital}</p>
                    <p class="timings">🕐 ${doctor.timings}</p>
                    <p class="experience">⭐ ${doctor.experience_years}+ years experience</p>
                </div>
                <button class="btn btn-secondary" onclick="bookDoctor('${doctor.name}', '${doctor.specialty}')">
                    <i class="fas fa-calendar-check"></i> Book
                </button>
            </div>
        `;
    });
    
    html += `
            </div>
            <div class="view-all">
                <a href="doctor-recommend.html" class="btn btn-outline">
                    View All Doctors →
                </a>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
    container.style.display = 'block';
}

function bookDoctor(doctorName, specialty) {
    if (confirm(`Book appointment with ${doctorName}?`)) {
        window.location.href = 'doctor-recommend.html';
    }
}

function submitFeedback(predictionId, wasCorrect) {
    alert('Thank you for your feedback!');
    
    document.querySelectorAll('.feedback-section button').forEach(btn => {
        btn.disabled = true;
        btn.style.opacity = '0.5';
    });
}

function saveToHistory(prediction) {
    let history = JSON.parse(localStorage.getItem('ai_prediction_history') || '[]');
    
    history.unshift({
        id: prediction.prediction_id,
        disease: prediction.primary_prediction.disease_display,
        confidence: prediction.primary_prediction.confidence_percent,
        symptoms: prediction.symptoms_analyzed,
        timestamp: new Date().toISOString()
    });
    
    if (history.length > 10) history.pop();
    
    localStorage.setItem('ai_prediction_history', JSON.stringify(history));
    displayHistory();
}

function displayHistory() {
    const container = document.getElementById('ai-history');
    if (!container) return;
    
    const history = JSON.parse(localStorage.getItem('ai_prediction_history') || '[]');
    
    if (history.length === 0) {
        container.style.display = 'none';
        return;
    }
    
    let html = '<h3>📜 Your Recent Predictions</h3>';
    
    history.forEach(item => {
        const date = new Date(item.timestamp).toLocaleString();
        html += `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-date">${date}</span>
                    <span class="history-disease">${item.disease}</span>
                    <span class="history-confidence">${item.confidence}</span>
                </div>
                <div class="history-symptoms">
                    ${item.symptoms.map(s => 
                        `<span class="history-symptom">${s.replace(/_/g, ' ')}</span>`
                    ).join('')}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    container.style.display = 'block';
}

function showAIError(message) {
    const container = document.getElementById('ai-results');
    if (container) {
        container.innerHTML = `
            <div class="ai-error">
                <h3>❌ AI Service Error</h3>
                <p>${message}</p>
                <button onclick="checkWithAI()" class="btn-retry">Try Again</button>
            </div>
        `;
        container.style.display = 'block';
    }
}

function analyzeSymptoms() {
    checkWithAI();
}

function checkSymptomsAgain() {
    selectedSymptoms = [];
    updateSelectedSymptoms();
    document.getElementById('analysisResults')?.classList.remove('visible');
    document.getElementById('ai-results').style.display = 'none';
    document.getElementById('doctor-recommendations').style.display = 'none';
    displaySymptomsList(allSymptoms);
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #2563eb;
        color: white;
        padding: 12px 24px;
        border-radius: 50px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 2000);
}

function checkAuth() {
    const token = localStorage.getItem('healthtrack_token');
    if (!token && !window.location.pathname.includes('index.html')) {
        window.location.href = 'index.html';
    }
}

// Add styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    .notification {
        transition: all 0.3s ease;
    }
`;
document.head.appendChild(style);