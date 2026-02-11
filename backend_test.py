#!/usr/bin/env python3
"""
MOOv VTC Application Backend API Testing
Tests all endpoints: auth, rides, ratings, payments
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class MOOvAPITester:
    def __init__(self, base_url="https://moov-transport.preview.emergentagent.com"):
        self.base_url = base_url
        self.passenger_token = None
        self.driver_token = None
        self.passenger_user = None
        self.driver_user = None
        self.test_ride_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, 
                 data: Dict[Any, Any] = None, headers: Dict[str, str] = None) -> tuple:
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ PASSED - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                except:
                    pass
            else:
                print(f"❌ FAILED - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Raw response: {response.text[:200]}")
                self.failed_tests.append({
                    'test': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'endpoint': endpoint
                })

            return success, response.json() if response.content else {}

        except Exception as e:
            print(f"❌ FAILED - Exception: {str(e)}")
            self.failed_tests.append({
                'test': name,
                'error': str(e),
                'endpoint': endpoint
            })
            return False, {}

    def test_health_check(self):
        """Test basic API health"""
        return self.run_test("API Health Check", "GET", "", 200)

    def test_passenger_auth_flow(self):
        """Test complete passenger authentication flow"""
        print("\n🔐 TESTING PASSENGER AUTHENTICATION FLOW")
        
        # Step 1: Send OTP
        phone = "77123456789"
        success, response = self.run_test(
            "Send OTP (Passenger)",
            "POST",
            "auth/send-otp",
            200,
            {"phone": phone}
        )
        if not success:
            return False

        # Step 2: Verify OTP with new user (should require name)
        success, response = self.run_test(
            "Verify OTP - New User (should fail)",
            "POST",
            "auth/verify-otp",
            400,
            {
                "phone": phone,
                "otp": "1234",
                "user_type": "passenger"
            }
        )

        # Step 3: Verify OTP with name for new user
        success, response = self.run_test(
            "Verify OTP - New User with Name",
            "POST",
            "auth/verify-otp",
            200,
            {
                "phone": phone,
                "otp": "1234",
                "user_type": "passenger",
                "name": "Amadou Diallo"
            }
        )
        if success and response.get('token'):
            self.passenger_token = response['token']
            self.passenger_user = response['user']
            print(f"   ✅ Passenger token obtained: {self.passenger_token[:20]}...")
            return True
        return False

    def test_driver_auth_flow(self):
        """Test complete driver authentication flow"""
        print("\n🚕 TESTING DRIVER AUTHENTICATION FLOW")
        
        # Step 1: Send OTP
        phone = "77987654321"
        success, response = self.run_test(
            "Send OTP (Driver)",
            "POST",
            "auth/send-otp",
            200,
            {"phone": phone}
        )
        if not success:
            return False

        # Step 2: Verify OTP with name for new driver
        success, response = self.run_test(
            "Verify OTP - New Driver",
            "POST",
            "auth/verify-otp",
            200,
            {
                "phone": phone,
                "otp": "1234",
                "user_type": "driver",
                "name": "Moussa Ba"
            }
        )
        if success and response.get('token'):
            self.driver_token = response['token']
            self.driver_user = response['user']
            print(f"   ✅ Driver token obtained: {self.driver_token[:20]}...")
            return True
        return False

    def test_user_endpoints(self):
        """Test user-related endpoints"""
        print("\n👤 TESTING USER ENDPOINTS")
        
        if not self.passenger_token:
            print("❌ No passenger token available")
            return False

        # Test get current user
        headers = {"Authorization": f"Bearer {self.passenger_token}"}
        success, response = self.run_test(
            "Get Current User (Passenger)",
            "GET",
            "users/me",
            200,
            headers=headers
        )

        # Test driver status update (should fail for passenger)
        success, response = self.run_test(
            "Update Driver Status (Passenger - should fail)",
            "PUT",
            "users/driver-status",
            403,
            {"status": "online"},
            headers
        )

        # Test driver status update with driver token
        if self.driver_token:
            driver_headers = {"Authorization": f"Bearer {self.driver_token}"}
            success, response = self.run_test(
                "Update Driver Status (Driver)",
                "PUT",
                "users/driver-status",
                200,
                {"status": "online"},
                driver_headers
            )

        return True

    def test_ride_creation_and_management(self):
        """Test ride creation and management flow"""
        print("\n🚗 TESTING RIDE MANAGEMENT")
        
        if not self.passenger_token:
            print("❌ No passenger token available")
            return False

        headers = {"Authorization": f"Bearer {self.passenger_token}"}

        # Test price estimation
        pickup = {"lat": 14.6928, "lng": -17.4467, "name": "Dakar Centre", "address": "Place de l'Indépendance"}
        dropoff = {"lat": 14.7167, "lng": -17.4677, "name": "Yoff", "address": "Aéroport LSS"}
        
        success, response = self.run_test(
            "Price Estimation",
            "POST",
            "payments/estimate",
            200,
            {
                "pickup_location": pickup,
                "dropoff_location": dropoff
            }
        )

        # Test ride creation
        success, response = self.run_test(
            "Create Ride",
            "POST",
            "rides",
            200,
            {
                "pickup_location": pickup,
                "dropoff_location": dropoff,
                "payment_method": "wave"
            },
            headers
        )
        
        if success and response.get('id'):
            self.test_ride_id = response['id']
            print(f"   ✅ Ride created with ID: {self.test_ride_id}")

        # Test get my rides
        success, response = self.run_test(
            "Get My Rides (Passenger)",
            "GET",
            "rides/my-rides",
            200,
            headers=headers
        )

        # Test get available rides (should fail for passenger)
        success, response = self.run_test(
            "Get Available Rides (Passenger - should fail)",
            "GET",
            "rides/available",
            403,
            headers=headers
        )

        return True

    def test_driver_ride_operations(self):
        """Test driver ride operations"""
        print("\n🚕 TESTING DRIVER RIDE OPERATIONS")
        
        if not self.driver_token or not self.test_ride_id:
            print("❌ No driver token or test ride available")
            return False

        driver_headers = {"Authorization": f"Bearer {self.driver_token}"}

        # Test get available rides
        success, response = self.run_test(
            "Get Available Rides (Driver)",
            "GET",
            "rides/available",
            200,
            headers=driver_headers
        )

        # Test accept ride
        success, response = self.run_test(
            "Accept Ride",
            "POST",
            f"rides/{self.test_ride_id}/accept",
            200,
            headers=driver_headers
        )

        # Test get specific ride
        success, response = self.run_test(
            "Get Ride Details",
            "GET",
            f"rides/{self.test_ride_id}",
            200,
            headers=driver_headers
        )

        # Test update ride status
        success, response = self.run_test(
            "Update Ride Status - Driver Arriving",
            "PUT",
            f"rides/{self.test_ride_id}",
            200,
            {"status": "driver_arriving"},
            driver_headers
        )

        success, response = self.run_test(
            "Update Ride Status - In Progress",
            "PUT",
            f"rides/{self.test_ride_id}",
            200,
            {"status": "in_progress"},
            driver_headers
        )

        success, response = self.run_test(
            "Update Ride Status - Completed",
            "PUT",
            f"rides/{self.test_ride_id}",
            200,
            {"status": "completed"},
            driver_headers
        )

        return True

    def test_rating_system(self):
        """Test rating system"""
        print("\n⭐ TESTING RATING SYSTEM")
        
        if not self.passenger_token or not self.driver_token or not self.test_ride_id:
            print("❌ Missing tokens or ride ID for rating test")
            return False

        passenger_headers = {"Authorization": f"Bearer {self.passenger_token}"}
        driver_headers = {"Authorization": f"Bearer {self.driver_token}"}

        # Passenger rates driver
        success, response = self.run_test(
            "Passenger Rates Driver",
            "POST",
            "ratings",
            200,
            {
                "ride_id": self.test_ride_id,
                "to_user_id": self.driver_user['id'],
                "rating": 5.0,
                "comment": "Excellent chauffeur!"
            },
            passenger_headers
        )

        # Driver rates passenger
        success, response = self.run_test(
            "Driver Rates Passenger",
            "POST",
            "ratings",
            200,
            {
                "ride_id": self.test_ride_id,
                "to_user_id": self.passenger_user['id'],
                "rating": 4.5,
                "comment": "Passager sympa"
            },
            driver_headers
        )

        # Get ride ratings
        success, response = self.run_test(
            "Get Ride Ratings",
            "GET",
            f"ratings/ride/{self.test_ride_id}",
            200
        )

        return True

    def test_error_cases(self):
        """Test various error cases"""
        print("\n❌ TESTING ERROR CASES")
        
        # Test invalid OTP
        success, response = self.run_test(
            "Invalid OTP",
            "POST",
            "auth/verify-otp",
            400,
            {
                "phone": "77999999999",
                "otp": "9999",
                "user_type": "passenger",
                "name": "Test User"
            }
        )

        # Test unauthorized access
        success, response = self.run_test(
            "Unauthorized Access",
            "GET",
            "users/me",
            401
        )

        # Test invalid ride ID
        if self.passenger_token:
            headers = {"Authorization": f"Bearer {self.passenger_token}"}
            success, response = self.run_test(
                "Invalid Ride ID",
                "GET",
                "rides/invalid-ride-id",
                404,
                headers=headers
            )

        return True

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🚀 STARTING MOOv VTC API TESTING")
        print(f"Base URL: {self.base_url}")
        print("=" * 60)

        # Test sequence
        tests = [
            ("API Health", self.test_health_check),
            ("Passenger Auth", self.test_passenger_auth_flow),
            ("Driver Auth", self.test_driver_auth_flow),
            ("User Endpoints", self.test_user_endpoints),
            ("Ride Management", self.test_ride_creation_and_management),
            ("Driver Operations", self.test_driver_ride_operations),
            ("Rating System", self.test_rating_system),
            ("Error Cases", self.test_error_cases),
        ]

        for test_name, test_func in tests:
            try:
                print(f"\n{'='*20} {test_name} {'='*20}")
                test_func()
            except Exception as e:
                print(f"❌ Test suite '{test_name}' failed with exception: {e}")
                self.failed_tests.append({
                    'test': test_name,
                    'error': str(e)
                })

        # Print final results
        self.print_results()
        return self.tests_passed == self.tests_run

    def print_results(self):
        """Print test results summary"""
        print("\n" + "="*60)
        print("📊 TEST RESULTS SUMMARY")
        print("="*60)
        print(f"Total tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {len(self.failed_tests)}")
        print(f"Success rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")

        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for i, failure in enumerate(self.failed_tests, 1):
                print(f"{i}. {failure.get('test', 'Unknown')}")
                if 'expected' in failure:
                    print(f"   Expected: {failure['expected']}, Got: {failure['actual']}")
                if 'error' in failure:
                    print(f"   Error: {failure['error']}")
                if 'endpoint' in failure:
                    print(f"   Endpoint: {failure['endpoint']}")
        else:
            print("\n🎉 ALL TESTS PASSED!")

def main():
    """Main test execution"""
    tester = MOOvAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())