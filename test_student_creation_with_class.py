#!/usr/bin/env python3
"""
Test script for Updated Student Creation API with class_id
Demonstrates how to create students with class associations
"""

import requests
import json
from typing import Dict, Any

# Configuration
BASE_URL = "http://localhost:8001"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"

class StudentCreationAPITester:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.admin_token = None
        self.teacher_token = None
    
    def login_admin(self, email: str, password: str) -> bool:
        """Login as admin and get token."""
        try:
            response = requests.post(
                f"{self.base_url}/auth/login",
                json={"email": email, "password": password}
            )
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data["access_token"]
                print(f"✅ Admin login successful")
                return True
            else:
                print(f"❌ Admin login failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Admin login error: {e}")
            return False
    
    def create_class(self) -> int:
        """Create a sample class for testing."""
        import time
        timestamp = int(time.time())
        class_data = {
            "class_name": f"Test Mathematics Class {timestamp}",
            "class_code": f"TEST{timestamp}",
            "description": "Test class for student creation",
            "subject": "Mathematics",
            "grade_level": "10",
            "teacher_ids": [2],  # Assuming teacher ID 2 exists
            "student_ids": []
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/classes/",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=class_data
            )
            if response.status_code == 201:
                data = response.json()
                print(f"✅ Class created: {data['class_id']}")
                return data['class_id']
            else:
                print(f"❌ Class creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Class creation error: {e}")
            return None
    
    def create_student_with_class(self, class_id: int) -> int:
        """Create a student with class association."""
        student_data = {
            "email": "newstudent@school.edu",
            "username": "newstudent",
            "password": "StudentPass123",
            "grade_level": "10",
            "class_id": class_id,  # Associate with class
            "additional_info": {
                "emergency_contact": "555-1234",
                "medical_notes": "None"
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/students/create",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=student_data
            )
            if response.status_code == 201:
                data = response.json()
                print(f"✅ Student created: {data['student_id']}")
                print(f"   Email: {data['user']['email']}")
                print(f"   Username: {data['user']['username']}")
                print(f"   Class: {data['class_info']['class_name'] if data['class_info'] else 'None'}")
                return data['student_id']
            else:
                print(f"❌ Student creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Student creation error: {e}")
            return None
    
    def create_student_without_class(self) -> int:
        """Create a student without class association."""
        student_data = {
            "email": "studentnoclass@school.edu",
            "username": "studentnoclass",
            "password": "StudentPass123",
            "grade_level": "9",
            "additional_info": {
                "emergency_contact": "555-5678"
            }
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/students/create",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=student_data
            )
            if response.status_code == 201:
                data = response.json()
                print(f"✅ Student created without class: {data['student_id']}")
                print(f"   Email: {data['user']['email']}")
                print(f"   Class: {data['class_info']['class_name'] if data['class_info'] else 'None'}")
                return data['student_id']
            else:
                print(f"❌ Student creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Student creation error: {e}")
            return None
    
    def get_students_by_class(self, class_id: int) -> bool:
        """Test getting students by class."""
        try:
            response = requests.get(
                f"{self.base_url}/students/class/{class_id}",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                students = response.json()
                print(f"✅ Students in class {class_id}: {len(students)} students")
                for student in students:
                    print(f"   - {student['user']['username']} ({student['user']['email']})")
                return True
            else:
                print(f"❌ Get students by class failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get students by class error: {e}")
            return False
    
    def get_all_students(self) -> bool:
        """Test getting all students."""
        try:
            response = requests.get(
                f"{self.base_url}/students/",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                students = response.json()
                print(f"✅ All students retrieved: {len(students)} students")
                return True
            else:
                print(f"❌ Get all students failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get all students error: {e}")
            return False
    
    def test_invalid_class_id(self) -> bool:
        """Test creating student with invalid class_id."""
        student_data = {
            "email": "invalidclass@school.edu",
            "username": "invalidclass",
            "password": "StudentPass123",
            "class_id": 99999  # Invalid class ID
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/students/create",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=student_data
            )
            if response.status_code == 400:
                print(f"✅ Invalid class_id properly rejected: {response.json()['detail']}")
                return True
            else:
                print(f"❌ Invalid class_id should have been rejected: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Invalid class_id test error: {e}")
            return False
    
    def run_tests(self):
        """Run all student creation API tests."""
        print("🚀 Starting Updated Student Creation API Tests")
        print("=" * 60)
        
        # Test 1: Admin login
        print("\n1. Testing Admin Login...")
        if not self.login_admin(ADMIN_EMAIL, ADMIN_PASSWORD):
            print("❌ Cannot proceed without admin access")
            return
        
        # Test 2: Create a class
        print("\n2. Creating Test Class...")
        class_id = self.create_class()
        if not class_id:
            print("❌ Cannot proceed without a class")
            return
        
        # Test 3: Create student with class
        print("\n3. Creating Student with Class Association...")
        student_id_1 = self.create_student_with_class(class_id)
        
        # Test 4: Create student without class
        print("\n4. Creating Student without Class Association...")
        student_id_2 = self.create_student_without_class()
        
        # Test 5: Get students by class
        print("\n5. Testing Get Students by Class...")
        self.get_students_by_class(class_id)
        
        # Test 6: Get all students
        print("\n6. Testing Get All Students...")
        self.get_all_students()
        
        # Test 7: Test invalid class_id
        print("\n7. Testing Invalid Class ID...")
        self.test_invalid_class_id()
        
        print("\n" + "=" * 60)
        print("✅ Updated Student Creation API Tests Completed!")
        print("\n📝 New API Features:")
        print("   - Students can be created with class_id")
        print("   - Students can be created without class_id")
        print("   - GET /students/class/{class_id} - Get students by class")
        print("   - Proper validation for class_id")
        print("   - Class information included in student responses")
        
        print("\n🔧 Database Changes:")
        print("   - Added class_id column to students table")
        print("   - Added foreign key constraint to classes table")
        print("   - Added index for better performance")


if __name__ == "__main__":
    tester = StudentCreationAPITester(BASE_URL)
    tester.run_tests()
