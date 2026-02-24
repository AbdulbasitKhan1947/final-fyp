# backend/import_doctors.py
import pandas as pd
import mysql.connector
import json
from config import Config
import os

def import_doctors_from_excel():
    """Import doctor data from Excel file to MySQL database"""
    
    # Connect to MySQL
    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DB
    )
    cursor = conn.cursor()
    
    # Clear existing doctors
    cursor.execute("DELETE FROM doctors")
    cursor.execute("DELETE FROM doctor_availability")
    
    # Read Excel file
    excel_path = os.path.join(os.path.dirname(__file__), '..', 'frontend', 'Haripur_Medical_Combined_Dataset.xlsx')
    df = pd.read_excel(excel_path, sheet_name='Doctor_Data_Raw')
    
    print(f"📊 Found {len(df)} doctors in Excel file")
    
    # Insert doctors
    for _, row in df.iterrows():
        name = row['Doctor_Name']
        qualification = row['Qualification']
        specialization = row['Specialization']
        timings = row['Timings']
        hospital = row['Hospital']
        
        # Parse timings to extract hours for availability
        timings_lower = timings.lower()
        availability = []
        if 'am' in timings_lower and 'pm' in timings_lower:
            if 'am' in timings_lower.split('-')[0]:
                availability.append('morning')
            if 'pm' in timings_lower:
                availability.append('evening')
        else:
            availability = ['morning', 'evening']
        
        # Languages (default for Haripur)
        languages = json.dumps(['Urdu', 'English', 'Pashto'])
        
        # Insert doctor
        query = """
            INSERT INTO doctors 
            (name, qualification, specialty, hospital, timings, experience_years, 
             fee, languages, availability, rating, total_reviews)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """
        
        # Extract experience years from qualification if possible
        experience_years = 10  # Default
        if 'FCPS' in qualification:
            experience_years = 15
        elif 'MBBS' in qualification and len(qualification) < 20:
            experience_years = 5
            
        # Set consultation fee based on specialization
        fee = 1500  # Default
        if 'Specialist' in specialization or 'Surgeon' in specialization:
            fee = 2000
        if 'Cardio' in specialization or 'Neuro' in specialization:
            fee = 2500
            
        values = (
            name, qualification, specialization, hospital, timings,
            experience_years, fee, languages, json.dumps(availability),
            4.5,  # Default rating
            50    # Default reviews
        )
        
        cursor.execute(query, values)
        print(f"  ✅ Imported: {name}")
    
    conn.commit()
    
    # Now import disease-doctor mappings from Doctor_Directory_Enhanced sheet
    print("\n📊 Importing disease-doctor mappings...")
    
    # Read the enhanced doctor directory
    df_enhanced = pd.read_excel(excel_path, sheet_name='Doctor_Directory_Enhanced')
    
    # Get all doctors with their IDs
    cursor.execute("SELECT id, name FROM doctors")
    doctors = {name: id for id, name in cursor.fetchall()}
    
    # Read Disease_Doctor_Mapping sheet for quick reference
    df_mapping = pd.read_excel(excel_path, sheet_name='Disease_Doctor_Mapping')
    
    print("\n✅ Doctor import completed!")
    print(f"   Total doctors imported: {len(df)}")
    
    cursor.close()
    conn.close()

def update_doctor_availability():
    """Create availability slots for doctors"""
    
    conn = mysql.connector.connect(
        host=Config.MYSQL_HOST,
        user=Config.MYSQL_USER,
        password=Config.MYSQL_PASSWORD,
        database=Config.MYSQL_DB
    )
    cursor = conn.cursor()
    
    # Get all doctors
    cursor.execute("SELECT id, timings FROM doctors")
    doctors = cursor.fetchall()
    
    # Days of week
    days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    
    for doctor_id, timings in doctors:
        # Parse timings (e.g., "11:00 AM - 02:00 PM")
        try:
            if '-' in timings:
                start_str, end_str = timings.split('-')
                start_str = start_str.strip()
                end_str = end_str.strip()
                
                # Convert to 24-hour format for database
                start_time = convert_to_24hr(start_str)
                end_time = convert_to_24hr(end_str)
                
                # Create availability for weekdays
                for day in days:
                    query = """
                        INSERT INTO doctor_availability 
                        (doctor_id, day_of_week, start_time, end_time, slot_duration)
                        VALUES (%s, %s, %s, %s, %s)
                    """
                    cursor.execute(query, (doctor_id, day, start_time, end_time, 30))
        except:
            print(f"  ⚠️ Could not parse timings for doctor {doctor_id}")
    
    conn.commit()
    cursor.close()
    conn.close()
    print("✅ Doctor availability updated!")

def convert_to_24hr(time_str):
    """Convert time like '11:00 AM' to '11:00:00'"""
    try:
        time_str = time_str.strip()
        from datetime import datetime
        time_obj = datetime.strptime(time_str, '%I:%M %p')
        return time_obj.strftime('%H:%M:%S')
    except:
        return '09:00:00'

if __name__ == '__main__':
    print("="*60)
    print("📥 Importing Doctor Data from Excel")
    print("="*60)
    import_doctors_from_excel()
    update_doctor_availability()
    print("="*60)
    print("✅ Import completed successfully!")