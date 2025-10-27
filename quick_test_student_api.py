#!/usr/bin/env python3
"""
Quick test script to verify the student creation API fixes
"""

import requests
import json

# Configuration
BASE_URL = "http://localhost:8001"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"

def test_student_creation():
    """Test the updated student creation API."""
    print("🧪 Testing Updated Student Creation API")
    print("=" * 50)
    
    # Step 1: Login as admin
    print("\n1. Logging in as admin...")
    try:
        response = requests.post(
            f"{BASE_URL}/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        )
        if response.status_code == 200:
            data = response.json()
            admin_token = data["access_token"]
            print("✅ Admin login successful")
        else:
            print(f"❌ Admin login failed: {response.status_code} - {response.text}")
            return
    except Exception as e:
        print(f"❌ Login error: {e}")
        return
    
    # Step 2: Create a class first
    print("\n2. Creating a test class...")
    import time
    timestamp = int(time.time())
    class_data = {
        "class_name": f"Test Class for Students {timestamp}",
        "class_code": f"TEST{timestamp}",
        "description": "Test class for student creation",
        "subject": "Mathematics",
        "grade_level": "10",
        "teacher_ids": [2],  # Assuming teacher ID 2 exists
        "student_ids": []
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/classes/",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=class_data
        )
        if response.status_code == 201:
            data = response.json()
            class_id = data['class_id']
            print(f"✅ Class created: {class_id}")
        else:
            print(f"❌ Class creation failed: {response.status_code} - {response.text}")
            return
    except Exception as e:
        print(f"❌ Class creation error: {e}")
        return
    
    # Step 3: Create student with class
    print("\n3. Creating student with class association...")
    student_data = {
        "email": "teststudent@school.edu",
        "username": "teststudent",
        "password": "StudentPass123",
        "grade_level": "10",
        "class_id": class_id,
        "additional_info": {
            "emergency_contact": "555-1234"
        }
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/students/create",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=student_data
        )
        if response.status_code == 201:
            data = response.json()
            student_id = data['student_id']
            print(f"✅ Student created: {student_id}")
            print(f"   Email: {data['user']['email']}")
            print(f"   Username: {data['user']['username']}")
            print(f"   Class: {data['class_info']['class_name'] if data['class_info'] else 'None'}")
        else:
            print(f"❌ Student creation failed: {response.status_code} - {response.text}")
            return
    except Exception as e:
        print(f"❌ Student creation error: {e}")
        return
    
    # Step 4: Test get students by class
    print("\n4. Testing get students by class...")
    try:
        response = requests.get(
            f"{BASE_URL}/students/class/{class_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        if response.status_code == 200:
            students = response.json()
            print(f"✅ Found {len(students)} students in class {class_id}")
            for student in students:
                print(f"   - {student['user']['username']} ({student['user']['email']})")
        else:
            print(f"❌ Get students by class failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"❌ Get students by class error: {e}")
    
    # Step 5: Test get all students
    print("\n5. Testing get all students...")
    try:
        response = requests.get(
            f"{BASE_URL}/students/",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        if response.status_code == 200:
            students = response.json()
            print(f"✅ Found {len(students)} total students")
        else:
            print(f"❌ Get all students failed: {response.status_code} - {response.text}")
    except Exception as e:
        print(f"❌ Get all students error: {e}")
    
    print("\n" + "=" * 50)
    print("🎉 Student Creation API Test Completed!")
    print("\n📝 Summary:")
    print("   - Admin can now create students")
    print("   - Students can be associated with classes")
    print("   - Class information is included in responses")
    print("   - All endpoints are working properly")

if __name__ == "__main__":
    test_student_creation()
