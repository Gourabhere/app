#!/usr/bin/env python3
"""
Comprehensive Backend Tests for Pixel Color Extractor API
Tests all endpoints with various scenarios and error conditions.
"""

import requests
import json
import time
import os
import tempfile
from PIL import Image
import io
import csv

# Backend URL from environment
BACKEND_URL = "https://color-harvest.preview.emergentagent.com/api"

class PixelExtractorTester:
    def __init__(self):
        self.test_results = []
        self.process_ids = []
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result."""
        result = {
            "test": test_name,
            "success": success,
            "message": message,
            "details": details or {}
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name} - {message}")
        if details:
            print(f"   Details: {details}")
    
    def create_test_image(self, width=100, height=100, format='PNG'):
        """Create a test image with known pixel colors."""
        # Create a simple test image with different colored quadrants
        img = Image.new('RGB', (width, height))
        pixels = img.load()
        
        # Fill quadrants with different colors
        for y in range(height):
            for x in range(width):
                if x < width//2 and y < height//2:
                    pixels[x, y] = (255, 0, 0)  # Red
                elif x >= width//2 and y < height//2:
                    pixels[x, y] = (0, 255, 0)  # Green
                elif x < width//2 and y >= height//2:
                    pixels[x, y] = (0, 0, 255)  # Blue
                else:
                    pixels[x, y] = (255, 255, 0)  # Yellow
        
        # Save to bytes
        img_bytes = io.BytesIO()
        img.save(img_bytes, format=format)
        img_bytes.seek(0)
        return img_bytes.getvalue()
    
    def test_health_check(self):
        """Test GET /api/ endpoint."""
        try:
            response = requests.get(f"{BACKEND_URL}/")
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "Pixel Color Extractor" in data["message"]:
                    self.log_result("Health Check", True, "API is responding correctly")
                    return True
                else:
                    self.log_result("Health Check", False, f"Unexpected response format: {data}")
            else:
                self.log_result("Health Check", False, f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_result("Health Check", False, f"Connection error: {str(e)}")
        return False
    
    def test_image_upload(self, output_format="csv", color_format="rgb", processing_size="medium", 
                         image_format="PNG", expected_success=True, test_name=None):
        """Test POST /api/upload-image endpoint."""
        if not test_name:
            test_name = f"Image Upload ({output_format}, {color_format}, {processing_size})"
        
        try:
            # Create test image
            image_data = self.create_test_image(format=image_format)
            
            # Prepare form data
            files = {
                'image': ('test_image.png', image_data, f'image/{image_format.lower()}')
            }
            data = {
                'output_format': output_format,
                'color_format': color_format,
                'processing_size': processing_size
            }
            
            response = requests.post(f"{BACKEND_URL}/upload-image", files=files, data=data)
            
            if expected_success:
                if response.status_code == 200:
                    result = response.json()
                    required_fields = ['success', 'process_id', 'estimated_time', 'image_info']
                    
                    if all(field in result for field in required_fields):
                        if result['success'] and result['process_id']:
                            self.process_ids.append(result['process_id'])
                            self.log_result(test_name, True, 
                                          f"Upload successful, process_id: {result['process_id'][:8]}...",
                                          {"estimated_time": result['estimated_time'], 
                                           "image_info": result['image_info']})
                            return result['process_id']
                        else:
                            self.log_result(test_name, False, f"Upload failed: {result}")
                    else:
                        self.log_result(test_name, False, f"Missing required fields in response: {result}")
                else:
                    self.log_result(test_name, False, f"HTTP {response.status_code}: {response.text}")
            else:
                # Expecting failure
                if response.status_code != 200:
                    self.log_result(test_name, True, f"Expected failure occurred: HTTP {response.status_code}")
                    return None
                else:
                    self.log_result(test_name, False, "Expected failure but got success")
                    
        except Exception as e:
            self.log_result(test_name, False, f"Exception during upload: {str(e)}")
        
        return None
    
    def test_invalid_uploads(self):
        """Test various invalid upload scenarios."""
        # Test invalid file type
        try:
            files = {'image': ('test.txt', b'not an image', 'text/plain')}
            data = {'output_format': 'csv', 'color_format': 'rgb', 'processing_size': 'medium'}
            response = requests.post(f"{BACKEND_URL}/upload-image", files=files, data=data)
            
            if response.status_code == 400:
                self.log_result("Invalid File Type", True, "Correctly rejected non-image file")
            else:
                self.log_result("Invalid File Type", False, f"Should reject non-image: HTTP {response.status_code}")
        except Exception as e:
            self.log_result("Invalid File Type", False, f"Exception: {str(e)}")
        
        # Test invalid parameters
        invalid_params = [
            ("invalid_format", "rgb", "medium", "Invalid Output Format"),
            ("csv", "invalid_color", "medium", "Invalid Color Format"),
            ("csv", "rgb", "invalid_size", "Invalid Processing Size")
        ]
        
        for output_fmt, color_fmt, proc_size, test_name in invalid_params:
            try:
                image_data = self.create_test_image()
                files = {'image': ('test.png', image_data, 'image/png')}
                data = {
                    'output_format': output_fmt,
                    'color_format': color_fmt,
                    'processing_size': proc_size
                }
                response = requests.post(f"{BACKEND_URL}/upload-image", files=files, data=data)
                
                if response.status_code == 400:
                    self.log_result(test_name, True, "Correctly rejected invalid parameter")
                else:
                    self.log_result(test_name, False, f"Should reject invalid param: HTTP {response.status_code}")
            except Exception as e:
                self.log_result(test_name, False, f"Exception: {str(e)}")
    
    def test_process_status(self, process_id, expected_status=None):
        """Test GET /api/process-status/{process_id} endpoint."""
        try:
            response = requests.get(f"{BACKEND_URL}/process-status/{process_id}")
            
            if response.status_code == 200:
                status_data = response.json()
                required_fields = ['status', 'progress', 'message', 'completed']
                
                if all(field in status_data for field in required_fields):
                    self.log_result(f"Status Check ({process_id[:8]}...)", True,
                                  f"Status: {status_data['status']}, Progress: {status_data['progress']}%",
                                  status_data)
                    return status_data
                else:
                    self.log_result(f"Status Check ({process_id[:8]}...)", False,
                                  f"Missing fields in status response: {status_data}")
            else:
                self.log_result(f"Status Check ({process_id[:8]}...)", False,
                              f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_result(f"Status Check ({process_id[:8]}...)", False, f"Exception: {str(e)}")
        
        return None
    
    def test_invalid_status_check(self):
        """Test status check with invalid process ID."""
        try:
            fake_id = "invalid-process-id-12345"
            response = requests.get(f"{BACKEND_URL}/process-status/{fake_id}")
            
            if response.status_code == 404:
                self.log_result("Invalid Process ID Status", True, "Correctly returned 404 for invalid ID")
            else:
                self.log_result("Invalid Process ID Status", False,
                              f"Should return 404 for invalid ID: HTTP {response.status_code}")
        except Exception as e:
            self.log_result("Invalid Process ID Status", False, f"Exception: {str(e)}")
    
    def wait_for_completion(self, process_id, max_wait=60):
        """Wait for processing to complete."""
        start_time = time.time()
        
        while time.time() - start_time < max_wait:
            status_data = self.test_process_status(process_id)
            if status_data and status_data.get('completed'):
                return status_data['status'] == 'completed'
            time.sleep(2)
        
        self.log_result(f"Processing Timeout ({process_id[:8]}...)", False,
                       f"Processing did not complete within {max_wait} seconds")
        return False
    
    def test_download(self, process_id, expected_format="csv"):
        """Test GET /api/download/{process_id} endpoint."""
        try:
            response = requests.get(f"{BACKEND_URL}/download/{process_id}")
            
            if response.status_code == 200:
                # Check content type
                content_type = response.headers.get('content-type', '')
                expected_types = {
                    'csv': 'text/csv',
                    'json': 'application/json',
                    'txt': 'text/plain'
                }
                
                expected_content_type = expected_types.get(expected_format, 'application/octet-stream')
                
                if expected_content_type in content_type:
                    # Verify content
                    content = response.text
                    if self.verify_download_content(content, expected_format):
                        self.log_result(f"Download ({process_id[:8]}...)", True,
                                      f"Successfully downloaded {expected_format} file",
                                      {"content_length": len(content), "content_type": content_type})
                        return True
                    else:
                        self.log_result(f"Download ({process_id[:8]}...)", False,
                                      f"Invalid {expected_format} content format")
                else:
                    self.log_result(f"Download ({process_id[:8]}...)", False,
                                  f"Wrong content type: expected {expected_content_type}, got {content_type}")
            else:
                self.log_result(f"Download ({process_id[:8]}...)", False,
                              f"HTTP {response.status_code}: {response.text}")
        except Exception as e:
            self.log_result(f"Download ({process_id[:8]}...)", False, f"Exception: {str(e)}")
        
        return False
    
    def verify_download_content(self, content, format_type):
        """Verify the downloaded content format."""
        try:
            if format_type == "csv":
                # Check CSV format
                lines = content.strip().split('\n')
                if len(lines) < 2:  # Should have header + data
                    return False
                
                # Check header
                header = lines[0].lower()
                if 'x' not in header or 'y' not in header:
                    return False
                
                # Try to parse as CSV
                reader = csv.DictReader(io.StringIO(content))
                rows = list(reader)
                return len(rows) > 0
                
            elif format_type == "json":
                # Check JSON format
                data = json.loads(content)
                return 'metadata' in data and 'pixels' in data and isinstance(data['pixels'], list)
                
            elif format_type == "txt":
                # Check TXT format
                lines = content.strip().split('\n')
                if len(lines) == 0:
                    return False
                
                # Should contain pixel descriptions
                return any('Pixel' in line and '(' in line and ')' in line for line in lines[:5])
            
        except Exception as e:
            print(f"Content verification error: {e}")
            return False
        
        return False
    
    def test_download_before_completion(self):
        """Test download before processing is complete."""
        try:
            # Create a large image to ensure processing takes time
            image_data = self.create_test_image(width=1000, height=1000)
            files = {'image': ('large_test.png', image_data, 'image/png')}
            data = {
                'output_format': 'csv',
                'color_format': 'rgb', 
                'processing_size': 'original'  # Use original size to ensure it takes time
            }
            
            # Upload the large image
            response = requests.post(f"{BACKEND_URL}/upload-image", files=files, data=data)
            
            if response.status_code == 200:
                result = response.json()
                process_id = result['process_id']
                
                # Try to download immediately
                download_response = requests.get(f"{BACKEND_URL}/download/{process_id}")
                
                if download_response.status_code == 400:
                    response_data = download_response.json()
                    if "not completed" in response_data.get('detail', '').lower():
                        self.log_result("Download Before Completion", True,
                                      "Correctly rejected download before completion")
                    else:
                        self.log_result("Download Before Completion", False,
                                      f"Wrong error message: {response_data}")
                else:
                    self.log_result("Download Before Completion", False,
                                  f"Should reject early download: HTTP {download_response.status_code}")
            else:
                self.log_result("Download Before Completion", False,
                              f"Failed to upload large image: HTTP {response.status_code}")
                
        except Exception as e:
            self.log_result("Download Before Completion", False, f"Exception: {str(e)}")
    
    def test_invalid_download(self):
        """Test download with invalid process ID."""
        try:
            fake_id = "invalid-download-id-12345"
            response = requests.get(f"{BACKEND_URL}/download/{fake_id}")
            
            if response.status_code == 404:
                self.log_result("Invalid Download ID", True, "Correctly returned 404 for invalid download ID")
            else:
                self.log_result("Invalid Download ID", False,
                              f"Should return 404 for invalid download ID: HTTP {response.status_code}")
        except Exception as e:
            self.log_result("Invalid Download ID", False, f"Exception: {str(e)}")
    
    def run_comprehensive_tests(self):
        """Run all comprehensive tests."""
        print("🚀 Starting Pixel Color Extractor API Tests")
        print("=" * 60)
        
        # 1. Health check
        if not self.test_health_check():
            print("❌ API is not responding. Stopping tests.")
            return
        
        # 2. Test various upload scenarios
        print("\n📤 Testing Image Upload Scenarios...")
        test_scenarios = [
            ("csv", "rgb", "medium"),
            ("json", "hex", "small"),
            ("txt", "both", "large"),
            ("csv", "both", "original"),
            ("json", "rgb", "small")
        ]
        
        successful_uploads = []
        for output_fmt, color_fmt, proc_size in test_scenarios:
            process_id = self.test_image_upload(output_fmt, color_fmt, proc_size)
            if process_id:
                successful_uploads.append((process_id, output_fmt, color_fmt, proc_size))
        
        # 3. Test invalid uploads
        print("\n🚫 Testing Invalid Upload Scenarios...")
        self.test_invalid_uploads()
        
        # 4. Test status monitoring
        print("\n📊 Testing Status Monitoring...")
        for process_id, _, _, _ in successful_uploads[:2]:  # Test first 2
            self.test_process_status(process_id)
        
        self.test_invalid_status_check()
        
        # 5. Test download before completion
        print("\n⏰ Testing Download Before Completion...")
        self.test_download_before_completion()
        
        # 6. Wait for completion and test downloads
        print("\n⏳ Waiting for Processing Completion...")
        completed_jobs = []
        for process_id, output_fmt, color_fmt, proc_size in successful_uploads:
            print(f"Waiting for {process_id[:8]}... ({output_fmt})")
            if self.wait_for_completion(process_id, max_wait=120):
                completed_jobs.append((process_id, output_fmt))
        
        # 7. Test downloads
        print("\n⬇️ Testing File Downloads...")
        for process_id, output_fmt in completed_jobs:
            self.test_download(process_id, output_fmt)
        
        # 8. Test invalid downloads
        self.test_invalid_download()
        
        # Print summary
        self.print_summary()
    
    def print_summary(self):
        """Print test summary."""
        print("\n" + "=" * 60)
        print("📋 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result['success'])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if total - passed > 0:
            print("\n❌ FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  • {result['test']}: {result['message']}")
        
        print("\n✅ PASSED TESTS:")
        for result in self.test_results:
            if result['success']:
                print(f"  • {result['test']}")

def main():
    """Main test execution."""
    tester = PixelExtractorTester()
    tester.run_comprehensive_tests()

if __name__ == "__main__":
    main()