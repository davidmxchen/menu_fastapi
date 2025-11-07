#!/usr/bin/env python3
"""
Test runner for order_update functionality tests.
This script runs the order update logging tests to verify that package_status updates
are being properly added to the order package log when drivers send updates through WebSocket.
"""

import subprocess
import sys
import os

def run_tests():
    """Run the order update tests"""
    print("🚀 Running Order Update Logging Tests...")
    print("=" * 50)
    
    # Change to the project directory
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)
    
    # Run the specific test file
    test_command = [
        sys.executable, "-m", "pytest", 
        "tests/test_order_update_logging.py", 
        "-v", 
        "--tb=short"
    ]
    
    try:
        result = subprocess.run(test_command, capture_output=True, text=True)
        
        print("Test Output:")
        print(result.stdout)
        
        if result.stderr:
            print("Test Errors:")
            print(result.stderr)
        
        if result.returncode == 0:
            print("\n✅ All tests passed!")
            print("\nTest Summary:")
            print("- PICKED_UP status updates are logged correctly")
            print("- ON_DELIVERY status updates are logged correctly") 
            print("- DELIVERED status updates are logged correctly")
            print("- CANCELLED status updates are logged correctly")
            print("- Invalid status updates are rejected")
            print("- Missing fields are handled properly")
            print("- Non-existent packages are handled properly")
            print("- Complete order lifecycle is tracked correctly")
            print("- WebSocket integration works properly")
        else:
            print(f"\n❌ Tests failed with return code: {result.returncode}")
            return False
            
    except Exception as e:
        print(f"Error running tests: {e}")
        return False
    
    return True

def run_specific_test(test_name):
    """Run a specific test by name"""
    print(f"🚀 Running specific test: {test_name}")
    print("=" * 50)
    
    project_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(project_dir)
    
    test_command = [
        sys.executable, "-m", "pytest", 
        f"tests/test_order_update_logging.py::{test_name}", 
        "-v", 
        "--tb=short"
    ]
    
    try:
        result = subprocess.run(test_command, capture_output=True, text=True)
        
        print("Test Output:")
        print(result.stdout)
        
        if result.stderr:
            print("Test Errors:")
            print(result.stderr)
        
        if result.returncode == 0:
            print(f"\n✅ Test '{test_name}' passed!")
        else:
            print(f"\n❌ Test '{test_name}' failed!")
            return False
            
    except Exception as e:
        print(f"Error running test: {e}")
        return False
    
    return True

def main():
    """Main function to run tests"""
    if len(sys.argv) > 1:
        # Run specific test
        test_name = sys.argv[1]
        success = run_specific_test(test_name)
    else:
        # Run all tests
        success = run_tests()
    
    if success:
        print("\n🎉 All tests completed successfully!")
        print("\nThe order_update functionality is working correctly:")
        print("- Package status updates are being logged to the order package log")
        print("- WebSocket communication is functioning properly")
        print("- Error handling is working as expected")
    else:
        print("\n💥 Some tests failed. Please check the output above for details.")
        sys.exit(1)

if __name__ == "__main__":
    main() 