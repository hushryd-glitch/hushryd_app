/**
 * Property-Based Tests for Payment Service
 * 
 * Tests payment receipt storage, error handling, and transaction display.
 * **Feature: mobile-app-react-native**
 * **Validates: Requirements 11.3, 11.4, 11.5**
 */

const fc = require('fast-check');

// Mock storage - simple object to simulate AsyncStorage
let mockStorage = {};

// Storage keys
const STORAGE_KEYS = {
  PAYMENT_RECEIPTS: 'hushryd_payment_receipts',
  PAYMENT_HISTORY: 'hushryd_payment_history',
};

// Simulated AsyncStorage operations
const AsyncStorage = {
  setItem: async (key, value) => {
    mockStorage[key] = value;
  },
  getItem: async (key) => {
    return mockStorage[key] || null;
  },
  removeItem: async (key) => {
    delete mockStorage[key];
  },
};

// Payment error codes and their retry capability
const PAYMENT_ERROR_CONFIG = {
  PAYMENT_FAILED: { canRetry: true, message: 'Payment failed. Please try again.' },
  PAYMENT_CANCELLED: { canRetry: true, message: 'Payment was cancelled. You can try again.' },
  PAYMENT_TIMEOUT: { canRetry: true, message: 'Payment timed out. Please try again.' },
  INSUFFICIENT_FUNDS: { canRetry: true, message: 'Insufficient funds. Please use a different payment method.' },
  CARD_DECLINED: { canRetry: true, message: 'Card was declined. Please try a different card.' },
  NETWORK_ERROR: { canRetry: true, message: 'Network error. Please check your connection and try again.' },
  INVALID_BOOKING: { canRetry: false, message: 'Invalid booking. Please contact support.' },
  BOOKING_EXPIRED: { canRetry: false, message: 'Booking has expired. Please create a new booking.' },
  ALREADY_PAID: { canRetry: false, message: 'This booking has already been paid for.' },
  SERVER_ERROR: { canRetry: true, message: 'Server error. Please try again later.' },
};

// Core functions under test (same implementation as paymentService.js)

/**
 * Store payment receipt locally
 */
const storeReceipt = async (receipt) => {
  try {
    if (!receipt || !receipt.paymentId) {
      return false;
    }

    const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    const receipts = data ? JSON.parse(data) : {};
    
    receipts[receipt.paymentId] = {
      ...receipt,
      storedAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(
      STORAGE_KEYS.PAYMENT_RECEIPTS,
      JSON.stringify(receipts)
    );

    return true;
  } catch (error) {
    return false;
  }
};

/**
 * Get stored receipt by payment ID
 */
const getReceipt = async (paymentId) => {
  try {
    if (!paymentId) return null;

    const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    if (!data) return null;

    const receipts = JSON.parse(data);
    return receipts[paymentId] || null;
  } catch (error) {
    return null;
  }
};

/**
 * Get all stored receipts
 */
const getAllReceipts = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    if (!data) return [];

    const receipts = JSON.parse(data);
    return Object.values(receipts).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch (error) {
    return [];
  }
};

/**
 * Get payment error message with retry info
 */
const getPaymentErrorInfo = (errorCode) => {
  return PAYMENT_ERROR_CONFIG[errorCode] || {
    message: 'An unexpected error occurred. Please try again.',
    canRetry: true,
  };
};

/**
 * Check if a payment error is retryable
 */
const isRetryableError = (errorCode) => {
  const config = PAYMENT_ERROR_CONFIG[errorCode];
  return config ? config.canRetry : true;
};

/**
 * Transform API transaction response to app format
 */
const transformTransaction = (transaction) => {
  if (!transaction) return null;

  return {
    id: transaction._id || transaction.id,
    paymentId: transaction.paymentId,
    bookingId: transaction.bookingId,
    amount: transaction.amount,
    currency: transaction.currency || 'INR',
    status: transaction.status,
    method: transaction.method || 'Unknown',
    timestamp: transaction.timestamp || transaction.createdAt,
    description: transaction.description || generateTransactionDescription(transaction),
  };
};

/**
 * Generate transaction description
 */
const generateTransactionDescription = (transaction) => {
  if (transaction.bookingId) {
    return `Payment for booking #${transaction.bookingId.slice(-6).toUpperCase()}`;
  }
  return 'Payment transaction';
};

/**
 * Format amount for display
 */
const formatAmount = (amount, currency = 'INR') => {
  if (typeof amount !== 'number') return '₹0.00';
  
  const rupees = amount / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
  }).format(rupees);
};

/**
 * Get payment status display info
 */
const getPaymentStatusInfo = (status) => {
  const statusMap = {
    pending: { label: 'Pending', color: '#F59E0B' },
    completed: { label: 'Completed', color: '#10B981' },
    failed: { label: 'Failed', color: '#EF4444' },
    refunded: { label: 'Refunded', color: '#6B7280' },
  };

  return statusMap[status] || { label: 'Unknown', color: '#6B7280' };
};

/**
 * Clear all stored receipts
 */
const clearReceipts = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    return true;
  } catch (error) {
    return false;
  }
};

// Generators
const validDateArbitrary = fc.date({
  min: new Date('2020-01-01T00:00:00.000Z'),
  max: new Date('2030-12-31T23:59:59.999Z'),
}).filter(d => !isNaN(d.getTime())).map(d => d.toISOString());

const paymentStatusArbitrary = fc.constantFrom('pending', 'completed', 'failed', 'refunded');
const paymentMethodArbitrary = fc.constantFrom('upi', 'card', 'netbanking', 'wallet');
const currencyArbitrary = fc.constantFrom('INR', 'USD', 'EUR');

const receiptArbitrary = fc.record({
  paymentId: fc.uuid(),
  bookingId: fc.uuid(),
  amount: fc.integer({ min: 100, max: 1000000 }), // Amount in paise
  currency: currencyArbitrary,
  status: paymentStatusArbitrary,
  method: paymentMethodArbitrary,
  timestamp: validDateArbitrary,
  metadata: fc.option(fc.record({
    orderId: fc.string({ minLength: 10, maxLength: 20 }),
    signature: fc.string({ minLength: 20, maxLength: 50 }),
  })),
});

const transactionArbitrary = fc.record({
  id: fc.uuid(),
  _id: fc.option(fc.uuid()),
  paymentId: fc.uuid(),
  bookingId: fc.uuid(),
  amount: fc.integer({ min: 100, max: 1000000 }),
  currency: fc.option(currencyArbitrary),
  status: paymentStatusArbitrary,
  method: fc.option(paymentMethodArbitrary),
  timestamp: fc.option(validDateArbitrary),
  createdAt: validDateArbitrary,
  description: fc.option(fc.string({ minLength: 5, maxLength: 100 })),
});

const errorCodeArbitrary = fc.constantFrom(
  'PAYMENT_FAILED',
  'PAYMENT_CANCELLED',
  'PAYMENT_TIMEOUT',
  'INSUFFICIENT_FUNDS',
  'CARD_DECLINED',
  'NETWORK_ERROR',
  'INVALID_BOOKING',
  'BOOKING_EXPIRED',
  'ALREADY_PAID',
  'SERVER_ERROR'
);

const retryableErrorCodeArbitrary = fc.constantFrom(
  'PAYMENT_FAILED',
  'PAYMENT_CANCELLED',
  'PAYMENT_TIMEOUT',
  'INSUFFICIENT_FUNDS',
  'CARD_DECLINED',
  'NETWORK_ERROR',
  'SERVER_ERROR'
);

const nonRetryableErrorCodeArbitrary = fc.constantFrom(
  'INVALID_BOOKING',
  'BOOKING_EXPIRED',
  'ALREADY_PAID'
);

describe('Payment Service Property Tests', () => {
  beforeEach(() => {
    // Clear mock storage before each test
    mockStorage = {};
  });

  describe('Property 22: Payment Receipt Storage', () => {
    /**
     * **Feature: mobile-app-react-native, Property 22: Payment Receipt Storage**
     * **Validates: Requirements 11.3**
     * 
     * For any successful payment, the receipt should be stored locally
     * and retrievable by payment ID.
     */
    it('storing then retrieving a receipt returns the same data', async () => {
      await fc.assert(
        fc.asyncProperty(receiptArbitrary, async (receipt) => {
          // Clear storage
          mockStorage = {};
          
          // Store the receipt
          const storeResult = await storeReceipt(receipt);
          expect(storeResult).toBe(true);
          
          // Retrieve by payment ID
          const retrieved = await getReceipt(receipt.paymentId);
          
          // Should contain original data
          expect(retrieved).not.toBeNull();
          expect(retrieved.paymentId).toBe(receipt.paymentId);
          expect(retrieved.bookingId).toBe(receipt.bookingId);
          expect(retrieved.amount).toBe(receipt.amount);
          expect(retrieved.currency).toBe(receipt.currency);
          expect(retrieved.status).toBe(receipt.status);
          expect(retrieved.method).toBe(receipt.method);
          expect(retrieved.timestamp).toBe(receipt.timestamp);
          
          // Should have storedAt timestamp added
          expect(retrieved.storedAt).toBeDefined();
        }),
        { numRuns: 100 }
      );
    });

    it('storing multiple receipts preserves all of them', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(receiptArbitrary, { minLength: 1, maxLength: 10 }),
          async (receipts) => {
            // Ensure unique payment IDs
            const uniqueReceipts = receipts.reduce((acc, r) => {
              if (!acc.find(x => x.paymentId === r.paymentId)) {
                acc.push(r);
              }
              return acc;
            }, []);
            
            mockStorage = {};
            
            // Store all receipts
            for (const receipt of uniqueReceipts) {
              const result = await storeReceipt(receipt);
              expect(result).toBe(true);
            }
            
            // Retrieve all
            const allReceipts = await getAllReceipts();
            
            // Should have same count
            expect(allReceipts.length).toBe(uniqueReceipts.length);
            
            // Each receipt should be retrievable by ID
            for (const receipt of uniqueReceipts) {
              const found = await getReceipt(receipt.paymentId);
              expect(found).not.toBeNull();
              expect(found.paymentId).toBe(receipt.paymentId);
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    it('receipt without paymentId is not stored', async () => {
      mockStorage = {};
      
      const invalidReceipt = {
        bookingId: 'booking-123',
        amount: 5000,
        status: 'completed',
      };
      
      const result = await storeReceipt(invalidReceipt);
      expect(result).toBe(false);
      
      const allReceipts = await getAllReceipts();
      expect(allReceipts.length).toBe(0);
    });

    it('null receipt is not stored', async () => {
      mockStorage = {};
      
      const result = await storeReceipt(null);
      expect(result).toBe(false);
    });

    it('clearing receipts removes all stored data', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(receiptArbitrary, { minLength: 1, maxLength: 5 }),
          async (receipts) => {
            mockStorage = {};
            
            // Store receipts
            for (const receipt of receipts) {
              await storeReceipt(receipt);
            }
            
            // Clear
            const clearResult = await clearReceipts();
            expect(clearResult).toBe(true);
            
            // All should be gone
            const allReceipts = await getAllReceipts();
            expect(allReceipts.length).toBe(0);
          }
        ),
        { numRuns: 30 }
      );
    });
  });

  describe('Property 23: Payment Error Retry Options', () => {
    /**
     * **Feature: mobile-app-react-native, Property 23: Payment Error Retry Options**
     * **Validates: Requirements 11.4**
     * 
     * For any failed payment attempt, the error response should include
     * retry capability and display appropriate error message.
     */
    it('all known error codes return valid error info', async () => {
      await fc.assert(
        fc.property(errorCodeArbitrary, (errorCode) => {
          const errorInfo = getPaymentErrorInfo(errorCode);
          
          // Should have message
          expect(errorInfo.message).toBeDefined();
          expect(typeof errorInfo.message).toBe('string');
          expect(errorInfo.message.length).toBeGreaterThan(0);
          
          // Should have canRetry boolean
          expect(typeof errorInfo.canRetry).toBe('boolean');
        }),
        { numRuns: 100 }
      );
    });

    it('retryable errors have canRetry=true', async () => {
      await fc.assert(
        fc.property(retryableErrorCodeArbitrary, (errorCode) => {
          const canRetry = isRetryableError(errorCode);
          expect(canRetry).toBe(true);
          
          const errorInfo = getPaymentErrorInfo(errorCode);
          expect(errorInfo.canRetry).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('non-retryable errors have canRetry=false', async () => {
      await fc.assert(
        fc.property(nonRetryableErrorCodeArbitrary, (errorCode) => {
          const canRetry = isRetryableError(errorCode);
          expect(canRetry).toBe(false);
          
          const errorInfo = getPaymentErrorInfo(errorCode);
          expect(errorInfo.canRetry).toBe(false);
        }),
        { numRuns: 100 }
      );
    });

    it('unknown error codes default to retryable', async () => {
      await fc.assert(
        fc.property(
          fc.string({ minLength: 5, maxLength: 20 }).filter(s => !PAYMENT_ERROR_CONFIG[s]),
          (unknownCode) => {
            const canRetry = isRetryableError(unknownCode);
            expect(canRetry).toBe(true);
            
            const errorInfo = getPaymentErrorInfo(unknownCode);
            expect(errorInfo.canRetry).toBe(true);
            expect(errorInfo.message).toBeDefined();
          }
        ),
        { numRuns: 50 }
      );
    });

    it('error messages are user-friendly (no technical jargon)', async () => {
      await fc.assert(
        fc.property(errorCodeArbitrary, (errorCode) => {
          const errorInfo = getPaymentErrorInfo(errorCode);
          
          // Should not contain technical terms
          const technicalTerms = ['exception', 'null', 'undefined', 'stack', 'trace', 'error code'];
          const lowerMessage = errorInfo.message.toLowerCase();
          
          for (const term of technicalTerms) {
            expect(lowerMessage).not.toContain(term);
          }
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 24: Transaction History Display', () => {
    /**
     * **Feature: mobile-app-react-native, Property 24: Transaction History Display**
     * **Validates: Requirements 11.5**
     * 
     * For any transaction in payment history, the display should include
     * transaction ID, amount, status, and timestamp.
     */
    it('transformed transaction contains all required fields', async () => {
      await fc.assert(
        fc.property(transactionArbitrary, (transaction) => {
          const transformed = transformTransaction(transaction);
          
          // Should not be null
          expect(transformed).not.toBeNull();
          
          // Must have transaction ID
          expect(transformed.id).toBeDefined();
          expect(transformed.id).toBe(transaction._id || transaction.id);
          
          // Must have payment ID
          expect(transformed.paymentId).toBe(transaction.paymentId);
          
          // Must have booking ID
          expect(transformed.bookingId).toBe(transaction.bookingId);
          
          // Must have amount
          expect(transformed.amount).toBe(transaction.amount);
          expect(typeof transformed.amount).toBe('number');
          
          // Must have status
          expect(transformed.status).toBe(transaction.status);
          expect(['pending', 'completed', 'failed', 'refunded']).toContain(transformed.status);
          
          // Must have timestamp
          expect(transformed.timestamp).toBeDefined();
          expect(transformed.timestamp).toBe(transaction.timestamp || transaction.createdAt);
        }),
        { numRuns: 100 }
      );
    });

    it('transaction has default currency when not provided', async () => {
      await fc.assert(
        fc.property(
          transactionArbitrary.map(t => ({ ...t, currency: undefined })),
          (transaction) => {
            const transformed = transformTransaction(transaction);
            expect(transformed.currency).toBe('INR');
          }
        ),
        { numRuns: 50 }
      );
    });

    it('transaction has default method when not provided', async () => {
      await fc.assert(
        fc.property(
          transactionArbitrary.map(t => ({ ...t, method: undefined })),
          (transaction) => {
            const transformed = transformTransaction(transaction);
            expect(transformed.method).toBe('Unknown');
          }
        ),
        { numRuns: 50 }
      );
    });

    it('transaction generates description when not provided', async () => {
      await fc.assert(
        fc.property(
          transactionArbitrary.map(t => ({ ...t, description: undefined })),
          (transaction) => {
            const transformed = transformTransaction(transaction);
            expect(transformed.description).toBeDefined();
            expect(typeof transformed.description).toBe('string');
            expect(transformed.description.length).toBeGreaterThan(0);
            
            // Should contain booking reference if bookingId exists
            if (transaction.bookingId) {
              expect(transformed.description.toLowerCase()).toContain('booking');
            }
          }
        ),
        { numRuns: 50 }
      );
    });

    it('null transaction returns null', () => {
      const result = transformTransaction(null);
      expect(result).toBeNull();
    });

    it('undefined transaction returns null', () => {
      const result = transformTransaction(undefined);
      expect(result).toBeNull();
    });

    it('payment status info returns valid display data', async () => {
      await fc.assert(
        fc.property(paymentStatusArbitrary, (status) => {
          const statusInfo = getPaymentStatusInfo(status);
          
          // Should have label
          expect(statusInfo.label).toBeDefined();
          expect(typeof statusInfo.label).toBe('string');
          expect(statusInfo.label.length).toBeGreaterThan(0);
          
          // Should have color (hex format)
          expect(statusInfo.color).toBeDefined();
          expect(statusInfo.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
        }),
        { numRuns: 100 }
      );
    });

    it('unknown status returns default display info', () => {
      const statusInfo = getPaymentStatusInfo('unknown_status');
      
      expect(statusInfo.label).toBe('Unknown');
      expect(statusInfo.color).toBeDefined();
    });

    it('amount formatting produces valid currency string', async () => {
      await fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10000000 }), // Amount in paise
          (amount) => {
            const formatted = formatAmount(amount);
            
            // Should be a string
            expect(typeof formatted).toBe('string');
            
            // Should contain currency symbol
            expect(formatted).toContain('₹');
            
            // Should be properly formatted (no NaN or undefined)
            expect(formatted).not.toContain('NaN');
            expect(formatted).not.toContain('undefined');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('invalid amount returns default formatted value', () => {
      expect(formatAmount(null)).toBe('₹0.00');
      expect(formatAmount(undefined)).toBe('₹0.00');
      expect(formatAmount('not a number')).toBe('₹0.00');
    });
  });

  describe('Edge cases', () => {
    it('handles empty storage gracefully', async () => {
      mockStorage = {};
      
      const receipt = await getReceipt('non-existent-id');
      expect(receipt).toBeNull();
      
      const allReceipts = await getAllReceipts();
      expect(allReceipts).toEqual([]);
    });

    it('handles null paymentId lookup', async () => {
      mockStorage = {};
      
      const receipt = await getReceipt(null);
      expect(receipt).toBeNull();
    });

    it('handles undefined paymentId lookup', async () => {
      mockStorage = {};
      
      const receipt = await getReceipt(undefined);
      expect(receipt).toBeNull();
    });

    it('receipts are sorted by timestamp (newest first)', async () => {
      mockStorage = {};
      
      const receipts = [
        { paymentId: 'pay-1', timestamp: '2024-01-01T10:00:00.000Z', amount: 1000 },
        { paymentId: 'pay-2', timestamp: '2024-01-03T10:00:00.000Z', amount: 2000 },
        { paymentId: 'pay-3', timestamp: '2024-01-02T10:00:00.000Z', amount: 3000 },
      ];
      
      for (const receipt of receipts) {
        await storeReceipt(receipt);
      }
      
      const allReceipts = await getAllReceipts();
      
      // Should be sorted newest first
      expect(allReceipts[0].paymentId).toBe('pay-2');
      expect(allReceipts[1].paymentId).toBe('pay-3');
      expect(allReceipts[2].paymentId).toBe('pay-1');
    });

    it('updating existing receipt overwrites old data', async () => {
      mockStorage = {};
      
      const originalReceipt = {
        paymentId: 'pay-123',
        amount: 1000,
        status: 'pending',
      };
      
      await storeReceipt(originalReceipt);
      
      const updatedReceipt = {
        paymentId: 'pay-123',
        amount: 1000,
        status: 'completed',
      };
      
      await storeReceipt(updatedReceipt);
      
      const retrieved = await getReceipt('pay-123');
      expect(retrieved.status).toBe('completed');
      
      const allReceipts = await getAllReceipts();
      expect(allReceipts.length).toBe(1);
    });
  });
});
