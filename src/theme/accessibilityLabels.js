/**
 * Accessibility Labels Utilities
 * 
 * Provides utilities for generating and validating accessibility labels
 * for interactive components.
 * Requirements: 12.5
 */

/**
 * Check if an accessibility label is valid (non-empty string)
 * @param {string} label - The accessibility label to validate
 * @returns {boolean} True if the label is valid
 */
const isValidAccessibilityLabel = (label) => {
  return typeof label === 'string' && label.trim().length > 0;
};

/**
 * Generate accessibility props for a button
 * @param {Object} options - Options for the button
 * @param {string} options.label - The accessibility label
 * @param {string} [options.hint] - Optional hint for screen readers
 * @param {boolean} [options.disabled] - Whether the button is disabled
 * @returns {Object} Accessibility props to spread on the component
 */
const getButtonAccessibilityProps = ({ label, hint, disabled = false }) => {
  const props = {
    accessible: true,
    accessibilityRole: 'button',
    accessibilityLabel: label,
    accessibilityState: { disabled },
  };
  
  if (hint) {
    props.accessibilityHint = hint;
  }
  
  return props;
};

/**
 * Generate accessibility props for a text input
 * @param {Object} options - Options for the input
 * @param {string} options.label - The accessibility label
 * @param {string} [options.hint] - Optional hint for screen readers
 * @param {string} [options.value] - Current value of the input
 * @param {boolean} [options.required] - Whether the input is required
 * @param {boolean} [options.invalid] - Whether the input has an error
 * @returns {Object} Accessibility props to spread on the component
 */
const getInputAccessibilityProps = ({ label, hint, value, required = false, invalid = false }) => {
  const props = {
    accessible: true,
    accessibilityLabel: label,
    accessibilityState: {},
  };
  
  if (hint) {
    props.accessibilityHint = hint;
  }
  
  if (value !== undefined) {
    props.accessibilityValue = { text: value };
  }
  
  if (required) {
    props.accessibilityState.required = true;
  }
  
  if (invalid) {
    props.accessibilityState.invalid = true;
  }
  
  return props;
};

/**
 * Generate accessibility props for an image
 * @param {Object} options - Options for the image
 * @param {string} options.label - The accessibility label describing the image
 * @param {boolean} [options.decorative] - Whether the image is decorative (no label needed)
 * @returns {Object} Accessibility props to spread on the component
 */
const getImageAccessibilityProps = ({ label, decorative = false }) => {
  if (decorative) {
    return {
      accessible: false,
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    };
  }
  
  return {
    accessible: true,
    accessibilityRole: 'image',
    accessibilityLabel: label,
  };
};

/**
 * Generate accessibility props for a link
 * @param {Object} options - Options for the link
 * @param {string} options.label - The accessibility label
 * @param {string} [options.hint] - Optional hint for screen readers
 * @returns {Object} Accessibility props to spread on the component
 */
const getLinkAccessibilityProps = ({ label, hint }) => {
  const props = {
    accessible: true,
    accessibilityRole: 'link',
    accessibilityLabel: label,
  };
  
  if (hint) {
    props.accessibilityHint = hint;
  }
  
  return props;
};

/**
 * Generate accessibility props for a checkbox or switch
 * @param {Object} options - Options for the checkbox/switch
 * @param {string} options.label - The accessibility label
 * @param {boolean} options.checked - Whether the checkbox is checked
 * @param {boolean} [options.disabled] - Whether the checkbox is disabled
 * @returns {Object} Accessibility props to spread on the component
 */
const getCheckboxAccessibilityProps = ({ label, checked, disabled = false }) => {
  return {
    accessible: true,
    accessibilityRole: 'checkbox',
    accessibilityLabel: label,
    accessibilityState: {
      checked,
      disabled,
    },
  };
};

/**
 * Generate accessibility props for a header/heading
 * @param {Object} options - Options for the header
 * @param {string} options.label - The accessibility label
 * @param {number} [options.level] - Heading level (1-6)
 * @returns {Object} Accessibility props to spread on the component
 */
const getHeaderAccessibilityProps = ({ label, level = 1 }) => {
  return {
    accessible: true,
    accessibilityRole: 'header',
    accessibilityLabel: label,
  };
};

/**
 * Generate accessibility props for an alert/notification
 * @param {Object} options - Options for the alert
 * @param {string} options.label - The accessibility label
 * @returns {Object} Accessibility props to spread on the component
 */
const getAlertAccessibilityProps = ({ label }) => {
  return {
    accessible: true,
    accessibilityRole: 'alert',
    accessibilityLabel: label,
    accessibilityLiveRegion: 'assertive',
  };
};

/**
 * Common accessibility labels for the app
 */
const commonLabels = {
  // Navigation
  backButton: 'Go back',
  closeButton: 'Close',
  menuButton: 'Open menu',
  searchButton: 'Search',
  
  // Actions
  submitButton: 'Submit',
  cancelButton: 'Cancel',
  confirmButton: 'Confirm',
  deleteButton: 'Delete',
  editButton: 'Edit',
  saveButton: 'Save',
  refreshButton: 'Refresh',
  
  // Auth
  loginButton: 'Log in',
  logoutButton: 'Log out',
  signUpButton: 'Sign up',
  
  // Booking
  bookRideButton: 'Book this ride',
  cancelBookingButton: 'Cancel booking',
  viewDetailsButton: 'View details',
  
  // SOS
  sosButton: 'Emergency SOS',
  
  // Profile
  editProfileButton: 'Edit profile',
  uploadPhotoButton: 'Upload photo',
  
  // Inputs
  phoneInput: 'Phone number',
  emailInput: 'Email address',
  passwordInput: 'Password',
  searchInput: 'Search',
  
  // Status
  loadingIndicator: 'Loading',
  errorMessage: 'Error',
  successMessage: 'Success',
};

module.exports = {
  isValidAccessibilityLabel,
  getButtonAccessibilityProps,
  getInputAccessibilityProps,
  getImageAccessibilityProps,
  getLinkAccessibilityProps,
  getCheckboxAccessibilityProps,
  getHeaderAccessibilityProps,
  getAlertAccessibilityProps,
  commonLabels,
};
