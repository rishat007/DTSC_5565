#!/usr/bin/env python3
"""
Test script for Toxic Text API endpoints
Demonstrates how to use the toxic text API for browser extension integration
"""

import requests
import json
from typing import Dict, Any

# Configuration
BASE_URL = "http://localhost:8001"
ADMIN_EMAIL = "admin@example.com"
ADMIN_PASSWORD = "admin123"

class ToxicTextAPITester:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.admin_token = None
        self.teacher_token = None
        self.student_token = None
    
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
    
    def create_sample_toxic_text(self) -> int:
        """Create a sample toxic text record."""
        toxic_data = {
            "text": "This is a sample toxic message for testing",
            "url": "https://example.com/chat",
            "timestamp": "2024-01-15T10:30:00Z",
            "context": "Chat message in online forum",
            "detected_by": "browser_extension_v1.0"
        }
        
        toxic_text_data = {
            "student_id": 3,  # Assuming student ID 3 exists
            "class_id": 1,    # Assuming class ID 1 exists
            "toxic_data": toxic_data,
            "severity_level": "medium",
            "notes": "Sample toxic text for testing purposes"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/toxic-texts/",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=toxic_text_data
            )
            if response.status_code == 201:
                data = response.json()
                print(f"✅ Toxic text created: {data['toxic_id']}")
                return data['toxic_id']
            else:
                print(f"❌ Toxic text creation failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Toxic text creation error: {e}")
            return None
    
    def test_browser_extension_submission(self) -> int:
        """Test browser extension data submission (no auth required)."""
        browser_data = {
            "student_id": 3,  # Assuming student ID 3 exists
            "class_id": 1,    # Assuming class ID 1 exists
            "toxic_data": {
                "text": "This is toxic content detected by browser extension",
                "url": "https://social-media.com/post/123",
                "timestamp": "2024-01-15T11:45:00Z",
                "context": "Social media post",
                "detected_by": "browser_extension_v1.0",
                "confidence_score": 0.85,
                "detection_method": "ai_analysis"
            },
            "severity_level": "high"
        }
        
        try:
            response = requests.post(
                f"{self.base_url}/toxic-texts/browser-extension",
                json=browser_data
            )
            if response.status_code == 201:
                data = response.json()
                print(f"✅ Browser extension submission successful: {data['toxic_id']}")
                return data['toxic_id']
            else:
                print(f"❌ Browser extension submission failed: {response.status_code} - {response.text}")
                return None
        except Exception as e:
            print(f"❌ Browser extension submission error: {e}")
            return None
    
    def get_toxic_texts(self) -> bool:
        """Test getting toxic texts list."""
        try:
            response = requests.get(
                f"{self.base_url}/toxic-texts/",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Toxic texts retrieved: {data['total']} total")
                return True
            else:
                print(f"❌ Get toxic texts failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get toxic texts error: {e}")
            return False
    
    def get_toxic_text_by_id(self, toxic_id: int) -> bool:
        """Test getting a specific toxic text."""
        try:
            response = requests.get(
                f"{self.base_url}/toxic-texts/{toxic_id}",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Toxic text {toxic_id} retrieved successfully")
                print(f"   Student: {data['student_info']['username']}")
                print(f"   Class: {data['class_info']['class_name']}")
                print(f"   Severity: {data['severity_level']}")
                print(f"   Resolved: {data['is_resolved']}")
                return True
            else:
                print(f"❌ Get toxic text failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get toxic text error: {e}")
            return False
    
    def resolve_toxic_text(self, toxic_id: int) -> bool:
        """Test resolving a toxic text."""
        resolve_data = {
            "is_resolved": True,
            "notes": "Resolved by admin after review"
        }
        
        try:
            response = requests.put(
                f"{self.base_url}/toxic-texts/{toxic_id}/resolve",
                headers={"Authorization": f"Bearer {self.admin_token}"},
                json=resolve_data
            )
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Toxic text {toxic_id} resolved successfully")
                return True
            else:
                print(f"❌ Resolve toxic text failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Resolve toxic text error: {e}")
            return False
    
    def get_statistics(self) -> bool:
        """Test getting toxic text statistics."""
        try:
            response = requests.get(
                f"{self.base_url}/toxic-texts/statistics/overview",
                headers={"Authorization": f"Bearer {self.admin_token}"}
            )
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Statistics retrieved successfully")
                print(f"   Total toxic texts: {data['total_toxic_texts']}")
                print(f"   Resolved: {data['resolved_count']}")
                print(f"   Unresolved: {data['unresolved_count']}")
                print(f"   Severity breakdown: {data['severity_breakdown']}")
                return True
            else:
                print(f"❌ Get statistics failed: {response.status_code} - {response.text}")
                return False
        except Exception as e:
            print(f"❌ Get statistics error: {e}")
            return False
    
    def run_tests(self):
        """Run all toxic text API tests."""
        print("🚀 Starting Toxic Text API Tests")
        print("=" * 50)
        
        # Test 1: Admin login
        print("\n1. Testing Admin Login...")
        if not self.login_admin(ADMIN_EMAIL, ADMIN_PASSWORD):
            print("❌ Cannot proceed without admin access")
            return
        
        # Test 2: Create toxic text via API
        print("\n2. Creating Toxic Text via API...")
        toxic_id_1 = self.create_sample_toxic_text()
        
        # Test 3: Browser extension submission
        print("\n3. Testing Browser Extension Submission...")
        toxic_id_2 = self.test_browser_extension_submission()
        
        # Test 4: Get toxic texts list
        print("\n4. Testing Get Toxic Texts...")
        self.get_toxic_texts()
        
        # Test 5: Get specific toxic text
        if toxic_id_1:
            print("\n5. Testing Get Specific Toxic Text...")
            self.get_toxic_text_by_id(toxic_id_1)
        
        # Test 6: Resolve toxic text
        if toxic_id_1:
            print("\n6. Testing Resolve Toxic Text...")
            self.resolve_toxic_text(toxic_id_1)
        
        # Test 7: Get statistics
        print("\n7. Testing Get Statistics...")
        self.get_statistics()
        
        print("\n" + "=" * 50)
        print("✅ Toxic Text API Tests Completed!")
        print("\n📝 API Endpoints Available:")
        print("   POST /toxic-texts/ - Create toxic text (authenticated)")
        print("   POST /toxic-texts/browser-extension - Submit from browser (no auth)")
        print("   GET /toxic-texts/ - List toxic texts with filtering")
        print("   GET /toxic-texts/{id} - Get specific toxic text")
        print("   PUT /toxic-texts/{id} - Update toxic text")
        print("   PUT /toxic-texts/{id}/resolve - Resolve toxic text")
        print("   GET /toxic-texts/statistics/overview - Get statistics")
        print("   GET /toxic-texts/student/{id}/summary - Student summary")
        print("   GET /toxic-texts/class/{id}/summary - Class summary")


if __name__ == "__main__":
    tester = ToxicTextAPITester(BASE_URL)
    tester.run_tests()
