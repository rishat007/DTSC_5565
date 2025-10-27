#!/usr/bin/env python3
"""
Test script for Class Management API endpoints
"""

import requests
import json
from typing import Dict, Any

# Configuration
BASE_URL = "http://localhost:8001"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"

class ClassAPITester:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.token = None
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
    
    def create_teacher(self) -> int:
        """Create a teacher user for testing."""
        teacher_data = {
            "email": "teacher@school.edu",
            "username": "teacher123",
            "password": "TeacherPass123",
            "role_id": 2  # Teacher role
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/users/",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=teacher_data
            )
            if response.status_code == 201:
                user_data = response.json()
                print(f"✅ Teacher created: {user_data['user_id']}")
                return user_data['user_id']
            else:
                print(f"❌ Teacher creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Teacher creation error: {e}")
            return None
    
    def approve_user(self, user_id: int) -> bool:
        """Approve a user account."""
        try:
            # Get pending approvals
            response = requests.get(
                f"{self.base_url}/approvals/pending",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                approvals = response.json()
                for approval in approvals:
                    if approval['user_id'] == user_id:
                        # Approve the request
                        approve_response = requests.post(
                            f"{self.base_url}/approvals/{approval['request_id']}/approve",
                            headers={"Authorization": f"Bearer {self.admin_token}"}
                        )
                        if approve_response.status_code == 200:
                            print(f"✅ User {user_id} approved")
                            return True
                print(f"❌ No pending approval found for user {user_id}")
                return False
            else:
                print(f"❌ Failed to get pending approvals: {response.status_code}")
                return False
        except Exception as e:
            print(f"❌ Approval error: {e}")
            return False
    
    def login_teacher(self, email: str, password: str) -> bool:
        """Login as teacher and get token."""
        try:
            response = requests.post(
                f"{self.base_url}/auth/login",
                json={"email": email, "password": password}
            )
            if response.status_code == 200:
                data = response.json()
                self.teacher_token = data["access_token"]
                print(f"✅ Teacher login successful")
                return True
            else:
                print(f"❌ Teacher login failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Teacher login error: {e}")
            return False
    
    def create_student(self) -> int:
        """Create a student user for testing."""
        student_data = {
            "email": "student@school.edu",
            "username": "student123",
            "password": "StudentPass123",
            "role_id": 4  # Student role
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/users/",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=student_data
            )
            if response.status_code == 201:
                user_data = response.json()
                print(f"✅ Student created: {user_data['user_id']}")
                return user_data['user_id']
            else:
                print(f"❌ Student creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Student creation error: {e}")
            return None
    
    def test_create_class(self) -> int:
        """Test creating a class."""
        class_data = {
            "class_name": "Mathematics 101",
            "class_code": "MATH101",
            "description": "Basic Mathematics Course",
            "subject": "Mathematics",
            "grade_level": "10",
            "teacher_ids": [2],  # Assuming teacher ID 2 exists
            "student_ids": [3]  # Assuming student ID 3 exists
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/classes/",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=class_data
            )
            if response.status_code == 201:
                class_data = response.json()
                print(f"✅ Class created: {class_data['class_id']}")
                return class_data['class_id']
            else:
                print(f"❌ Class creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Class creation error: {e}")
            return None
    
    def test_get_classes(self) -> bool:
        """Test getting classes list."""
        try:
            response = requests.get(
                f"{self.base_url}/classes/",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Classes retrieved: {data['total']} classes found")
                return True
            else:
                print(f"❌ Get classes failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get classes error: {e}")
            return False
    
    def test_teacher_classes(self) -> bool:
        """Test teacher viewing their classes."""
        try:
            response = requests.get(
                f"{self.base_url}/teacher/classes",
                headers={"Authorization": f"Bearer {self.teacher_token}"}
            )
            if response.status_code == 200:
                classes = response.json()
                print(f"✅ Teacher classes retrieved: {len(classes)} classes")
                return True
            else:
                print(f"❌ Get teacher classes failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get teacher classes error: {e}")
            return False
    
    def test_teacher_students(self) -> bool:
        """Test teacher viewing their students."""
        try:
            response = requests.get(
                f"{self.base_url}/teacher/students",
                headers={"Authorization": f"Bearer {self.teacher_token}"}
            )
            if response.status_code == 200:
                students = response.json()
                print(f"✅ Teacher students retrieved: {len(students)} students")
                return True
            else:
                print(f"❌ Get teacher students failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get teacher students error: {e}")
            return False
    
    def run_tests(self):
        """Run all tests."""
        print("🚀 Starting Class Management API Tests")
        print("=" * 50)
        
        # Test 1: Admin login
        print("\n1. Testing Admin Login...")
        if not self.login_admin(ADMIN_EMAIL, ADMIN_PASSWORD):
            print("❌ Cannot proceed without admin access")
            return
        
        # Test 2: Create teacher
        print("\n2. Creating Teacher...")
        teacher_id = self.create_teacher()
        if teacher_id:
            self.approve_user(teacher_id)
        
        # Test 3: Create student
        print("\n3. Creating Student...")
        student_id = self.create_student()
        if student_id:
            self.approve_user(student_id)
        
        # Test 4: Teacher login
        print("\n4. Testing Teacher Login...")
        if not self.login_teacher("teacher@school.edu", "TeacherPass123"):
            print("❌ Cannot proceed without teacher access")
            return
        
        # Test 5: Create class
        print("\n5. Testing Class Creation...")
        class_id = self.test_create_class()
        
        # Test 6: Get classes
        print("\n6. Testing Get Classes...")
        self.test_get_classes()
        
        # Test 7: Teacher view classes
        print("\n7. Testing Teacher View Classes...")
        self.test_teacher_classes()
        
        # Test 8: Teacher view students
        print("\n8. Testing Teacher View Students...")
        self.test_teacher_students()
        
        print("\n" + "=" * 50)
        print("✅ Class Management API Tests Completed!")


if __name__ == "__main__":
    tester = ClassAPITester(BASE_URL)
    tester.run_tests()
