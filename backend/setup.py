# setup.py
import subprocess
import sys

packages = [
    'flask',
    'flask-cors', 
    'joblib',
    'pandas',
    'numpy',
    'scikit-learn'
]

print("="*60)
print("Installing required packages...")
print("="*60)

for package in packages:
    print(f"\n📦 Installing {package}...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

print("\n" + "="*60)
print("✅ All packages installed successfully!")
print("="*60)
print("\nNow run: python app.py")