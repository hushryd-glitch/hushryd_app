/**
 * Payment Screen
 * 
 * Handles payment flow for a booking.
 * Requirements: 4.1, 4.2, 11.1, 11.2
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import PaymentForm from '../../../src/components/payment/PaymentForm';
import {
  initiatePayment,
  verifyPayment,
  storeReceipt,
} from '../../../src/services/payment/paymentService';
import { getBookingById, confirmBooking } from '../../../src/services/booking/bookingService';
import { colors, typography, spacing, borderRadius } from '../../../src/theme';

export default function PaymentScreen() {
  const { bookingId } = useLocalSearchParams();
  const router = useRouter();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  const loadBooking = async () => {
    if (!bookingId) {
      setError({ message: 'Invalid booking ID', canRetry: false });
      setLoading(false);
      return;
    }

    try {
      const response = await getBookingById(bookingId);
      if (response.success && response.booking) {
        setBooking(response.booking);
        setError(null);
      } else {
        setError({
          message: response.error || 'Failed to load booking',
          code: response.code,
          canRetry: true,
        });
      }
    } catch (err) {
      setError({
        message: 'Failed to load booking details',
        canRetry: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentInitiate = async (paymentMethod) => {
    if (!booking) return;

    setPaymentLoading(true);
    setError(null);

    try {
      // Initiate payment with backend
      const paymentResponse = await initiatePayment(
        booking.id,
        booking.totalFare,
        { method: paymentMethod }
      );

      if (!paymentResponse.success) {
        setError({
          message: paymentResponse.error,
          code: paymentResponse.code,
          canRetry: paymentResponse.canRetry,
        });
        setPaymentLoading(false);
        return;
      }

      // If checkout URL is provided, open in browser
      if (paymentResponse.checkoutUrl) {
        const supported = await Linking.canOpenURL(paymentResponse.checkoutUrl);
        if (supported) {
          await Linking.openURL(paymentResponse.checkoutUrl);
          // Payment will be verified via deep link callback
          // For now, show pending state
          Alert.alert(
            'Payment Initiated',
            'Complete the payment in your browser. You will be redirected back once done.',
            [{ text: 'OK' }]
          );
        } else {
          setError({
            message: 'Unable to open payment page',
            canRetry: true,
          });
        }
        setPaymentLoading(false);
        return;
      }

      // If no checkout URL, verify payment directly (for mock/test scenarios)
      if (paymentResponse.paymentId && paymentResponse.orderId) {
        await handlePaymentVerification(
          paymentResponse.paymentId,
          paymentResponse.orderId
        );
      }
    } catch (err) {
      setError({
        message: 'Payment failed. Please try again.',
        canRetry: true,
      });
    } finally {
      setPaymentLoading(false);
    }
  };

  const handlePaymentVerification = async (paymentId, orderId, signature = '') => {
    setPaymentLoading(true);

    try {
      const verifyResponse = await verifyPayment(paymentId, orderId, signature);

      if (!verifyResponse.success) {
        setError({
          message: verifyResponse.error,
          code: verifyResponse.code,
          canRetry: verifyResponse.canRetry,
        });
        setPaymentLoading(false);
        return;
      }

      // Confirm booking with payment ID
      const confirmResponse = await confirmBooking(booking.id, paymentId);

      if (confirmResponse.success) {
        // Store receipt locally
        if (verifyResponse.receipt) {
          await storeReceipt(verifyResponse.receipt);
        }

        Alert.alert(
          'Payment Successful',
          'Your booking has been confirmed!',
          [
            {
              text: 'View Booking',
              onPress: () => router.replace(`/(tabs)/bookings`),
            },
          ]
        );
      } else {
        // Payment succeeded but booking confirmation failed
        Alert.alert(
          'Booking Confirmation Issue',
          'Payment was successful but there was an issue confirming your booking. Please contact support.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (err) {
      setError({
        message: 'Payment verification failed',
        canRetry: true,
      });
    } finally {
      setPaymentLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Payment',
      'Are you sure you want to cancel this payment?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: () => router.back(),
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top']}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading booking details...</Text>
      </SafeAreaView>
    );
  }

  if (!booking && error) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top']}>
        <Text style={styles.errorTitle}>Unable to Load Booking</Text>
        <Text style={styles.errorMessage}>{error.message}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Booking Summary */}
      {booking?.trip && (
        <View style={styles.tripSummary}>
          <Text style={styles.tripRoute}>
            {booking.trip.source?.address || 'Origin'} → {booking.trip.destination?.address || 'Destination'}
          </Text>
          <Text style={styles.tripDetails}>
            {booking.seats} seat(s) • {new Date(booking.trip.departureTime).toLocaleDateString()}
          </Text>
        </View>
      )}

      {/* Payment Form */}
      <PaymentForm
        booking={booking}
        onPaymentInitiate={handlePaymentInitiate}
        onCancel={handleCancel}
        loading={paymentLoading}
        error={error}
      />
    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flexGrow: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.body1,
    color: colors.textSecondary,
    marginTop: spacing.md,
  },
  errorTitle: {
    ...typography.h3,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  errorMessage: {
    ...typography.body2,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  tripSummary: {
    backgroundColor: colors.background,
    padding: spacing.md,
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    borderRadius: borderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tripRoute: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  tripDetails: {
    ...typography.body2,
    color: colors.textSecondary,
  },
});
