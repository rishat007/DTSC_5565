#!/usr/bin/env python3
"""
Development server runner for SafeText Guardian API
Starts both the main backend (port 8000) and ML server (port 8001)
"""

import uvicorn
import threading
import time
import sys
from config import settings

def run_main_server():
    """Run the main backend server on port 8000"""
    print("=" * 60)
    print("Starting Main Backend Server (Port 8000)")
    print("=" * 60)
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.debug,
        log_level="info" if not settings.debug else "debug"
    )

def run_ml_server():
    """Run the ML model server on port 8001"""
    # Add a small delay to ensure main server starts first
    time.sleep(2)
    print("=" * 60)
    print("Starting ML Model Server (Port 8001)")
    print("=" * 60)
    print("Loading model: unitary/toxic-bert")
    print("This may take a minute on first run...")
    print("=" * 60)
    
    # Add safetext directory to Python path and import the app directly
    import os
    base_dir = os.path.dirname(os.path.abspath(__file__))
    safetext_dir = os.path.join(base_dir, "safetext")
    
    # Add safetext directory to sys.path so we can import server
    if safetext_dir not in sys.path:
        sys.path.insert(0, safetext_dir)
    
    # Change to safetext directory (for any relative paths in server.py)
    original_dir = os.getcwd()
    try:
        os.chdir(safetext_dir)
        # Import the app directly instead of using string
        import server
        uvicorn.run(
            server.app,  # Pass the app object directly
            host="127.0.0.1",
            port=8001,
            workers=1,
            log_level="info"
        )
    finally:
        os.chdir(original_dir)

if __name__ == "__main__":
    print("\n" + "=" * 60)
    print("SafeText Guardian - Starting All Servers")
    print("=" * 60)
    print("Main Backend: http://localhost:8000")
    print("ML Server:    http://localhost:8001")
    print("API Docs:     http://localhost:8000/docs")
    print("=" * 60)
    print("Press Ctrl+C to stop all servers\n")
    
    # Start ML server in a separate thread
    ml_thread = threading.Thread(target=run_ml_server, daemon=True)
    ml_thread.start()
    
    # Run main server in main thread (this will block)
    try:
        run_main_server()
    except KeyboardInterrupt:
        print("\n" + "=" * 60)
        print("Shutting down servers...")
        print("=" * 60)
        sys.exit(0)
