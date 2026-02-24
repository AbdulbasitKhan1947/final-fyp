# test.py
try:
    from flask import Flask
    print("✅ Flask is installed!")
    print(f"   Version: {Flask.__version__}")
except ImportError as e:
    print("❌ Flask is NOT installed!")
    print(f"   Error: {e}")