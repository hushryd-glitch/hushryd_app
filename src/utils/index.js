/**
 * Utils Exports
 */

export {
  ITEM_HEIGHTS,
  createGetItemLayout,
  createGetItemLayoutWithHeader,
  createKeyExtractor,
  FLATLIST_OPTIMIZATION_PROPS,
  getOptimizedListProps,
  createMemoizedRenderItem,
  getVisibleItems,
} from './listUtils';

export {
  scale,
  verticalScale,
  moderateScale,
  getScreenCategory,
  isSmallScreen,
  isLargeScreen,
  getScreenDimensions,
  getMaxContentWidth,
  getCenteringPadding,
  getResponsiveFontSize,
  RESPONSIVE_CONSTANTS,
} from './responsive';

export {
  validatePhoneNumber,
  formatPhoneNumber,
  cleanPhoneNumber,
  getPhoneValidationError,
} from './validation';

export {
  getUserRole,
  isDriver,
  isPassenger,
} from './userRoleUtils';
