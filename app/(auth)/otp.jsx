/**
 * OTP Verification Screen for HushRyd Mobile App
 * 
 * Provides OTP input with auto-advance, clipboard paste, resend functionality,
 * countdown timer, and success animation.
 * Requirements: 2.2, 2.3, 2.5, 2.7, 4.1, 4.2, 6.1
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import OTPInput from '../../src/components/auth/OTPInput';
import { verifyOTP, requestOTP } from '../../src/services/auth/authService';
import { isDemoMode, getDemoRole } from '../../src/services/demo/demoConfig';
import {
  OTP_CONFIG,
  formatOTPError,
  maskPhoneNumber,
} from '../../src/services/auth/otpUtils';
import { useCountdown } from '../../src/utils/countdown';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { spacing } from '../../src/theme/spacing';
import { borderRadius } from '../../src/theme/borderRadius';

export default function OTPScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { phone, devOtp } = params;

  const [otp, setOTP] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remainingAttempts, setRemainingAttempts] = useState(OTP_CONFIG.MAX_ATTEMPTS);
  const [showSuccess, setShowSuccess] = useState(false);
  const [currentDevOtp, setCurrentDevOtp] = useState(devOtp || '');
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoRole, setDemoRole] = useState(null);

  // Check demo mode status
  useEffect(() => {
    const checkDemoMode = async () => {
      const enabled = await isDemoMode();
      const role = await getDemoRole();
      setDemoEnabled(enabled);
      setDemoRole(role);
    };
    checkDemoMode();
  }, []);
  
  // Countdown timer hook
  const { seconds: resendTimer, isComplete: canResend, reset: resetTimer, formatted: timerFormatted } = useCountdown(OTP_CONFIG.RESEND_COOLDOWN);
  
  // Success animation
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  /**
   * Trigger success animation
   */
  const triggerSuccessAnimation = () => {
    setShowSuccess(true);
    
    Animated.parallel([
      Animated.spring(successScale, {
        toValue: 1,
        friction: 4,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  /**
   * Handle OTP verification
   * @param {string} otpValue - OTP to verify
   */
  const handleVerifyOTP = useCallback(async (otpValue) => {
    if (loading) return;
    
    setError('');
    setLoading(true);

    try {
      const response = await verifyOTP(phone, 'phone', otpValue, 'passenger');

      if (response.success) {
        // Show success animation before navigating
        triggerSuccessAnimation();
        
        // Navigate after animation
        setTimeout(() => {
          if (response.isNewUser) {
            router.replace('/profile/setup');
          } else if (response.redirectTo) {
            router.replace(response.redirectTo);
          } else {
            router.replace('/(tabs)');
          }
        }, 800);
      } else {
        // Handle error with remaining attempts
        const newAttempts = remainingAttempts - 1;
        setRemainingAttempts(newAttempts);
        setError(formatOTPError(remainingAttempts));
        setOTP('');

        if (newAttempts <= 0) {
          // Too many attempts, go back to login
          setTimeout(() => {
            router.replace('/(auth)/login');
          }, 2000);
        }
      }
    } catch (err) {
      console.error('OTP verification error:', err);
      setError('Something went wrong. Please try again.');
      setOTP('');
    } finally {
      setLoading(false);
    }
  }, [loading, phone, remainingAttempts, router]);

  /**
   * Handle OTP change
   * @param {string} value - New OTP value
   */
  const handleOTPChange = (value) => {
    setOTP(value);
    setError('');
  };

  /**
   * Handle OTP complete (all digits filled)
   * @param {string} completeOTP - Complete OTP value
   */
  const handleOTPComplete = (completeOTP) => {
    handleVerifyOTP(completeOTP);
  };

  /**
   * Handle resend OTP
   */
  const handleResendOTP = async () => {
    if (!canResend || loading) return;

    setLoading(true);
    setError('');

    try {
      const response = await requestOTP(phone, 'phone');

      if (response.success) {
        // Reset state
        setOTP('');
        setRemainingAttempts(OTP_CONFIG.MAX_ATTEMPTS);
        resetTimer(OTP_CONFIG.RESEND_COOLDOWN);
        // Update dev OTP if available
        if (response.devOtp) {
          setCurrentDevOtp(response.devOtp);
        }
      } else {
        setError(response.message || 'Failed to resend OTP');
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      setError('Failed to resend OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle manual verify button press
   */
  const handleVerifyPress = () => {
    if (otp.length === OTP_CONFIG.LENGTH) {
      handleVerifyOTP(otp);
    }
  };

  const maskedPhone = maskPhoneNumber(phone);

  // Success overlay
  if (showSuccess) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.successContainer}>
          <Animated.View 
            style={[
              styles.successCircle,
              {
                transform: [{ scale: successScale }],
                opacity: successOpacity,
              }
            ]}
          >
            <Text style={styles.successIcon}>✓</Text>
          </Animated.View>
          <Animated.Text 
            style={[
              styles.successText,
              { opacity: successOpacity }
            ]}
          >
            Verified Successfully!
          </Animated.Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Verify OTP</Text>
              <Text style={styles.subtitle}>
                Enter the 6-digit code sent to
              </Text>
              <Text style={styles.phone}>{maskedPhone}</Text>
            </View>

            {/* Demo/Dev OTP Display */}
            {(demoEnabled || currentDevOtp) ? (
              <View style={[
                styles.devOtpContainer,
                demoEnabled && styles.demoOtpContainer
              ]}>
                <Text style={[
                  styles.devOtpLabel,
                  demoEnabled && styles.demoOtpLabel
                ]}>
                  {demoEnabled ? '🔧 Demo Mode' : '🔧 Dev Mode'} - Your OTP:
                </Text>
                <Text style={[
                  styles.devOtpValue,
                  demoEnabled && styles.demoOtpValue
                ]}>
                  {currentDevOtp || '------'}
                </Text>
                {demoEnabled && demoRole && (
                  <Text style={styles.demoRoleText}>
                    Logging in as: {demoRole === 'driver' ? '🚗 Driver' : '👤 Passenger'}
                  </Text>
                )}
              </View>
            ) : null}

            {/* OTP Input */}
            <View style={styles.otpContainer}>
              <OTPInput
                value={otp}
                onChangeOTP={handleOTPChange}
                onComplete={handleOTPComplete}
                error={error}
                disabled={loading || remainingAttempts <= 0}
                autoFocus={true}
              />
            </View>

            {/* Verify Button */}
            <TouchableOpacity
              style={[
                styles.button,
                (loading || otp.length !== OTP_CONFIG.LENGTH) && styles.buttonDisabled,
              ]}
              onPress={handleVerifyPress}
              disabled={loading || otp.length !== OTP_CONFIG.LENGTH}
              accessibilityLabel="Verify OTP"
              accessibilityRole="button"
            >
              {loading ? (
                <ActivityIndicator color={colors.textInverse} />
              ) : (
                <Text style={styles.buttonText}>Verify</Text>
              )}
            </TouchableOpacity>

            {/* Resend Section */}
            <View style={styles.resendContainer}>
              {canResend ? (
                <TouchableOpacity
                  onPress={handleResendOTP}
                  disabled={loading}
                  accessibilityLabel="Resend OTP"
                  accessibilityRole="button"
                  style={styles.resendButton}
                >
                  <Text style={styles.resendText}>
                    Didn't receive the code?{' '}
                    <Text style={styles.resendLink}>Resend OTP</Text>
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.timerContainer}>
                  <Text style={styles.timerLabel}>Resend OTP in</Text>
                  <Text style={styles.timerValue}>{timerFormatted}</Text>
                </View>
              )}
            </View>

            {/* Change Number */}
            <TouchableOpacity
              style={styles.changeNumber}
              onPress={() => router.back()}
              accessibilityLabel="Change phone number"
              accessibilityRole="button"
            >
              <Text style={styles.changeNumberText}>Change phone number</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background, // White background (Req 4.1)
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  subtitle: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  phone: {
    ...typography.body1,
    fontWeight: '600',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  otpContainer: {
    marginBottom: spacing.xl,
  },
  button: {
    backgroundColor: colors.primary, // Orange accent (Req 4.2)
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginBottom: spacing.lg,
    minHeight: 52,
    justifyContent: 'center',
  },
  buttonDisabled: {
    backgroundColor: colors.primaryLight,
    opacity: 0.6,
  },
  buttonText: {
    ...typography.button,
    color: colors.textInverse,
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  resendButton: {
    padding: spacing.sm,
  },
  resendText: {
    ...typography.body2,
    color: colors.textSecondary,
  },
  resendLink: {
    color: colors.primary, // Orange accent (Req 4.2)
    fontWeight: '600',
  },
  timerContainer: {
    alignItems: 'center',
  },
  timerLabel: {
    ...typography.body2,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  timerValue: {
    ...typography.h3,
    color: colors.primary, // Orange accent (Req 4.2)
    fontWeight: '700',
  },
  changeNumber: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  changeNumberText: {
    ...typography.body2,
    color: colors.primary, // Orange accent (Req 4.2)
    fontWeight: '500',
  },
  // Success animation styles
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.success,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  successIcon: {
    fontSize: 48,
    color: colors.textInverse,
    fontWeight: '700',
  },
  successText: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  // Dev OTP display styles
  devOtpContainer: {
    backgroundColor: '#FFF3CD',
    borderWidth: 1,
    borderColor: '#FFECB5',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  devOtpLabel: {
    ...typography.caption,
    color: '#856404',
    marginBottom: spacing.xs,
  },
  devOtpValue: {
    ...typography.h2,
    color: '#856404',
    fontWeight: '700',
    letterSpacing: 4,
  },
  // Demo mode specific styles
  demoOtpContainer: {
    backgroundColor: '#f5f3ff',
    borderColor: '#c4b5fd',
  },
  demoOtpLabel: {
    color: '#5b21b6',
  },
  demoOtpValue: {
    color: '#7c3aed',
  },
  demoRoleText: {
    ...typography.caption,
    color: '#7c3aed',
    marginTop: spacing.sm,
    fontWeight: '500',
  },
});
