#!/usr/bin/env python3
"""
SafeText Guardian API - Startup Script
Simple script to start the API server with proper configuration
"""

import sys
import os
from pathlib import Path

def check_requirements():
    """Check if all required files exist."""
    required_files = [
        "main.py",
        "config.py", 
        "database.py",
        "requirements.txt"
    ]
    
    missing_files = []
    for file in required_files:
        if not Path(file).exists():
            missing_files.append(file)
    
    if missing_files:
        print("ERROR: Missing required files:")
        for file in missing_files:
            print(f"  - {file}")
        return False
    
    return True

def check_database_config():
    """Check database configuration."""
    try:
        from config import settings
        print(f"Database URL: {settings.database_url}")
        print(f"App Name: {settings.app_name}")
        print(f"Debug Mode: {settings.debug}")
        return True
    except Exception as e:
        print(f"ERROR: Configuration issue: {e}")
        return False

def main():
    """Main startup function."""
    print("SafeText Guardian API - Startup")
    print("=" * 40)
    
    # Check requirements
    if not check_requirements():
        sys.exit(1)
    
    # Check configuration
    if not check_database_config():
        sys.exit(1)
    
    print("\nStarting server...")
    print("Server will be available at: http://localhost:8000")
    print("API Documentation: http://localhost:8000/docs")
    print("Press Ctrl+C to stop the server")
    print("-" * 40)
    print("NOTE: You also need to run the ML model server separately:")
    print("  cd safetext && python server.py")
    print("-" * 40)
    
    # Start the server
    try:
        import uvicorn
        from config import settings
        
        uvicorn.run(
            "main:app",
            host="0.0.0.0",
            port=8000,
            reload=settings.debug,
            log_level="info" if not settings.debug else "debug"
        )
    except KeyboardInterrupt:
        print("\nServer stopped by user")
    except Exception as e:
        print(f"ERROR: Failed to start server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
