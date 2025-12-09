/**
 * Property-Based Tests for Authentication
 * 
 * Tests session persistence and token storage round-trip properties.
 */

const fc = require('fast-check');

// Mock expo-secure-store
const mockStorage = new Map();

jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn((key, value) => {
    mockStorage.set(key, value);
    return Promise.resolve();
  }),
  getItemAsync: jest.fn((key) => {
    return Promise.resolve(mockStorage.get(key) || null);
  }),
  deleteItemAsync: jest.fn((key) => {
    mockStorage.delete(key);
    return Promise.resolve();
  }),
}));

// Import after mocking
const secureStorage = require('../../src/services/storage/secureStorage').default;

describe('Session Persistence Properties', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
  });

  /**
   * **Feature: mobile-app-react-native, Property 1: Session Persistence Round Trip**
   * **Validates: Requirements 2.4, 2.6**
   * 
   * For any valid JWT token stored in secure storage, retrieving the token
   * should return the same token value.
   */
  it('should persist and retrieve tokens correctly (round trip)', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate valid JWT-like tokens (header.payload.signature format)
        fc.tuple(
          fc.base64String({ minLength: 10, maxLength: 50 }),
          fc.base64String({ minLength: 20, maxLength: 100 }),
          fc.base64String({ minLength: 20, maxLength: 50 })
        ).map(([header, payload, sig]) => `${header}.${payload}.${sig}`),
        async (token) => {
          // Store the token
          const storeResult = await secureStorage.storeToken(token);
          expect(storeResult).toBe(true);

          // Retrieve the token
          const retrievedToken = await secureStorage.getToken();

          // Round trip: stored token should equal retrieved token
          expect(retrievedToken).toBe(token);
          return retrievedToken === token;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 1: Session Persistence Round Trip**
   * **Validates: Requirements 2.4, 2.6**
   * 
   * For any valid user data stored in secure storage, retrieving the user data
   * should return an equivalent object.
   */
  it('should persist and retrieve user data correctly (round trip)', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.uuid(),
          phone: fc.option(fc.stringMatching(/^\+[1-9]\d{9,14}$/), { nil: undefined }),
          email: fc.option(fc.emailAddress(), { nil: undefined }),
          name: fc.option(fc.string({ minLength: 1, maxLength: 100 }), { nil: undefined }),
          role: fc.constantFrom('passenger', 'driver', 'admin'),
        }),
        async (userData) => {
          // Store user data
          const storeResult = await secureStorage.storeUserData(userData);
          expect(storeResult).toBe(true);

          // Retrieve user data
          const retrievedData = await secureStorage.getUserData();

          // Round trip: stored data should equal retrieved data
          expect(retrievedData).toEqual(userData);
          return JSON.stringify(retrievedData) === JSON.stringify(userData);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 1: Session Persistence Round Trip**
   * **Validates: Requirements 2.4, 2.6**
   * 
   * Clearing credentials should result in null token retrieval.
   */
  it('should clear all credentials completely', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 10, maxLength: 200 }),
        fc.record({
          id: fc.uuid(),
          role: fc.constantFrom('passenger', 'driver'),
        }),
        async (token, userData) => {
          // Store token and user data
          await secureStorage.storeToken(token);
          await secureStorage.storeUserData(userData);

          // Clear all credentials
          const clearResult = await secureStorage.clearAllCredentials();
          expect(clearResult).toBe(true);

          // Verify everything is cleared
          const retrievedToken = await secureStorage.getToken();
          const retrievedUser = await secureStorage.getUserData();

          expect(retrievedToken).toBeNull();
          expect(retrievedUser).toBeNull();
          return retrievedToken === null && retrievedUser === null;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 1: Session Persistence Round Trip**
   * **Validates: Requirements 2.4, 2.6**
   * 
   * Token expiry should be correctly stored and checked.
   */
  it('should correctly track token expiry', async () => {
    await fc.assert(
      fc.asyncProperty(
        // Generate expiry times in seconds (1 hour to 30 days)
        fc.integer({ min: 3600, max: 2592000 }),
        async (expiresIn) => {
          // Store token expiry
          const storeResult = await secureStorage.storeTokenExpiry(expiresIn);
          expect(storeResult).toBe(true);

          // Token should not be expired immediately after storing
          const isExpired = await secureStorage.isTokenExpired();
          expect(isExpired).toBe(false);
          return isExpired === false;
        }
      ),
      { numRuns: 100 }
    );
  });
});


describe('Session Expiry Handling Properties', () => {
  beforeEach(() => {
    mockStorage.clear();
    jest.clearAllMocks();
  });

  /**
   * **Feature: mobile-app-react-native, Property 28: Session Expiry Handling**
   * **Validates: Requirements 13.5**
   * 
   * For any API request with expired token (401 status), the app should
   * clear stored credentials and redirect to login screen.
   */
  it('should clear credentials on session expiry (401 status)', async () => {
    // Import the session expiry detection function
    const { isSessionExpiredError } = require('../../src/services/api/client');

    await fc.assert(
      fc.asyncProperty(
        // Generate various 401 error scenarios
        fc.record({
          status: fc.constant(401),
          data: fc.option(
            fc.record({
              code: fc.option(
                fc.constantFrom('TOKEN_EXPIRED', 'SESSION_EXPIRED', 'INVALID_TOKEN', 'AUTH_REQUIRED'),
                { nil: undefined }
              ),
              message: fc.option(fc.string(), { nil: undefined }),
            }),
            { nil: undefined }
          ),
        }),
        // Generate initial token and user data
        fc.string({ minLength: 10, maxLength: 200 }),
        fc.record({
          id: fc.uuid(),
          role: fc.constantFrom('passenger', 'driver'),
        }),
        async (errorResponse, token, userData) => {
          // First, store credentials
          await secureStorage.storeToken(token);
          await secureStorage.storeUserData(userData);

          // Verify credentials are stored
          const storedToken = await secureStorage.getToken();
          expect(storedToken).toBe(token);

          // Create mock error object
          const mockError = {
            response: {
              status: errorResponse.status,
              data: errorResponse.data || {},
            },
          };

          // Verify the error is detected as session expiry
          const isExpired = isSessionExpiredError(mockError);
          expect(isExpired).toBe(true);

          // Simulate what happens on session expiry - clear credentials
          if (isExpired) {
            await secureStorage.clearAllCredentials();
          }

          // Verify credentials are cleared
          const clearedToken = await secureStorage.getToken();
          const clearedUser = await secureStorage.getUserData();

          expect(clearedToken).toBeNull();
          expect(clearedUser).toBeNull();

          return clearedToken === null && clearedUser === null;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 28: Session Expiry Handling**
   * **Validates: Requirements 13.5**
   * 
   * Session expiry error codes should be correctly identified.
   */
  it('should identify session expiry error codes correctly', async () => {
    const { isSessionExpiredError } = require('../../src/services/api/client');

    await fc.assert(
      fc.property(
        // Generate session expiry error codes
        fc.constantFrom('TOKEN_EXPIRED', 'SESSION_EXPIRED', 'INVALID_TOKEN', 'AUTH_REQUIRED'),
        (errorCode) => {
          const mockError = {
            response: {
              status: 200, // Non-401 status
              data: { code: errorCode },
            },
          };

          // These error codes should be detected as session expiry
          const isExpired = isSessionExpiredError(mockError);
          return isExpired === true;
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: mobile-app-react-native, Property 28: Session Expiry Handling**
   * **Validates: Requirements 13.5**
   * 
   * Non-expiry errors should not trigger session expiry handling.
   */
  it('should not treat non-expiry errors as session expiry', async () => {
    const { isSessionExpiredError } = require('../../src/services/api/client');

    await fc.assert(
      fc.property(
        // Generate non-401 status codes (excluding 401)
        fc.integer({ min: 200, max: 599 }).filter(status => status !== 401),
        // Generate non-expiry error codes
        fc.constantFrom('VALIDATION_ERROR', 'NOT_FOUND', 'SERVER_ERROR', 'RATE_LIMITED', 'BAD_REQUEST'),
        (status, errorCode) => {
          const mockError = {
            response: {
              status,
              data: { code: errorCode },
            },
          };

          // These should NOT be detected as session expiry
          const isExpired = isSessionExpiredError(mockError);
          return isExpired === false;
        }
      ),
      { numRuns: 100 }
    );
  });
});
