/**
 * Jest Test Setup for HushRyd Mobile App
 * 
 * This file runs before each test file and sets up the testing environment.
 */

// Global test timeout
jest.setTimeout(10000);

// Clean up after each test
afterEach(() => {
  jest.clearAllMocks();
});
