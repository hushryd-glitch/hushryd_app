/**
 * FareBreakdown Component
 * 
 * Displays detailed fare breakdown for a booking.
 * Requirements: 3.4
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * @typedef {Object} FareBreakdownProps
 * @property {number} farePerSeat - Fare per seat
 * @property {number} seats - Number of seats
 * @property {number} [platformFee] - Platform fee
 * @property {number} [discount] - Discount amount
 * @property {string} [discountCode] - Applied discount code
 */

/**
 * FareBreakdown component showing itemized fare details
 * @param {FareBreakdownProps} props
 */
export default function FareBreakdown({
  farePerSeat,
  seats,
  platformFee = 0,
  discount = 0,
  discountCode,
}) {
  const baseFare = farePerSeat * seats;
  const totalFare = baseFare + platformFee - discount;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Fare Breakdown</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Base fare ({seats} × ₹{farePerSeat})</Text>
        <Text style={styles.value}>₹{baseFare}</Text>
      </View>

      {platformFee > 0 && (
        <View style={styles.row}>
          <Text style={styles.label}>Platform fee</Text>
          <Text style={styles.value}>₹{platformFee}</Text>
        </View>
      )}

      {discount > 0 && (
        <View style={styles.row}>
          <Text style={styles.discountLabel}>
            Discount {discountCode ? `(${discountCode})` : ''}
          </Text>
          <Text style={styles.discountValue}>-₹{discount}</Text>
        </View>
      )}

      <View style={styles.divider} />

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total Amount</Text>
        <Text style={styles.totalValue}>₹{totalFare}</Text>
      </View>

      <Text style={styles.note}>
        * Inclusive of all taxes and fees
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    color: '#666',
  },
  value: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  discountLabel: {
    fontSize: 14,
    color: '#28a745',
  },
  discountValue: {
    fontSize: 14,
    color: '#28a745',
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
  note: {
    fontSize: 12,
    color: '#999',
    marginTop: 12,
    fontStyle: 'italic',
  },
});
