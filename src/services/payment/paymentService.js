/**
 * Payment Service for HushRyd Mobile App
 * 
 * Implements payment initiation, verification, and receipt storage.
 * Uses web-based checkout for Expo compatibility.
 * Requirements: 11.1, 11.2, 11.3, 11.4, 11.5
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { get, post } from '../api';

// Storage keys
const STORAGE_KEYS = {
  PAYMENT_RECEIPTS: 'hushryd_payment_receipts',
  PAYMENT_HISTORY: 'hushryd_payment_history',
};

/**
 * @typedef {Object} PaymentReceipt
 * @property {string} paymentId - Unique payment ID
 * @property {string} bookingId - Associated booking ID
 * @property {number} amount - Payment amount
 * @property {string} currency - Currency code (INR)
 * @property {'pending'|'completed'|'failed'|'refunded'} status - Payment status
 * @property {string} method - Payment method used
 * @property {string} timestamp - Payment timestamp
 * @property {Object} [metadata] - Additional payment metadata
 */

/**
 * @typedef {Object} PaymentResponse
 * @property {boolean} success - Request success status
 * @property {string} [orderId] - Razorpay order ID
 * @property {string} [paymentId] - Payment transaction ID
 * @property {number} [amount] - Amount in paise
 * @property {string} [currency] - Currency code
 * @property {string} [checkoutUrl] - Web checkout URL
 * @property {string} [error] - Error message if failed
 * @property {string} [code] - Error code if failed
 * @property {boolean} [canRetry] - Whether payment can be retried
 */

/**
 * @typedef {Object} Transaction
 * @property {string} id - Transaction ID
 * @property {string} paymentId - Payment ID
 * @property {string} bookingId - Associated booking ID
 * @property {number} amount - Transaction amount
 * @property {string} currency - Currency code
 * @property {'pending'|'completed'|'failed'|'refunded'} status - Transaction status
 * @property {string} method - Payment method
 * @property {string} timestamp - Transaction timestamp
 * @property {string} [description] - Transaction description
 */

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

/**
 * Initiate payment for a booking
 * @param {string} bookingId - Booking ID to pay for
 * @param {number} amount - Amount to pay
 * @param {Object} [options] - Additional options
 * @param {string} [options.method] - Preferred payment method
 * @returns {Promise<PaymentResponse>}
 * 
 * Requirements: 11.1, 11.2
 */
export const initiatePayment = async (bookingId, amount, options = {}) => {
  if (!bookingId) {
    return {
      success: false,
      error: 'Booking ID is required',
      code: 'INVALID_BOOKING',
      canRetry: false,
    };
  }

  if (!amount || amount <= 0) {
    return {
      success: false,
      error: 'Valid amount is required',
      code: 'INVALID_AMOUNT',
      canRetry: false,
    };
  }

  try {
    const response = await post('/api/payments/initiate', {
      bookingId,
      amount,
      currency: 'INR',
      method: options.method,
    });

    if (!response.success) {
      const errorConfig = PAYMENT_ERROR_CONFIG[response.code] || PAYMENT_ERROR_CONFIG.SERVER_ERROR;
      return {
        success: false,
        error: response.error || errorConfig.message,
        code: response.code || 'PAYMENT_FAILED',
        canRetry: errorConfig.canRetry,
      };
    }

    return {
      success: true,
      orderId: response.data?.orderId,
      paymentId: response.data?.paymentId,
      amount: response.data?.amount,
      currency: response.data?.currency || 'INR',
      checkoutUrl: response.data?.checkoutUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to initiate payment',
      code: 'NETWORK_ERROR',
      canRetry: true,
    };
  }
};

/**
 * Verify payment after completion
 * @param {string} paymentId - Payment ID to verify
 * @param {string} orderId - Order ID from payment gateway
 * @param {string} [signature] - Payment signature for verification
 * @returns {Promise<PaymentResponse>}
 * 
 * Requirements: 11.2
 */
export const verifyPayment = async (paymentId, orderId, signature = '') => {
  if (!paymentId) {
    return {
      success: false,
      error: 'Payment ID is required',
      code: 'INVALID_PAYMENT_ID',
      canRetry: false,
    };
  }

  if (!orderId) {
    return {
      success: false,
      error: 'Order ID is required',
      code: 'INVALID_ORDER_ID',
      canRetry: false,
    };
  }

  try {
    const response = await post('/api/payments/verify', {
      paymentId,
      orderId,
      signature,
    });

    if (!response.success) {
      const errorConfig = PAYMENT_ERROR_CONFIG[response.code] || PAYMENT_ERROR_CONFIG.PAYMENT_FAILED;
      return {
        success: false,
        error: response.error || errorConfig.message,
        code: response.code || 'VERIFICATION_FAILED',
        canRetry: errorConfig.canRetry,
      };
    }

    // Store receipt locally on successful verification
    if (response.data?.receipt) {
      await storeReceipt(response.data.receipt);
    }

    return {
      success: true,
      paymentId: response.data?.paymentId,
      status: response.data?.status,
      receipt: response.data?.receipt,
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to verify payment',
      code: 'NETWORK_ERROR',
      canRetry: true,
    };
  }
};

/**
 * Store payment receipt locally
 * @param {PaymentReceipt} receipt - Receipt to store
 * @returns {Promise<boolean>} Success status
 * 
 * Requirements: 11.3
 */
export const storeReceipt = async (receipt) => {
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
    console.error('Error storing receipt:', error);
    return false;
  }
};

/**
 * Get stored receipt by payment ID
 * @param {string} paymentId - Payment ID
 * @returns {Promise<PaymentReceipt|null>}
 * 
 * Requirements: 11.3
 */
export const getReceipt = async (paymentId) => {
  try {
    if (!paymentId) return null;

    const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    if (!data) return null;

    const receipts = JSON.parse(data);
    return receipts[paymentId] || null;
  } catch (error) {
    console.error('Error getting receipt:', error);
    return null;
  }
};

/**
 * Get all stored receipts
 * @returns {Promise<PaymentReceipt[]>}
 */
export const getAllReceipts = async () => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    if (!data) return [];

    const receipts = JSON.parse(data);
    return Object.values(receipts).sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  } catch (error) {
    console.error('Error getting receipts:', error);
    return [];
  }
};

/**
 * Get payment error message with retry info
 * @param {string} errorCode - Error code
 * @returns {{ message: string, canRetry: boolean }}
 * 
 * Requirements: 11.4
 */
export const getPaymentErrorInfo = (errorCode) => {
  return PAYMENT_ERROR_CONFIG[errorCode] || {
    message: 'An unexpected error occurred. Please try again.',
    canRetry: true,
  };
};

/**
 * Check if a payment error is retryable
 * @param {string} errorCode - Error code
 * @returns {boolean}
 * 
 * Requirements: 11.4
 */
export const isRetryableError = (errorCode) => {
  const config = PAYMENT_ERROR_CONFIG[errorCode];
  return config ? config.canRetry : true;
};

/**
 * Get transaction history from server
 * @param {Object} [params] - Query parameters
 * @param {number} [params.page=1] - Page number
 * @param {number} [params.limit=20] - Items per page
 * @returns {Promise<{ success: boolean, transactions?: Transaction[], pagination?: Object, error?: string }>}
 * 
 * Requirements: 11.5
 */
export const getTransactionHistory = async (params = {}) => {
  try {
    const queryParams = {
      page: params.page || 1,
      limit: params.limit || 20,
    };

    const response = await get('/api/payments/history', queryParams);

    if (!response.success) {
      return {
        success: false,
        error: response.error || 'Failed to get transaction history',
        code: response.code,
      };
    }

    const transactions = (response.data?.transactions || []).map(transformTransaction);

    return {
      success: true,
      transactions,
      pagination: response.data?.pagination || {
        page: queryParams.page,
        limit: queryParams.limit,
        total: transactions.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to get transaction history',
      code: 'NETWORK_ERROR',
    };
  }
};

/**
 * Get transaction by ID
 * @param {string} transactionId - Transaction ID
 * @returns {Promise<{ success: boolean, transaction?: Transaction, error?: string }>}
 */
export const getTransactionById = async (transactionId) => {
  if (!transactionId) {
    return {
      success: false,
      error: 'Transaction ID is required',
      code: 'INVALID_TRANSACTION_ID',
    };
  }

  try {
    const response = await get(`/api/payments/transactions/${transactionId}`);

    if (!response.success) {
      return {
        success: false,
        error: response.error || 'Transaction not found',
        code: response.code,
      };
    }

    return {
      success: true,
      transaction: transformTransaction(response.data?.transaction),
    };
  } catch (error) {
    return {
      success: false,
      error: 'Failed to get transaction',
      code: 'NETWORK_ERROR',
    };
  }
};

/**
 * Transform API transaction response to app format
 * @param {Object} transaction - Raw transaction from API
 * @returns {Transaction}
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
 * @param {Object} transaction - Transaction object
 * @returns {string}
 */
const generateTransactionDescription = (transaction) => {
  if (transaction.bookingId) {
    return `Payment for booking #${transaction.bookingId.slice(-6).toUpperCase()}`;
  }
  return 'Payment transaction';
};

/**
 * Format amount for display
 * @param {number} amount - Amount in smallest currency unit (paise)
 * @param {string} [currency='INR'] - Currency code
 * @returns {string} Formatted amount string
 */
export const formatAmount = (amount, currency = 'INR') => {
  if (typeof amount !== 'number') return '₹0.00';
  
  const rupees = amount / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
  }).format(rupees);
};

/**
 * Get payment status display info
 * @param {string} status - Payment status
 * @returns {{ label: string, color: string }}
 */
export const getPaymentStatusInfo = (status) => {
  const statusMap = {
    pending: { label: 'Pending', color: '#F59E0B' },
    completed: { label: 'Completed', color: '#10B981' },
    failed: { label: 'Failed', color: '#EF4444' },
    refunded: { label: 'Refunded', color: '#6B7280' },
  };

  return statusMap[status] || { label: 'Unknown', color: '#6B7280' };
};

/**
 * Clear all stored receipts (for logout)
 * @returns {Promise<boolean>}
 */
export const clearReceipts = async () => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.PAYMENT_RECEIPTS);
    return true;
  } catch (error) {
    console.error('Error clearing receipts:', error);
    return false;
  }
};

export default {
  initiatePayment,
  verifyPayment,
  storeReceipt,
  getReceipt,
  getAllReceipts,
  getPaymentErrorInfo,
  isRetryableError,
  getTransactionHistory,
  getTransactionById,
  formatAmount,
  getPaymentStatusInfo,
  clearReceipts,
  STORAGE_KEYS,
};
