/**
 * List Utilities
 * 
 * Provides utilities for optimized FlatList rendering with virtualization.
 * Requirements: 12.2
 */

/**
 * Standard item heights for different list types
 * Used with getItemLayout for optimized scrolling
 */
export const ITEM_HEIGHTS = {
  RIDE_CARD: 220,
  BOOKING_CARD: 280,
  TRIP_CARD: 200,
  TRANSACTION_ITEM: 100,
  NOTIFICATION_ITEM: 80,
  CONTACT_ITEM: 72,
  DEFAULT: 100,
};

/**
 * Creates a getItemLayout function for FlatList with fixed-height items
 * This enables optimized scrolling by pre-calculating item positions
 * 
 * @param {number} itemHeight - Height of each item in the list
 * @param {number} [separatorHeight=0] - Height of separator between items
 * @returns {Function} getItemLayout function for FlatList
 * 
 * @example
 * <FlatList
 *   data={items}
 *   getItemLayout={createGetItemLayout(ITEM_HEIGHTS.RIDE_CARD)}
 *   ...
 * />
 */
export function createGetItemLayout(itemHeight, separatorHeight = 0) {
  const totalItemHeight = itemHeight + separatorHeight;
  
  return (data, index) => ({
    length: itemHeight,
    offset: totalItemHeight * index,
    index,
  });
}

/**
 * Creates a getItemLayout function for lists with header
 * 
 * @param {number} itemHeight - Height of each item
 * @param {number} headerHeight - Height of the list header
 * @param {number} [separatorHeight=0] - Height of separator between items
 * @returns {Function} getItemLayout function for FlatList
 */
export function createGetItemLayoutWithHeader(itemHeight, headerHeight, separatorHeight = 0) {
  const totalItemHeight = itemHeight + separatorHeight;
  
  return (data, index) => ({
    length: itemHeight,
    offset: headerHeight + (totalItemHeight * index),
    index,
  });
}

/**
 * Creates a stable keyExtractor function
 * Falls back to index if no id is found
 * 
 * @param {string} [idField='id'] - Field name to use as key
 * @returns {Function} keyExtractor function for FlatList
 */
export function createKeyExtractor(idField = 'id') {
  return (item, index) => {
    if (item[idField]) return String(item[idField]);
    if (item._id) return String(item._id);
    return String(index);
  };
}

/**
 * Default FlatList optimization props
 * Apply these to any FlatList for better performance
 */
export const FLATLIST_OPTIMIZATION_PROPS = {
  // Remove items that are far from viewport
  removeClippedSubviews: true,
  // Initial batch size
  initialNumToRender: 10,
  // Max items to render per batch
  maxToRenderPerBatch: 10,
  // How many items to keep in memory
  windowSize: 5,
  // Update cell batch size
  updateCellsBatchingPeriod: 50,
};

/**
 * Creates optimized FlatList props for a specific item height
 * 
 * @param {number} itemHeight - Height of each item
 * @param {Object} [options] - Additional options
 * @param {number} [options.separatorHeight=0] - Height of separator
 * @param {string} [options.idField='id'] - Field to use as key
 * @returns {Object} Props to spread on FlatList
 * 
 * @example
 * <FlatList
 *   data={rides}
 *   {...getOptimizedListProps(ITEM_HEIGHTS.RIDE_CARD)}
 *   renderItem={renderItem}
 * />
 */
export function getOptimizedListProps(itemHeight, options = {}) {
  const { separatorHeight = 0, idField = 'id' } = options;
  
  return {
    ...FLATLIST_OPTIMIZATION_PROPS,
    getItemLayout: createGetItemLayout(itemHeight, separatorHeight),
    keyExtractor: createKeyExtractor(idField),
  };
}

/**
 * Memoization helper for renderItem functions
 * Wraps a render function to prevent unnecessary re-renders
 * 
 * @param {Function} renderFn - The render function to memoize
 * @returns {Function} Memoized render function
 */
export function createMemoizedRenderItem(renderFn) {
  const cache = new Map();
  
  return ({ item, index }) => {
    const key = item.id || item._id || index;
    
    if (!cache.has(key)) {
      cache.set(key, renderFn({ item, index }));
    }
    
    return cache.get(key);
  };
}

/**
 * Calculate visible items for a given scroll position
 * Useful for analytics or lazy loading
 * 
 * @param {number} scrollOffset - Current scroll position
 * @param {number} viewportHeight - Height of the visible area
 * @param {number} itemHeight - Height of each item
 * @param {number} totalItems - Total number of items
 * @returns {Object} First and last visible item indices
 */
export function getVisibleItems(scrollOffset, viewportHeight, itemHeight, totalItems) {
  const firstVisible = Math.floor(scrollOffset / itemHeight);
  const lastVisible = Math.min(
    Math.ceil((scrollOffset + viewportHeight) / itemHeight),
    totalItems - 1
  );
  
  return {
    firstVisible: Math.max(0, firstVisible),
    lastVisible: Math.max(0, lastVisible),
    visibleCount: lastVisible - firstVisible + 1,
  };
}

export default {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createGetItemLayoutWithHeader,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
  getOptimizedListProps,
  createMemoizedRenderItem,
  getVisibleItems,
};
