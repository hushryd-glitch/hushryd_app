/**
 * TransactionHistory Component
 * 
 * Displays list of payment transactions with status and receipts.
 * Uses virtualized FlatList for optimal performance.
 * Requirements: 11.5, 12.2
 */

import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {
  formatAmount,
  getPaymentStatusInfo,
} from '../../services/payment/paymentService';
import {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
} from '../../utils/listUtils';

/**
 * @typedef {Object} Transaction
 * @property {string} id - Transaction ID
 * @property {string} paymentId - Payment ID
 * @property {string} bookingId - Associated booking ID
 * @property {number} amount - Transaction amount in paise
 * @property {string} currency - Currency code
 * @property {'pending'|'completed'|'failed'|'refunded'} status - Transaction status
 * @property {string} method - Payment method
 * @property {string} timestamp - Transaction timestamp
 * @property {string} [description] - Transaction description
 */

/**
 * @typedef {Object} TransactionHistoryProps
 * @property {Transaction[]} transactions - Array of transactions
 * @property {boolean} [loading] - Loading state
 * @property {boolean} [refreshing] - Refreshing state
 * @property {Function} [onRefresh] - Callback for pull-to-refresh
 * @property {Function} [onTransactionPress] - Callback when transaction is pressed
 * @property {Function} [onLoadMore] - Callback for loading more transactions
 * @property {boolean} [hasMore] - Whether more transactions are available
 */

/**
 * Single transaction item component
 */
const TransactionItem = ({ transaction, onPress }) => {
  const statusInfo = getPaymentStatusInfo(transaction.status);
  const formattedDate = new Date(transaction.timestamp).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = new Date(transaction.timestamp).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <TouchableOpacity
      style={styles.transactionItem}
      onPress={() => onPress?.(transaction)}
      accessibilityLabel={`Transaction ${transaction.id}, ${formatAmount(transaction.amount)}, ${statusInfo.label}`}
      accessibilityRole="button"
    >
      <View style={styles.transactionLeft}>
        <View style={styles.methodIcon}>
          <Text style={styles.methodIconText}>
            {getMethodIcon(transaction.method)}
          </Text>
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionDescription} numberOfLines={1}>
            {transaction.description || `Payment #${transaction.paymentId?.slice(-6).toUpperCase()}`}
          </Text>
          <Text style={styles.transactionDate}>
            {formattedDate} at {formattedTime}
          </Text>
          <Text style={styles.transactionMethod}>
            {formatMethodName(transaction.method)}
          </Text>
        </View>
      </View>
      <View style={styles.transactionRight}>
        <Text style={styles.transactionAmount}>
          {formatAmount(transaction.amount, transaction.currency)}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.color + '20' }]}>
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {statusInfo.label}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

/**
 * Get icon for payment method
 */
const getMethodIcon = (method) => {
  const icons = {
    upi: '📱',
    card: '💳',
    netbanking: '🏦',
    wallet: '👛',
  };
  return icons[method?.toLowerCase()] || '💰';
};

/**
 * Format payment method name for display
 */
const formatMethodName = (method) => {
  const names = {
    upi: 'UPI',
    card: 'Card',
    netbanking: 'Net Banking',
    wallet: 'Wallet',
  };
  return names[method?.toLowerCase()] || method || 'Unknown';
};

// Pre-computed layout function for virtualization optimization
const getItemLayout = createGetItemLayout(ITEM_HEIGHTS.TRANSACTION_ITEM, 12); // 12px separator
const keyExtractor = createKeyExtractor('id');

/**
 * Empty state component
 */
const EmptyState = () => (
  <View style={styles.emptyContainer}>
    <Text style={styles.emptyIcon}>📋</Text>
    <Text style={styles.emptyTitle}>No Transactions</Text>
    <Text style={styles.emptyMessage}>
      Your payment history will appear here once you make a booking.
    </Text>
  </View>
);

/**
 * TransactionHistory component
 * @param {TransactionHistoryProps} props
 */
export default function TransactionHistory({
  transactions = [],
  loading = false,
  refreshing = false,
  onRefresh,
  onTransactionPress,
  onLoadMore,
  hasMore = false,
}) {
  const renderItem = useCallback(({ item }) => (
    <TransactionItem
      transaction={item}
      onPress={onTransactionPress}
    />
  ), [onTransactionPress]);

  const renderFooter = useCallback(() => {
    if (!hasMore) return null;
    return (
      <TouchableOpacity
        style={styles.loadMoreButton}
        onPress={onLoadMore}
        accessibilityLabel="Load more transactions"
      >
        <Text style={styles.loadMoreText}>Load More</Text>
      </TouchableOpacity>
    );
  }, [hasMore, onLoadMore]);

  const renderSeparator = useCallback(() => <View style={styles.separator} />, []);

  if (!loading && transactions.length === 0) {
    return <EmptyState />;
  }

  return (
    <FlatList
      data={transactions}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={styles.listContainer}
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#007AFF']}
            tintColor="#007AFF"
          />
        ) : undefined
      }
      ListFooterComponent={renderFooter}
      ItemSeparatorComponent={renderSeparator}
      showsVerticalScrollIndicator={false}
      // Virtualization optimizations (Requirements: 12.2)
      getItemLayout={getItemLayout}
      {...FLATLIST_OPTIMIZATION_PROPS}
    />
  );
}

const styles = StyleSheet.create({
  listContainer: {
    padding: 16,
    flexGrow: 1,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  methodIconText: {
    fontSize: 20,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionDescription: {
    fontSize: 15,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  transactionDate: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  transactionMethod: {
    fontSize: 12,
    color: '#999',
  },
  transactionRight: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  separator: {
    height: 12,
  },
  loadMoreButton: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  loadMoreText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});
