/**
 * PaymentForm Component
 * 
 * Displays fare breakdown and payment options for booking payment.
 * Requirements: 11.1
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { formatAmount, getPaymentErrorInfo } from '../../services/payment/paymentService';

/**
 * @typedef {Object} PaymentFormProps
 * @property {Object} booking - Booking details
 * @property {number} booking.totalFare - Total fare amount
 * @property {number} booking.platformFee - Platform fee
 * @property {number} booking.seats - Number of seats
 * @property {number} booking.farePerSeat - Fare per seat
 * @property {Function} onPaymentInitiate - Callback when payment is initiated
 * @property {Function} [onCancel] - Callback when payment is cancelled
 * @property {boolean} [loading] - Loading state
 * @property {Object} [error] - Error object with code and message
 */

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI', icon: '📱', description: 'Pay using UPI apps' },
  { id: 'card', label: 'Card', icon: '💳', description: 'Credit/Debit Card' },
  { id: 'netbanking', label: 'Net Banking', icon: '🏦', description: 'Internet Banking' },
  { id: 'wallet', label: 'Wallet', icon: '👛', description: 'Digital Wallets' },
];

/**
 * PaymentForm component for initiating payments
 * @param {PaymentFormProps} props
 */
export default function PaymentForm({
  booking,
  onPaymentInitiate,
  onCancel,
  loading = false,
  error = null,
}) {
  const [selectedMethod, setSelectedMethod] = useState('upi');

  const handlePayment = () => {
    if (!booking || !booking.totalFare) {
      Alert.alert('Error', 'Invalid booking details');
      return;
    }
    onPaymentInitiate(selectedMethod);
  };

  const handleRetry = () => {
    handlePayment();
  };

  const baseFare = (booking?.farePerSeat || 0) * (booking?.seats || 1);
  const platformFee = booking?.platformFee || 0;
  const totalFare = booking?.totalFare || baseFare + platformFee;

  // Convert to paise for display formatting
  const totalInPaise = totalFare * 100;

  return (
    <View style={styles.container}>
      {/* Fare Breakdown */}
      <View style={styles.fareSection}>
        <Text style={styles.sectionTitle}>Fare Breakdown</Text>
        
        <View style={styles.fareRow}>
          <Text style={styles.fareLabel}>
            Base fare ({booking?.seats || 1} × ₹{booking?.farePerSeat || 0})
          </Text>
          <Text style={styles.fareValue}>₹{baseFare}</Text>
        </View>

        {platformFee > 0 && (
          <View style={styles.fareRow}>
            <Text style={styles.fareLabel}>Platform fee</Text>
            <Text style={styles.fareValue}>₹{platformFee}</Text>
          </View>
        )}

        <View style={styles.divider} />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalValue}>{formatAmount(totalInPaise)}</Text>
        </View>
      </View>

      {/* Payment Methods */}
      <View style={styles.methodsSection}>
        <Text style={styles.sectionTitle}>Payment Method</Text>
        
        {PAYMENT_METHODS.map((method) => (
          <TouchableOpacity
            key={method.id}
            style={[
              styles.methodCard,
              selectedMethod === method.id && styles.methodCardSelected,
            ]}
            onPress={() => setSelectedMethod(method.id)}
            disabled={loading}
            accessibilityLabel={`Select ${method.label} payment method`}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedMethod === method.id }}
          >
            <Text style={styles.methodIcon}>{method.icon}</Text>
            <View style={styles.methodInfo}>
              <Text style={styles.methodLabel}>{method.label}</Text>
              <Text style={styles.methodDescription}>{method.description}</Text>
            </View>
            <View style={[
              styles.radioOuter,
              selectedMethod === method.id && styles.radioOuterSelected,
            ]}>
              {selectedMethod === method.id && <View style={styles.radioInner} />}
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            {error.message || getPaymentErrorInfo(error.code).message}
          </Text>
          {error.canRetry !== false && (
            <TouchableOpacity
              style={styles.retryButton}
              onPress={handleRetry}
              accessibilityLabel="Retry payment"
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.payButton, loading && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={loading}
          accessibilityLabel={`Pay ${formatAmount(totalInPaise)}`}
          accessibilityRole="button"
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.payButtonText}>
              Pay {formatAmount(totalInPaise)}
            </Text>
          )}
        </TouchableOpacity>

        {onCancel && (
          <TouchableOpacity
            style={styles.cancelButton}
            onPress={onCancel}
            disabled={loading}
            accessibilityLabel="Cancel payment"
            accessibilityRole="button"
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.secureNote}>
        🔒 Secured by Razorpay. Your payment information is encrypted.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  fareSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  fareLabel: {
    fontSize: 14,
    color: '#666',
  },
  fareValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#007AFF',
  },
  methodsSection: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 8,
    backgroundColor: '#fff',
  },
  methodCardSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  methodIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  methodInfo: {
    flex: 1,
  },
  methodLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  methodDescription: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioOuterSelected: {
    borderColor: '#007AFF',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#007AFF',
  },
  errorContainer: {
    backgroundColor: '#FEE2E2',
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  errorText: {
    flex: 1,
    color: '#DC2626',
    fontSize: 14,
  },
  retryButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginLeft: 12,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  actions: {
    paddingHorizontal: 16,
    marginTop: 8,
  },
  payButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  payButtonDisabled: {
    backgroundColor: '#A0C4FF',
  },
  payButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  secureNote: {
    textAlign: 'center',
    color: '#666',
    fontSize: 12,
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 16,
  },
});
