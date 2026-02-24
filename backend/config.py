# backend/config.py
import os
from datetime import timedelta

class Config:
    # MySQL Configuration
    MYSQL_HOST = 'localhost'
    MYSQL_USER = 'root'
    MYSQL_PASSWORD = ''  # CHANGE THIS to your MySQL password
    MYSQL_DB = 'healthtrackai'
    
    # JWT Configuration
    JWT_SECRET_KEY = 'healthtrack-ai-secret-key-2026'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)
    
    # File Upload
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024