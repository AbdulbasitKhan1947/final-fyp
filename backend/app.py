# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
import joblib
import numpy as np
import pandas as pd
from datetime import datetime
import traceback
import os
import bcrypt
import uuid
import json
from config import Config
from database import db

app = Flask(__name__)
app.config.from_object(Config)
CORS(app)
jwt = JWTManager(app)

# Get the current directory
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Load the trained model and artifacts
MODEL_PATH = os.path.join(BASE_DIR, 'best_disease_model.pkl')
ENCODER_PATH = os.path.join(BASE_DIR, 'label_encoder.pkl')
FEATURES_PATH = os.path.join(BASE_DIR, 'feature_names.pkl')

# Global variables
model = None
label_encoder = None
feature_names = None
disease_specialty_map = {}

def load_artifacts():
    """Load model and artifacts at startup"""
    global model, label_encoder, feature_names, disease_specialty_map
    
    try:
        if os.path.exists(MODEL_PATH):
            model = joblib.load(MODEL_PATH)
            print(f"✅ Model loaded: {type(model).__name__}")
        
        if os.path.exists(ENCODER_PATH):
            label_encoder = joblib.load(ENCODER_PATH)
            print(f"✅ Label encoder loaded: {len(label_encoder.classes_)} diseases")
        
        if os.path.exists(FEATURES_PATH):
            feature_names = joblib.load(FEATURES_PATH)
            print(f"✅ Feature names loaded: {len(feature_names)} symptoms")
        
        # Load disease-specialty mapping from database
        load_disease_specialty_mapping()
        
    except Exception as e:
        print(f"❌ Error loading artifacts: {e}")

def load_disease_specialty_mapping():
    """Load disease to specialty mapping from database"""
    global disease_specialty_map
    
    try:
        # This will be populated from the diseases table
        # For now, use a basic mapping based on common knowledge
        disease_specialty_map = {
            'fungal infection': 'Dermatologist',
            'allergy': 'Dermatologist',
            'drug reaction': 'Dermatologist',
            'chicken pox': 'General Physician',
            'acne': 'Dermatologist',
            'psoriasis': 'Dermatologist',
            'impetigo': 'Dermatologist',
            'gerd': 'Gastroenterologist',
            'chronic cholestasis': 'Gastroenterologist',
            'peptic ulcer diseae': 'Gastroenterologist',
            'gastroenteritis': 'Gastroenterologist',
            'jaundice': 'Gastroenterologist',
            'hepatitis a': 'Gastroenterologist',
            'hepatitis b': 'Gastroenterologist',
            'hepatitis c': 'Gastroenterologist',
            'hepatitis d': 'Gastroenterologist',
            'hepatitis e': 'Gastroenterologist',
            'alcoholic hepatitis': 'Gastroenterologist',
            'dimorphic hemmorhoids piles': 'General Surgeon',
            'migraine': 'Neurologist',
            'cervical spondylosis': 'Orthopedic Surgeon',
            'paralysis brain hemorrhage': 'Neuro Surgeon',
            'vertigo paroymsal positional vertigo': 'Neurologist',
            'hypertension': 'Cardiologist',
            'heart attack': 'Cardiologist',
            'bronchial asthma': 'Pulmonologist',
            'pneumonia': 'Pulmonologist',
            'tuberculosis': 'Pulmonologist',
            'common cold': 'General Physician',
            'osteoarthristis': 'Orthopedic Surgeon',
            'arthritis': 'Rheumatologist',
            'diabetes': 'General Physician',
            'hypothyroidism': 'General Physician',
            'hyperthyroidism': 'General Physician',
            'hypoglycemia': 'General Physician',
            'malaria': 'General Physician',
            'dengue': 'General Physician',
            'typhoid': 'General Physician',
            'aids': 'General Physician',
            'urinary tract infection': 'General Physician',
            'varicose veins': 'General Surgeon'
        }
        print(f"✅ Loaded {len(disease_specialty_map)} disease-specialty mappings")
    except Exception as e:
        print(f"⚠️ Error loading disease mappings: {e}")

# Load artifacts when server starts
load_artifacts()

# ============================================
# AUTHENTICATION APIs
# ============================================

@app.route('/api/auth/register', methods=['POST'])
def register():
    """User registration"""
    try:
        data = request.get_json()
        
        required = ['full_name', 'email', 'password', 'phone']
        for field in required:
            if field not in data:
                return jsonify({'success': False, 'error': f'{field} is required'}), 400
        
        existing = db.fetch_one(
            "SELECT id FROM users WHERE email = %s",
            (data['email'],)
        )
        if existing:
            return jsonify({'success': False, 'error': 'Email already registered'}), 400
        
        password_hash = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt())
        username = data['email'].split('@')[0] + str(uuid.uuid4())[:4]
        
        user_id = db.execute_query("""
            INSERT INTO users (username, email, password_hash, full_name, phone, age, gender, city)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            username,
            data['email'],
            password_hash,
            data.get('full_name'),
            data.get('phone'),
            data.get('age'),
            data.get('gender'),
            data.get('city', 'Haripur')
        ))
        
        if user_id:
            access_token = create_access_token(identity=str(user_id))
            return jsonify({
                'success': True,
                'message': 'Registration successful',
                'token': access_token,
                'user': {
                    'id': user_id,
                    'name': data.get('full_name'),
                    'email': data['email'],
                    'phone': data.get('phone')
                }
            }), 201
        else:
            return jsonify({'success': False, 'error': 'Registration failed'}), 500
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'success': False, 'error': 'Email and password required'}), 400
        
        user = db.fetch_one(
            "SELECT id, full_name, email, phone, password_hash FROM users WHERE email = %s",
            (data['email'],)
        )
        
        if not user:
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
        
        if bcrypt.checkpw(data['password'].encode('utf-8'), user['password_hash'].encode('utf-8')):
            db.execute_query(
                "UPDATE users SET last_login = NOW() WHERE id = %s",
                (user['id'],)
            )
            
            access_token = create_access_token(identity=str(user['id']))
            
            return jsonify({
                'success': True,
                'message': 'Login successful',
                'token': access_token,
                'user': {
                    'id': user['id'],
                    'name': user['full_name'],
                    'email': user['email'],
                    'phone': user['phone']
                }
            })
        else:
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/auth/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Get user profile"""
    try:
        user_id = get_jwt_identity()
        
        user = db.fetch_one("""
            SELECT id, username, email, full_name, phone, age, gender, city, 
                   created_at, last_login
            FROM users WHERE id = %s
        """, (user_id,))
        
        if user:
            return jsonify({'success': True, 'user': user})
        else:
            return jsonify({'success': False, 'error': 'User not found'}), 404
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ============================================
# DOCTOR APIs
# ============================================

@app.route('/api/doctors', methods=['GET'])
def get_doctors():
    """Get all doctors with filters"""
    try:
        specialty = request.args.get('specialty', '')
        city = request.args.get('city', 'Haripur')
        
        query = "SELECT * FROM doctors WHERE city = %s"
        params = [city]
        
        if specialty:
            query += " AND (specialty LIKE %s OR sub_specialty LIKE %s)"
            params.append(f'%{specialty}%')
            params.append(f'%{specialty}%')
        
        query += " ORDER BY rating DESC, experience_years DESC"
        
        doctors = db.fetch_all(query, params)
        
        # Parse JSON fields
        for doctor in doctors:
            if doctor.get('languages'):
                try:
                    doctor['languages'] = json.loads(doctor['languages'])
                except:
                    doctor['languages'] = ['Urdu', 'English']
            if doctor.get('availability'):
                try:
                    doctor['availability'] = json.loads(doctor['availability'])
                except:
                    doctor['availability'] = ['morning', 'evening']
        
        return jsonify({
            'success': True,
            'total': len(doctors),
            'doctors': doctors
        })
        
    except Exception as e:
        print(f"Error in get_doctors: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/doctors/<int:doctor_id>', methods=['GET'])
def get_doctor(doctor_id):
    """Get single doctor details"""
    try:
        doctor = db.fetch_one("SELECT * FROM doctors WHERE id = %s", (doctor_id,))
        
        if doctor:
            # Parse JSON fields
            if doctor.get('languages'):
                try:
                    doctor['languages'] = json.loads(doctor['languages'])
                except:
                    doctor['languages'] = ['Urdu', 'English']
            if doctor.get('availability'):
                try:
                    doctor['availability'] = json.loads(doctor['availability'])
                except:
                    doctor['availability'] = ['morning', 'evening']
            
            # Get availability slots
            slots = db.fetch_all("""
                SELECT * FROM doctor_availability 
                WHERE doctor_id = %s AND is_available = TRUE
                ORDER BY FIELD(day_of_week, 'monday','tuesday','wednesday','thursday','friday','saturday','sunday'),
                         start_time
            """, (doctor_id,))
            
            doctor['availability_slots'] = slots
            
            return jsonify({'success': True, 'doctor': doctor})
        else:
            return jsonify({'success': False, 'error': 'Doctor not found'}), 404
            
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/doctors/recommend-by-disease', methods=['POST'])
def recommend_doctors_by_disease():
    """Recommend doctors based on disease name"""
    try:
        data = request.get_json()
        disease = data.get('disease', '').lower().strip()
        
        if not disease:
            return jsonify({'success': False, 'error': 'Disease name required'}), 400
        
        # Clean disease name for matching
        disease_clean = disease.replace('_', ' ').replace('-', ' ')
        
        # Find matching specialty from map
        specialty = None
        for d, spec in disease_specialty_map.items():
            if d in disease_clean or disease_clean in d:
                specialty = spec
                break
        
        if not specialty:
            # Default to General Physician
            specialty = 'General Physician'
        
        # Find doctors with that specialty
        query = """
            SELECT * FROM doctors 
            WHERE specialty LIKE %s OR sub_specialty LIKE %s
            ORDER BY rating DESC, experience_years DESC
            LIMIT 5
        """
        doctors = db.fetch_all(query, (f'%{specialty}%', f'%{specialty}%'))
        
        # If no doctors found, get general physicians
        if not doctors:
            doctors = db.fetch_all("""
                SELECT * FROM doctors 
                WHERE specialty LIKE '%General%' OR specialty LIKE '%Physician%'
                LIMIT 5
            """)
        
        # Parse JSON fields
        for doctor in doctors:
            if doctor.get('languages'):
                try:
                    doctor['languages'] = json.loads(doctor['languages'])
                except:
                    doctor['languages'] = ['Urdu', 'English']
        
        return jsonify({
            'success': True,
            'disease': disease,
            'recommended_specialty': specialty,
            'doctors': doctors
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/doctors/search', methods=['GET'])
def search_doctors():
    """Search doctors by name, specialty, or hospital"""
    try:
        query = request.args.get('q', '')
        
        if not query or len(query) < 2:
            return jsonify({'success': True, 'doctors': []})
        
        sql = """
            SELECT * FROM doctors 
            WHERE name LIKE %s 
               OR specialty LIKE %s 
               OR hospital LIKE %s
               OR qualification LIKE %s
            ORDER BY rating DESC
            LIMIT 10
        """
        search_term = f'%{query}%'
        doctors = db.fetch_all(sql, (search_term, search_term, search_term, search_term))
        
        return jsonify({
            'success': True,
            'total': len(doctors),
            'doctors': doctors
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ============================================
# APPOINTMENT APIs
# ============================================

@app.route('/api/appointments', methods=['POST'])
@jwt_required()
def create_appointment():
    """Create new appointment"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        booking_id = f"APT-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
        
        appointment_id = db.execute_query("""
            INSERT INTO appointments (
                booking_id, user_id, doctor_id, patient_name, patient_age,
                patient_gender, patient_phone, appointment_date, appointment_time,
                symptoms, notes, status
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            booking_id,
            user_id,
            data['doctor_id'],
            data.get('patient_name'),
            data.get('patient_age'),
            data.get('patient_gender'),
            data.get('patient_phone'),
            data['appointment_date'],
            data['appointment_time'],
            json.dumps(data.get('symptoms', [])),
            data.get('notes'),
            'upcoming'
        ))
        
        if appointment_id:
            return jsonify({
                'success': True,
                'message': 'Appointment booked successfully',
                'booking_id': booking_id,
                'appointment_id': appointment_id
            }), 201
        else:
            return jsonify({'success': False, 'error': 'Booking failed'}), 500
            
    except Exception as e:
        print(f"Appointment error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/appointments', methods=['GET'])
@jwt_required()
def get_user_appointments():
    """Get user's appointments"""
    try:
        user_id = get_jwt_identity()
        status = request.args.get('status', '')
        
        query = """
            SELECT a.*, d.name as doctor_name, d.specialty, d.hospital
            FROM appointments a
            JOIN doctors d ON a.doctor_id = d.id
            WHERE a.user_id = %s
        """
        params = [user_id]
        
        if status:
            query += " AND a.status = %s"
            params.append(status)
        
        query += " ORDER BY a.appointment_date DESC, a.appointment_time DESC"
        
        appointments = db.fetch_all(query, params)
        
        return jsonify({
            'success': True,
            'total': len(appointments),
            'appointments': appointments
        })
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/appointments/<int:appointment_id>', methods=['PUT'])
@jwt_required()
def update_appointment(appointment_id):
    """Update appointment status (cancel/reschedule)"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        appointment = db.fetch_one(
            "SELECT id FROM appointments WHERE id = %s AND user_id = %s",
            (appointment_id, user_id)
        )
        
        if not appointment:
            return jsonify({'success': False, 'error': 'Appointment not found'}), 404
        
        if 'status' in data:
            db.execute_query(
                "UPDATE appointments SET status = %s WHERE id = %s",
                (data['status'], appointment_id)
            )
        
        return jsonify({'success': True, 'message': 'Appointment updated'})
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ============================================
# SYMPTOM CHECKER & AI APIs
# ============================================

@app.route('/api/ai/status', methods=['GET'])
def status():
    """Check AI service status"""
    if model is None:
        return jsonify({
            'success': False,
            'status': 'error',
            'message': 'Model not loaded'
        }), 500
    
    return jsonify({
        'success': True,
        'status': 'ready',
        'model': {
            'type': type(model).__name__,
            'symptoms_count': len(feature_names) if feature_names else 0,
            'diseases_count': len(label_encoder.classes_) if label_encoder else 0
        },
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/ai/symptoms', methods=['GET'])
def get_symptoms():
    """Get all symptoms from database"""
    try:
        symptoms = db.fetch_all("""
            SELECT symptom_code, symptom_name, category 
            FROM symptoms 
            ORDER BY category, symptom_name
        """)
        
        model_symptoms = feature_names.tolist() if hasattr(feature_names, 'tolist') else feature_names
        
        return jsonify({
            'success': True,
            'total_symptoms': len(symptoms) if symptoms else len(model_symptoms),
            'symptoms': symptoms,
            'model_features': model_symptoms
        })
        
    except Exception as e:
        return jsonify({
            'success': True,
            'total_symptoms': len(feature_names),
            'symptoms': feature_names.tolist() if hasattr(feature_names, 'tolist') else feature_names
        })

@app.route('/api/ai/predict', methods=['POST'])
def predict():
    """Predict disease from symptoms"""
    try:
        data = request.get_json()
        symptoms = data.get('symptoms', [])
        
        if not symptoms:
            return jsonify({'success': False, 'error': 'No symptoms provided'}), 400
        
        if model is None or label_encoder is None or feature_names is None:
            return jsonify({'success': False, 'error': 'Model not loaded'}), 500
        
        # Convert symptoms to input vector
        input_data = np.zeros(len(feature_names))
        symptoms_analyzed = []
        
        for symptom in symptoms:
            symptom_clean = symptom.lower().strip().replace(' ', '_')
            
            for i, feature in enumerate(feature_names):
                if symptom_clean in feature or feature in symptom_clean:
                    input_data[i] = 1
                    symptoms_analyzed.append(feature)
                    break
        
        if np.sum(input_data) == 0:
            return jsonify({'success': False, 'error': 'No matching symptoms found'}), 400
        
        # Make prediction
        pred_encoded = model.predict([input_data])[0]
        pred_proba = model.predict_proba([input_data])[0]
        
        disease_name = label_encoder.inverse_transform([pred_encoded])[0]
        
        # Get top 5 predictions
        top_5_indices = np.argsort(pred_proba)[-5:][::-1]
        all_predictions = []
        
        for idx in top_5_indices:
            if pred_proba[idx] > 0.01:
                all_predictions.append({
                    'disease': label_encoder.inverse_transform([idx])[0],
                    'disease_display': label_encoder.inverse_transform([idx])[0].replace('_', ' ').title(),
                    'confidence': float(pred_proba[idx]),
                    'confidence_percent': f"{pred_proba[idx]*100:.1f}%"
                })
        
        confidence_level = 'low'
        if pred_proba[pred_encoded] > 0.7:
            confidence_level = 'high'
        elif pred_proba[pred_encoded] > 0.4:
            confidence_level = 'medium'
        
        prediction_id = abs(hash(f"{datetime.now()}{disease_name}{symptoms}")) % 1000000
        
        response = {
            'success': True,
            'prediction_id': prediction_id,
            'primary_prediction': {
                'disease': disease_name,
                'disease_display': disease_name.replace('_', ' ').title(),
                'confidence': float(pred_proba[pred_encoded]),
                'confidence_percent': f"{pred_proba[pred_encoded]*100:.1f}%"
            },
            'all_predictions': all_predictions,
            'confidence_level': confidence_level,
            'symptom_count': len(symptoms_analyzed),
            'symptoms_analyzed': list(set(symptoms_analyzed)),
            'timestamp': datetime.now().isoformat()
        }
        
        return jsonify(response)
        
    except Exception as e:
        traceback.print_exc()
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/ai/recommend-doctors', methods=['POST'])
def recommend_doctors():
    """Recommend doctors based on disease from AI prediction"""
    try:
        data = request.get_json()
        disease = data.get('disease', '').lower()
        
        # Clean disease name
        disease_clean = disease.replace('_', ' ').replace('-', ' ')
        
        # Get specialty from map
        specialty = disease_specialty_map.get(disease_clean, 'General Physician')
        
        # Find doctors with that specialty
        doctors = db.fetch_all("""
            SELECT * FROM doctors 
            WHERE specialty LIKE %s OR sub_specialty LIKE %s
            ORDER BY rating DESC, experience_years DESC
            LIMIT 5
        """, (f'%{specialty}%', f'%{specialty}%'))
        
        # If no doctors found, get general physicians
        if not doctors:
            doctors = db.fetch_all("""
                SELECT * FROM doctors 
                WHERE specialty LIKE '%General%' OR specialty LIKE '%Physician%'
                LIMIT 5
            """)
        
        for doctor in doctors:
            if doctor.get('languages'):
                try:
                    doctor['languages'] = json.loads(doctor['languages'])
                except:
                    doctor['languages'] = ['Urdu', 'English']
        
        return jsonify({
            'success': True,
            'disease': disease,
            'recommended_specialty': specialty,
            'total_available': len(doctors),
            'recommendations': doctors
        })
        
    except Exception as e:
        print(f"Doctor recommendation error: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/', methods=['GET'])
def home():
    return jsonify({
        'status': 'online',
        'service': 'HealthTrack AI API',
        'version': '2.0',
        'database': 'Connected',
        'doctors_available': get_doctor_count(),
        'endpoints': {
            'auth': ['/api/auth/register', '/api/auth/login', '/api/auth/profile'],
            'doctors': ['/api/doctors', '/api/doctors/<id>', '/api/doctors/search', '/api/doctors/recommend-by-disease'],
            'appointments': ['/api/appointments'],
            'ai': ['/api/ai/status', '/api/ai/symptoms', '/api/ai/predict', '/api/ai/recommend-doctors']
        }
    })

def get_doctor_count():
    """Get total doctor count"""
    try:
        result = db.fetch_one("SELECT COUNT(*) as count FROM doctors")
        return result['count'] if result else 0
    except:
        return 0

if __name__ == '__main__':
    print("\n" + "="*60)
    print("🚀 Starting HealthTrack AI API Server")
    print("="*60)
    print(f"📂 Model: {type(model).__name__ if model else 'Not loaded'}")
    print(f"📊 Database: {Config.MYSQL_DB} on {Config.MYSQL_HOST}")
    print(f"👨‍⚕️ Doctors in database: {get_doctor_count()}")
    print(f"📡 Server: http://localhost:5000")
    print("="*60 + "\n")
    app.run(host='0.0.0.0', port=5000, debug=True)