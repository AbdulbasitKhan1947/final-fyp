// Professional medical responses
const medicalResponses = {
    greetings: [
        "Hello! I'm your Medical AI Assistant. How can I help with your health concerns today?",
        "Welcome! I'm here to provide health information and guidance. What would you like to know?",
        "Hi there! I'm ready to assist with your health questions. Feel free to ask anything."
    ],
    
    symptoms: {
        headache: "Headaches can have various causes: tension, dehydration, or sinus issues. Try resting, drinking water, and reducing screen time. If severe or persistent, consult a doctor.",
        fever: "Fever is often a sign of infection. Rest, stay hydrated, and monitor temperature. If above 102°F (39°C) or lasting more than 3 days, seek medical attention.",
        cough: "Coughs can be due to colds, allergies, or infections. Stay hydrated and consider steam inhalation. If伴有 breathing difficulty or lasts over 2 weeks, see a doctor.",
        "headache fever": "Headache with fever could indicate viral infection. Rest, hydration, and fever reducers may help. If symptoms worsen, consult a healthcare provider.",
        "stomach pain": "Stomach pain can be from indigestion, gas, or food issues. Try light foods and avoid spicy items. If severe or伴有 vomiting, consult a doctor."
    },
    
    doctors: {
        book: "I can help you find doctors in Haripur! Would you like to:\n1. Search by specialty\n2. Book an appointment\n3. View available doctors?",
        specialties: "In Haripur, we have specialists in:\n• General Medicine\n• Pediatrics\n• Orthopedics\n• Gynecology\n• Cardiology\n• Dermatology\nWhich specialty do you need?",
        "general physician": "For general health concerns in Haripur, I recommend:\n• Dr. Ahmed Khan (Haripur General Hospital)\n• Dr. Muhammad Ali (City Medical Center)\nWould you like to book an appointment?"
    },
    
    medications: {
        info: "For medication information, please provide the drug name. Always consult a doctor or pharmacist before taking any medication.",
        "side effects": "Side effects vary by medication. Common ones include nausea, dizziness, or allergic reactions. Report severe reactions to your doctor immediately.",
        "pain relief": "Common pain relievers include Paracetamol for mild pain and Ibuprofen for inflammation. Always follow dosage instructions and consult for chronic pain."
    },
    
    first_aid: {
        fever: "For fever:\n1. Rest in a cool room\n2. Drink plenty of fluids\n3. Use cool compresses\n4. Take fever reducers if needed\nSeek help if fever is very high or prolonged.",
        "minor cut": "For minor cuts:\n1. Clean with soap and water\n2. Apply antiseptic\n3. Cover with sterile bandage\n4. Change dressing daily\nWatch for signs of infection.",
        burn: "For minor burns:\n1. Cool under running water for 10-15 minutes\n2. Cover with sterile gauze\n3. Don't apply ice or creams\n4. Seek help for large or deep burns"
    },
    
    prevention: {
        general: "Stay healthy by:\n1. Eating balanced diet\n2. Regular exercise\n3. Adequate sleep\n4. Stress management\n5. Regular check-ups",
        "cold flu": "Prevent colds by:\n1. Frequent hand washing\n2. Avoiding sick people\n3. Staying hydrated\n4. Getting flu vaccine\n5. Healthy diet with Vitamin C"
    },
    
    emergencies: {
        "chest pain": "⚠️ CHEST PAIN WARNING: This could be serious. Call emergency services (1122) immediately if you experience:\n• Severe chest pain\n• Pain radiating to arm/jaw\n• Shortness of breath\n• Dizziness or sweating",
        "difficulty breathing": "⚠️ BREATHING DIFFICULTY: This requires immediate attention. Call 1122 if experiencing:\n• Severe shortness of breath\n• Blue lips or face\n• Wheezing or choking\n• Unable to speak in full sentences"
    }
};

// Chat history
let chatHistory = [];

document.addEventListener('DOMContentLoaded', function() {
    initializeChatbot();
    checkAuth();
});

function initializeChatbot() {
    console.log('Medical AI Assistant initialized');
    
    // Add welcome message if no history
    if (chatHistory.length === 0) {
        addBotMessage(medicalResponses.greetings[0]);
    }
}

function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message
    addUserMessage(message);
    input.value = '';
    
    // Show typing indicator
    showTyping();
    
    // Process after delay
    setTimeout(() => {
        hideTyping();
        const response = generateMedicalResponse(message);
        addBotMessage(response);
    }, 1500);
}

function generateMedicalResponse(userMessage) {
    const message = userMessage.toLowerCase();
    
    // Emergency keywords
    if (message.includes('chest pain') || message.includes('heart attack') || 
        message.includes('difficulty breathing') || message.includes('can\'t breathe')) {
        return medicalResponses.emergencies["chest pain"];
    }
    
    // Symptom check
    if (message.includes('symptom') || message.includes('feel')) {
        if (message.includes('headache') && message.includes('fever')) {
            return medicalResponses.symptoms["headache fever"];
        } else if (message.includes('headache')) {
            return medicalResponses.symptoms.headache;
        } else if (message.includes('fever')) {
            return medicalResponses.symptoms.fever;
        } else if (message.includes('cough')) {
            return medicalResponses.symptoms.cough;
        } else if (message.includes('stomach')) {
            return medicalResponses.symptoms["stomach pain"];
        } else {
            return "I understand you're describing symptoms. For accurate assessment, please use our Symptom Checker tool or consult a doctor directly.";
        }
    }
    
    // Doctor related
    if (message.includes('doctor') || message.includes('appointment')) {
        if (message.includes('book') || message.includes('appointment')) {
            return medicalResponses.doctors.book;
        } else if (message.includes('general') || message.includes('physician')) {
            return medicalResponses.doctors["general physician"];
        } else {
            return medicalResponses.doctors.specialties;
        }
    }
    
    // Medication related
    if (message.includes('medicine') || message.includes('medication') || message.includes('pill')) {
        if (message.includes('side effect')) {
            return medicalResponses.medications["side effects"];
        } else if (message.includes('pain')) {
            return medicalResponses.medications["pain relief"];
        } else {
            return medicalResponses.medications.info;
        }
    }
    
    // First aid
    if (message.includes('first aid') || message.includes('emergency') || message.includes('what to do')) {
        if (message.includes('fever')) {
            return medicalResponses.first_aid.fever;
        } else if (message.includes('cut') || message.includes('bleed')) {
            return medicalResponses.first_aid["minor cut"];
        } else if (message.includes('burn')) {
            return medicalResponses.first_aid.burn;
        } else {
            return "For first aid guidance, please specify the situation (fever, cut, burn, etc.). For emergencies, call 1122 immediately.";
        }
    }
    
    // Prevention
    if (message.includes('prevent') || message.includes('avoid') || message.includes('stay healthy')) {
        if (message.includes('cold') || message.includes('flu')) {
            return medicalResponses.prevention["cold flu"];
        } else {
            return medicalResponses.prevention.general;
        }
    }
    
    // Default responses
    const defaultResponses = [
        "I understand you're asking about health. For specific concerns, I recommend:\n1. Using our Symptom Checker\n2. Booking appointment with a doctor\n3. Consulting healthcare professional\n\nHow else can I assist?",
        "That's an important health question. For personalized advice, please:\n• Use our Symptom Checker tool\n• Consult with a doctor in person\n• For emergencies, call 1122\n\nWhat specific health topic can I help with?",
        "I want to ensure you get accurate information. For medical advice, it's best to:\n1. Use our AI Symptom Checker\n2. Book appointment with specialist\n3. Consult your doctor\n\nI can help guide you to these options!"
    ];
    
    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
}

// Quick question functions
function askQuickQuestion(question) {
    document.getElementById('chatInput').value = question;
    sendMessage();
}

function askAboutSymptoms() {
    askQuickQuestion("I need help with symptoms");
}

function askAboutDoctors() {
    askQuickQuestion("I want to find a doctor");
}

function askAboutMedications() {
    askQuickQuestion("I have questions about medication");
}

function askAboutFirstAid() {
    askQuickQuestion("First aid for common issues");
}

function askAboutPrevention() {
    askQuickQuestion("How to prevent illnesses");
}

// UI Functions
function addUserMessage(text) {
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message user';
    messageDiv.innerHTML = `
        <div class="message-content">${text}</div>
        <div class="message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    `;
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
}

function addBotMessage(text) {
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot';
    
    // Format text with line breaks
    const formattedText = text.replace(/\n/g, '<br>');
    
    messageDiv.innerHTML = `
        <div class="message-content">${formattedText}</div>
        <div class="message-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    `;
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();
    
    // Save to history
    chatHistory.push({
        text: text,
        sender: 'bot',
        timestamp: new Date().toISOString()
    });
}

function showTyping() {
    document.getElementById('typingIndicator').classList.remove('hidden');
    scrollToBottom();
}

function hideTyping() {
    document.getElementById('typingIndicator').classList.add('hidden');
}

function scrollToBottom() {
    const container = document.getElementById('chatMessages');
    if (container) {
        container.scrollTop = container.scrollHeight;
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
}

function clearChat() {
    if (confirm('Clear chat history?')) {
        chatHistory = [];
        const messagesContainer = document.getElementById('chatMessages');
        const welcomeMessage = messagesContainer.querySelector('.welcome-message');
        const quickQuestions = messagesContainer.querySelector('.quick-questions');
        
        messagesContainer.innerHTML = '';
        if (welcomeMessage) messagesContainer.appendChild(welcomeMessage);
        if (quickQuestions) messagesContainer.appendChild(quickQuestions);
        
        addBotMessage(medicalResponses.greetings[0]);
    }
}

function checkAuth() {
    const token = localStorage.getItem('healthtrack_token');
    if (!token) {
        window.location.href = 'index.html';
    }
}