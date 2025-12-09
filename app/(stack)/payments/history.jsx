/**
 * Payment History Screen
 * 
 * Displays list of all payment transactions.
 * Requirements: 4.1, 4.2, 11.5
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import TransactionHistory from '../../../src/components/payment/TransactionHistory';
import {
  getTransactionHistory,
  getReceipt,
  formatAmount,
  getPaymentStatusInfo,
} from '../../../src/services/payment/paymentService';
import { colors, typography, spacing, borderRadius } from '../../../src/theme';

export default function PaymentHistoryScreen() {
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState(null);

  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async (pageNum = 1, append = false) => {
    try {
      if (!append) {
        setLoading(true);
      }
      setError(null);

      const response = await getTransactionHistory({
        page: pageNum,
        limit: ITEMS_PER_PAGE,
      });

      if (response.success) {
        const newTransactions = response.transactions || [];
        
        if (append) {
          setTransactions(prev => [...prev, ...newTransactions]);
        } else {
          setTransactions(newTransactions);
        }

        setHasMore(response.pagination?.hasNextPage || false);
        setPage(pageNum);
      } else {
        setError(response.error || 'Failed to load transactions');
      }
    } catch (err) {
      setError('Failed to load payment history');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadTransactions(1, false);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (hasMore && !loading) {
      loadTransactions(page + 1, true);
    }
  }, [hasMore, loading, page]);

  const handleTransactionPress = async (transaction) => {
    // Check if we have a local receipt
    const receipt = await getReceipt(transaction.paymentId);
    
    const statusInfo = getPaymentStatusInfo(transaction.status);
    const formattedDate = new Date(transaction.timestamp).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    Alert.alert(
      'Transaction Details',
      `Transaction ID: ${transaction.id}\n\n` +
      `Payment ID: ${transaction.paymentId}\n\n` +
      `Amount: ${formatAmount(transaction.amount, transaction.currency)}\n\n` +
      `Status: ${statusInfo.label}\n\n` +
      `Method: ${transaction.method || 'Unknown'}\n\n` +
      `Date: ${formattedDate}\n\n` +
      (receipt ? '✓ Receipt stored locally' : ''),
      [
        { text: 'Close' },
        transaction.bookingId && {
          text: 'View Booking',
          onPress: () => router.push(`/(tabs)/bookings`),
        },
      ].filter(Boolean)
    );
  };

  if (loading && transactions.length === 0) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top']}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading transactions...</Text>
      </SafeAreaView>
    );
  }

  if (error && transactions.length === 0) {
    return (
      <SafeAreaView style={styles.centerContainer} edges={['top']}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorTitle}>Unable to Load</Text>
        <Text style={styles.errorMessage}>{error}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        {/* Summary Header */}
        {transactions.length > 0 && (
          <View style={styles.summaryHeader}>
            <Text style={styles.summaryTitle}>
              {transactions.length} Transaction{transactions.length !== 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Transaction List */}
        <TransactionHistory
          transactions={transactions}
          loading={loading}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          onTransactionPress={handleTransactionPress}
          onLoadMore={handleLoadMore}
          hasMore={hasMore}
        />
      </View>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: spacing.sm,
    ...typography.body1,
    color: colors.textSecondary,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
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
  summaryHeader: {
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  summaryTitle: {
    ...typography.body2,
    color: colors.textSecondary,
  },
});
