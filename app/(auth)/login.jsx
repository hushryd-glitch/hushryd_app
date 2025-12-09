/**
 * Login Screen for HushRyd Mobile App
 * 
 * Provides phone number input for OTP-based authentication.
 * Features:
 * - White background with orange accents
 * - Loading state during OTP request
 * - New Button and Input components from design system
 * - Demo mode toggle and role selection
 * 
 * Requirements: 2.1, 2.2, 4.1, 4.2, 5.1, 5.2, 6.1
 */

import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import PhoneInput from '../../src/components/auth/PhoneInput';
import Button from '../../src/components/ui/Button';
import { requestOTP } from '../../src/services/auth/authService';
import { isDemoMode, setDemoMode, getDemoRole, setDemoRole } from '../../src/services/demo/demoConfig';
import { colors } from '../../src/theme/colors';
import { typography } from '../../src/theme/typography';
import { spacing } from '../../src/theme/spacing';
import { borderRadius } from '../../src/theme/borderRadius';
import { getPhoneValidationError } from '../../src/utils/validation';

export default function LoginScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Demo mode state
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoRole, setDemoRoleState] = useState('passenger');

  // Load demo mode state on mount
  useEffect(() => {
    const loadDemoState = async () => {
      const enabled = await isDemoMode();
      const role = await getDemoRole();
      setDemoEnabled(enabled);
      if (role) setDemoRoleState(role);
    };
    loadDemoState();
  }, []);

  /**
   * Handle demo mode toggle
   */
  const handleDemoToggle = async (value) => {
    setDemoEnabled(value);
    await setDemoMode(value);
    if (value && !demoRole) {
      await setDemoRole('passenger');
      setDemoRoleState('passenger');
    }
  };

  /**
   * Handle demo role selection
   */
  const handleRoleSelect = async (role) => {
    setDemoRoleState(role);
    await setDemoRole(role);
  };

  /**
   * Validate phone number format
   * @returns {boolean}
   */
  const validatePhone = () => {
    const validationError = getPhoneValidationError(phone);
    if (validationError) {
      setError(validationError);
      return false;
    }
    return true;
  };

  /**
   * Handle OTP request
   */
  const handleRequestOTP = async () => {
    setError('');
    
    if (!validatePhone()) {
      return;
    }

    setLoading(true);
    
    const fullPhone = `${countryCode}${phone}`;
    
    // Try to request OTP from server, but navigate regardless
    // This ensures users can proceed even if backend is temporarily unavailable
    try {
      const response = await requestOTP(fullPhone, 'phone');
      
      // Navigate to OTP screen with devOtp if available (for testing)
      router.push({
        pathname: '/(auth)/otp',
        params: {
          phone: fullPhone,
          countryCode,
          phoneNumber: phone,
          // Pass devOtp for testing (only available in non-production)
          devOtp: response.devOtp || '',
        },
      });
    } catch (err) {
      console.error('OTP request error:', err);
      // Still navigate to OTP screen - user can retry from there
      router.push({
        pathname: '/(auth)/otp',
        params: {
          phone: fullPhone,
          countryCode,
          phoneNumber: phone,
          devOtp: '',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle phone number change
   */
  const handlePhoneChange = (text) => {
    setPhone(text);
    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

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
            {/* Logo and Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Text style={styles.logoEmoji}>🚗</Text>
              </View>
              <Text style={styles.title}>Welcome to HushRyd</Text>
              <Text style={styles.subtitle}>
                Enter your phone number to continue
              </Text>
            </View>

            {/* Phone Input */}
            <View style={styles.form}>
              <PhoneInput
                label="Phone Number"
                value={phone}
                onChangeText={handlePhoneChange}
                countryCode={countryCode}
                onCountryCodeChange={setCountryCode}
                error={error}
                disabled={loading}
                placeholder="Enter 10-digit number"
              />

              {/* Continue Button */}
              <View style={styles.buttonContainer}>
                <Button
                  variant="primary"
                  size="lg"
                  label="Continue"
                  onPress={handleRequestOTP}
                  loading={loading}
                  disabled={loading || phone.length === 0}
                  fullWidth
                  accessibilityLabel="Continue with phone number"
                />
              </View>
            </View>

            {/* Demo Mode Section */}
            <View style={styles.demoSection}>
              <View style={styles.demoToggleRow}>
                <View style={styles.demoLabelContainer}>
                  <Text style={styles.demoLabel}>🔧 Demo Mode</Text>
                  <Text style={styles.demoHint}>Test without backend</Text>
                </View>
                <Switch
                  value={demoEnabled}
                  onValueChange={handleDemoToggle}
                  trackColor={{ false: '#e5e7eb', true: '#c4b5fd' }}
                  thumbColor={demoEnabled ? '#7c3aed' : '#9ca3af'}
                  accessibilityLabel="Toggle demo mode"
                />
              </View>

              {demoEnabled && (
                <View style={styles.roleSelector}>
                  <Text style={styles.roleSelectorLabel}>Login as:</Text>
                  <View style={styles.roleButtons}>
                    <TouchableOpacity
                      style={[
                        styles.roleButton,
                        demoRole === 'passenger' && styles.roleButtonActive,
                      ]}
                      onPress={() => handleRoleSelect('passenger')}
                      accessibilityLabel="Login as passenger"
                      accessibilityRole="button"
                    >
                      <Text style={styles.roleEmoji}>👤</Text>
                      <Text style={[
                        styles.roleButtonText,
                        demoRole === 'passenger' && styles.roleButtonTextActive,
                      ]}>
                        Passenger
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.roleButton,
                        demoRole === 'driver' && styles.roleButtonActive,
                      ]}
                      onPress={() => handleRoleSelect('driver')}
                      accessibilityLabel="Login as driver"
                      accessibilityRole="button"
                    >
                      <Text style={styles.roleEmoji}>🚗</Text>
                      <Text style={[
                        styles.roleButtonText,
                        demoRole === 'driver' && styles.roleButtonTextActive,
                      ]}>
                        Driver
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>

            {/* Terms */}
            <View style={styles.terms}>
              <Text style={styles.termsText}>
                By continuing, you agree to our{' '}
                <Text style={styles.termsLink}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background, // White background (Requirements: 4.1)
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
  logoContainer: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFF5EB', // Light orange tint
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
    // Subtle shadow
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  logoEmoji: {
    fontSize: 44,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body1,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    marginBottom: spacing.xl,
  },
  buttonContainer: {
    marginTop: spacing.lg,
  },
  terms: {
    marginTop: 'auto',
    paddingTop: spacing.lg,
  },
  termsText: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: colors.primary, // Orange accent (Requirements: 4.2)
    fontWeight: '500',
  },
  // Demo mode styles
  demoSection: {
    backgroundColor: '#f5f3ff',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  demoToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  demoLabelContainer: {
    flex: 1,
  },
  demoLabel: {
    ...typography.body1,
    fontWeight: '600',
    color: '#5b21b6',
  },
  demoHint: {
    ...typography.caption,
    color: '#7c3aed',
    marginTop: 2,
  },
  roleSelector: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#e9d5ff',
  },
  roleSelectorLabel: {
    ...typography.body2,
    color: '#5b21b6',
    marginBottom: spacing.sm,
  },
  roleButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  roleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#e9d5ff',
  },
  roleButtonActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  roleEmoji: {
    fontSize: 18,
    marginRight: spacing.xs,
  },
  roleButtonText: {
    ...typography.body2,
    fontWeight: '600',
    color: '#5b21b6',
  },
  roleButtonTextActive: {
    color: '#fff',
  },
});
