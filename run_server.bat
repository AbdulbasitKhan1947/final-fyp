@echo off
cd backend
echo Activating virtual environment...
call ..\.venv\Scripts\activate

echo Installing requirements...
pip install flask flask-cors joblib pandas numpy scikit-learn flask-jwt-extended bcrypt mysql-connector-python python-dotenv

echo.
echo Starting Flask API Server...
python app.py
pause