/**
 * OTP Input Component for HushRyd Mobile App
 * 
 * Provides 6-digit OTP input with auto-advance, clipboard paste support,
 * and shake animation on error.
 * Requirements: 2.3, 2.4, 2.5, 2.6
 */

import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Platform,
  Animated,
} from 'react-native';
import {
  OTP_CONFIG,
  advanceFocus,
  handleBackspace,
  parseOTPFromClipboard,
  splitOTP,
  joinOTP,
  isOTPComplete,
} from '../../services/auth/otpUtils';
import { colors } from '../../theme/colors';

/**
 * @typedef {Object} OTPInputProps
 * @property {string} value - Current OTP value
 * @property {Function} onChangeOTP - Callback when OTP changes
 * @property {Function} [onComplete] - Callback when all digits are filled
 * @property {string} [error] - Error message to display
 * @property {boolean} [disabled] - Whether input is disabled
 * @property {boolean} [autoFocus] - Whether to auto-focus first input
 */

/**
 * OTP input component with 6 individual digit fields
 * Includes shake animation on error for visual feedback
 * @param {OTPInputProps} props
 */
export default function OTPInput({
  value = '',
  onChangeOTP,
  onComplete,
  error,
  disabled = false,
  autoFocus = true,
}) {
  const [digits, setDigits] = useState(splitOTP(value));
  const inputRefs = useRef([]);
  const shakeAnimation = useRef(new Animated.Value(0)).current;
  const prevError = useRef(error);

  // Sync external value changes
  useEffect(() => {
    setDigits(splitOTP(value));
  }, [value]);

  // Auto-focus first input on mount
  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    }
  }, [autoFocus]);

  // Trigger shake animation when error changes to a new error
  useEffect(() => {
    if (error && error !== prevError.current) {
      triggerShakeAnimation();
    }
    prevError.current = error;
  }, [error]);

  /**
   * Trigger shake animation on error
   * Creates a horizontal shake effect
   */
  const triggerShakeAnimation = () => {
    // Reset to starting position
    shakeAnimation.setValue(0);
    
    // Create shake sequence
    Animated.sequence([
      Animated.timing(shakeAnimation, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: 10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: -10,
        duration: 50,
        useNativeDriver: true,
      }),
      Animated.timing(shakeAnimation, {
        toValue: 0,
        duration: 50,
        useNativeDriver: true,
      }),
    ]).start();
  };

  /**
   * Handle digit input change
   * @param {string} text - Input text
   * @param {number} index - Input field index
   */
  const handleDigitChange = (text, index) => {
    // Handle paste - check if text contains multiple digits
    if (text.length > 1) {
      const pastedOTP = parseOTPFromClipboard(text);
      if (pastedOTP) {
        const newDigits = splitOTP(pastedOTP);
        setDigits(newDigits);
        onChangeOTP(pastedOTP);
        
        // Focus last input or trigger complete
        if (isOTPComplete(newDigits)) {
          inputRefs.current[OTP_CONFIG.LENGTH - 1]?.blur();
          onComplete?.(pastedOTP);
        } else {
          // Focus first empty field
          const emptyIndex = newDigits.findIndex(d => d === '');
          if (emptyIndex !== -1) {
            inputRefs.current[emptyIndex]?.focus();
          }
        }
        return;
      }
    }

    // Handle single digit input
    const digit = text.replace(/[^0-9]/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);
    
    const newOTP = joinOTP(newDigits);
    onChangeOTP(newOTP);

    // Auto-advance focus
    if (digit) {
      const nextPosition = advanceFocus(index, digit);
      if (nextPosition !== -1 && inputRefs.current[nextPosition]) {
        inputRefs.current[nextPosition].focus();
      } else if (isOTPComplete(newDigits)) {
        // All digits filled, trigger complete
        inputRefs.current[index]?.blur();
        onComplete?.(newOTP);
      }
    }
  };

  /**
   * Handle key press for backspace navigation
   * @param {Object} event - Key press event
   * @param {number} index - Input field index
   */
  const handleKeyPress = (event, index) => {
    if (event.nativeEvent.key === 'Backspace') {
      const prevPosition = handleBackspace(index, digits[index]);
      if (prevPosition !== -1 && inputRefs.current[prevPosition]) {
        // Clear current and move to previous
        const newDigits = [...digits];
        newDigits[index] = '';
        setDigits(newDigits);
        onChangeOTP(joinOTP(newDigits));
        inputRefs.current[prevPosition].focus();
      }
    }
  };

  return (
    <View style={styles.container}>
      <Animated.View 
        style={[
          styles.inputRow,
          { transform: [{ translateX: shakeAnimation }] }
        ]}
      >
        {Array.from({ length: OTP_CONFIG.LENGTH }).map((_, index) => (
          <TextInput
            key={index}
            ref={(ref) => (inputRefs.current[index] = ref)}
            style={[
              styles.digitInput,
              digits[index] && styles.digitInputFilled,
              error && styles.digitInputError,
              disabled && styles.digitInputDisabled,
            ]}
            value={digits[index]}
            onChangeText={(text) => handleDigitChange(text, index)}
            onKeyPress={(event) => handleKeyPress(event, index)}
            keyboardType="number-pad"
            maxLength={Platform.OS === 'ios' ? 1 : 6}
            editable={!disabled}
            selectTextOnFocus
            accessibilityLabel={`OTP digit ${index + 1}`}
            accessibilityHint={`Enter digit ${index + 1} of ${OTP_CONFIG.LENGTH}`}
          />
        ))}
      </Animated.View>
      
      {error && (
        <Animated.Text style={styles.errorText}>
          {error}
        </Animated.Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  digitInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.textPrimary,
  },
  digitInputFilled: {
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  digitInputError: {
    borderColor: colors.error,
    backgroundColor: '#FFF5F5',
  },
  digitInputDisabled: {
    backgroundColor: colors.surface,
    opacity: 0.7,
  },
  errorText: {
    color: colors.error,
    fontSize: 14,
    marginTop: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
});
