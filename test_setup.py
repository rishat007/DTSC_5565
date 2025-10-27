#!/usr/bin/env python3
"""
Simple test script to verify the class management setup
"""

import requests
import time
import json

def test_api():
    """Test the API endpoints."""
    base_url = "http://localhost:8001"
    
    print("Testing SafeText Guardian API with Class Management")
    print("=" * 50)
    
    # Wait a moment for server to start
    print("Waiting for server to start...")
    time.sleep(3)
    
    try:
        # Test health endpoint
        print("\n1. Testing health endpoint...")
        response = requests.get(f"{base_url}/health", timeout=5)
        if response.status_code == 200:
            print("SUCCESS: Server is running")
            print(f"   Response: {response.json()}")
        else:
            print(f"ERROR: Health check failed - {response.status_code}")
            return False
        
        # Test root endpoint
        print("\n2. Testing root endpoint...")
        response = requests.get(f"{base_url}/", timeout=5)
        if response.status_code == 200:
            print("SUCCESS: Root endpoint working")
            print(f"   Response: {response.json()}")
        else:
            print(f"ERROR: Root endpoint failed - {response.status_code}")
            return False
        
        # Test roles endpoint (should work without auth)
        print("\n3. Testing roles endpoint...")
        response = requests.get(f"{base_url}/roles/", timeout=5)
        if response.status_code == 200:
            print("SUCCESS: Roles endpoint working")
            roles = response.json()
            print(f"   Found {len(roles)} roles: {[role['role_name'] for role in roles]}")
        else:
            print(f"ERROR: Roles endpoint failed - {response.status_code}")
            return False
        
        print("\n" + "=" * 50)
        print("SUCCESS: All basic tests passed!")
        print("\nYour class management API is ready to use!")
        print("\nNext steps:")
        print("1. Login as admin to create classes")
        print("2. Use the API documentation at: http://localhost:8001/docs")
        print("3. Test class creation and management")
        
        return True
        
    except requests.exceptions.ConnectionError:
        print("ERROR: Cannot connect to server. Make sure it's running on port 8001")
        return False
    except Exception as e:
        print(f"ERROR: Test failed - {e}")
        return False

if __name__ == "__main__":
    success = test_api()
    if success:
        print("\nAPI is working correctly!")
    else:
        print("\nThere might be an issue with the setup.")
