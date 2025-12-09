/**
 * Active SOS Emergency Screen
 * 
 * Displays emergency screen when SOS is active.
 * Shows emergency contacts, cancel option, and call functionality.
 * Requirements: 8.3, 8.4, 8.5
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
  Vibration,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  getActiveSOSAlert,
  cancelSOS,
  resolveSOSWithFeedback,
  getEmergencyContacts,
} from '../../../src/services/sos/sosService';

/**
 * Format phone number for display
 * @param {string} phone - Phone number
 * @returns {string} Formatted phone number
 */
const formatPhone = (phone) => {
  if (!phone) return '';
  // Simple formatting - can be enhanced based on locale
  return phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
};

export default function ActiveSOSScreen() {
  const { alertId, tripId, bookingId } = useLocalSearchParams();
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState(null);
  const [emergencyContacts, setEmergencyContacts] = useState([]);
  const [cancelling, setCancelling] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState('');

  /**
   * Load SOS alert and emergency contacts
   */
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // Get active alert
      const activeAlert = await getActiveSOSAlert();
      if (activeAlert) {
        setAlert(activeAlert);
        setEmergencyContacts(activeAlert.emergencyContacts || []);
      } else {
        // If no active alert, try to get emergency contacts anyway
        const contacts = await getEmergencyContacts();
        setEmergencyContacts(contacts);
      }
    } catch (error) {
      console.error('Error loading SOS data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    
    // Vibrate pattern to indicate emergency mode
    Vibration.vibrate([0, 500, 200, 500]);
    
    return () => {
      Vibration.cancel();
    };
  }, [loadData]);

  /**
   * Handle call to emergency contact
   * Requirements: 8.4
   */
  const handleCallContact = useCallback((phone, name) => {
    Alert.alert(
      'Call Emergency Contact',
      `Do you want to call ${name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call',
          onPress: () => {
            const phoneUrl = `tel:${phone}`;
            Linking.canOpenURL(phoneUrl)
              .then((supported) => {
                if (supported) {
                  Linking.openURL(phoneUrl);
                } else {
                  Alert.alert('Error', 'Unable to make phone call');
                }
              })
              .catch((err) => {
                console.error('Error making call:', err);
                Alert.alert('Error', 'Unable to make phone call');
              });
          },
        },
      ]
    );
  }, []);

  /**
   * Handle call to emergency services (112/911)
   */
  const handleCallEmergencyServices = useCallback(() => {
    Alert.alert(
      'Call Emergency Services',
      'Do you want to call emergency services (112)?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call 112',
          style: 'destructive',
          onPress: () => {
            Linking.openURL('tel:112');
          },
        },
      ]
    );
  }, []);

  /**
   * Handle cancel SOS
   * Requirements: 8.3
   */
  const handleCancelSOS = useCallback(() => {
    Alert.alert(
      'Cancel SOS Alert',
      'Are you sure you want to cancel this SOS alert? Only cancel if you are safe.',
      [
        { text: 'No, Keep Active', style: 'cancel' },
        {
          text: 'Yes, Cancel SOS',
          onPress: async () => {
            setCancelling(true);
            try {
              const result = await cancelSOS(alertId || alert?.id);
              if (result.success) {
                Alert.alert(
                  'SOS Cancelled',
                  'Your SOS alert has been cancelled.',
                  [{ text: 'OK', onPress: () => router.back() }]
                );
              } else {
                Alert.alert('Error', result.error || 'Failed to cancel SOS');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to cancel SOS alert');
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  }, [alertId, alert, router]);

  /**
   * Handle resolve SOS with feedback
   * Requirements: 8.5
   */
  const handleResolveSOS = useCallback(async () => {
    setResolving(true);
    try {
      const result = await resolveSOSWithFeedback(
        alertId || alert?.id,
        feedback || 'Resolved by user'
      );
      
      if (result.success) {
        Alert.alert(
          'SOS Resolved',
          'Thank you for your feedback. We\'re glad you\'re safe.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to resolve SOS');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to resolve SOS alert');
    } finally {
      setResolving(false);
      setShowFeedback(false);
    }
  }, [alertId, alert, feedback, router]);

  /**
   * Show feedback dialog
   */
  const handleShowFeedback = useCallback(() => {
    setShowFeedback(true);
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#DC2626" />
        <Text style={styles.loadingText}>Loading emergency information...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Emergency Header */}
      <View style={styles.header}>
        <View style={styles.sosIndicator}>
          <Text style={styles.sosIcon}>🆘</Text>
          <Text style={styles.sosText}>SOS ACTIVE</Text>
        </View>
        <Text style={styles.headerSubtext}>
          Help is on the way. Stay calm and safe.
        </Text>
      </View>

      {/* Location Info */}
      {alert?.location && (
        <View style={styles.locationCard}>
          <Text style={styles.cardTitle}>📍 Your Location</Text>
          <Text style={styles.locationText}>
            Lat: {alert.location.lat?.toFixed(6)}
          </Text>
          <Text style={styles.locationText}>
            Lng: {alert.location.lng?.toFixed(6)}
          </Text>
          <Text style={styles.locationHint}>
            This location has been shared with emergency contacts
          </Text>
        </View>
      )}

      {/* Emergency Services */}
      <View style={styles.emergencyCard}>
        <Text style={styles.cardTitle}>🚨 Emergency Services</Text>
        <TouchableOpacity
          style={styles.emergencyButton}
          onPress={handleCallEmergencyServices}
          accessibilityLabel="Call emergency services"
        >
          <Text style={styles.emergencyButtonIcon}>📞</Text>
          <View style={styles.emergencyButtonContent}>
            <Text style={styles.emergencyButtonTitle}>Call 112</Text>
            <Text style={styles.emergencyButtonSubtitle}>
              National Emergency Number
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Emergency Contacts */}
      <View style={styles.contactsCard}>
        <Text style={styles.cardTitle}>👥 Emergency Contacts</Text>
        {emergencyContacts.length > 0 ? (
          emergencyContacts.map((contact, index) => (
            <TouchableOpacity
              key={index}
              style={styles.contactItem}
              onPress={() => handleCallContact(contact.phone, contact.name)}
              accessibilityLabel={`Call ${contact.name}`}
            >
              <View style={styles.contactAvatar}>
                <Text style={styles.contactInitial}>
                  {contact.name?.charAt(0) || '?'}
                </Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{contact.name}</Text>
                <Text style={styles.contactRelation}>
                  {contact.relationship || 'Emergency Contact'}
                </Text>
                <Text style={styles.contactPhone}>
                  {formatPhone(contact.phone)}
                </Text>
              </View>
              <View style={styles.callIcon}>
                <Text style={styles.callIconText}>📞</Text>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noContacts}>
            <Text style={styles.noContactsText}>
              No emergency contacts configured.
            </Text>
            <Text style={styles.noContactsHint}>
              Add emergency contacts in your profile settings.
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        {/* Cancel SOS */}
        <TouchableOpacity
          style={[styles.cancelButton, cancelling && styles.buttonDisabled]}
          onPress={handleCancelSOS}
          disabled={cancelling || resolving}
          accessibilityLabel="Cancel SOS alert"
        >
          {cancelling ? (
            <ActivityIndicator size="small" color="#DC2626" />
          ) : (
            <Text style={styles.cancelButtonText}>Cancel SOS Alert</Text>
          )}
        </TouchableOpacity>

        {/* I'm Safe Button */}
        <TouchableOpacity
          style={[styles.safeButton, resolving && styles.buttonDisabled]}
          onPress={handleShowFeedback}
          disabled={cancelling || resolving}
          accessibilityLabel="Mark as safe"
        >
          <Text style={styles.safeButtonText}>✓ I'm Safe Now</Text>
        </TouchableOpacity>
      </View>

      {/* Feedback Modal */}
      {showFeedback && (
        <View style={styles.feedbackOverlay}>
          <View style={styles.feedbackModal}>
            <Text style={styles.feedbackTitle}>Resolution Feedback</Text>
            <Text style={styles.feedbackSubtitle}>
              Please let us know what happened (optional)
            </Text>
            
            <View style={styles.feedbackOptions}>
              <TouchableOpacity
                style={[
                  styles.feedbackOption,
                  feedback === 'False alarm' && styles.feedbackOptionSelected,
                ]}
                onPress={() => setFeedback('False alarm')}
              >
                <Text style={styles.feedbackOptionText}>False alarm</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.feedbackOption,
                  feedback === 'Situation resolved' && styles.feedbackOptionSelected,
                ]}
                onPress={() => setFeedback('Situation resolved')}
              >
                <Text style={styles.feedbackOptionText}>Situation resolved</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.feedbackOption,
                  feedback === 'Help arrived' && styles.feedbackOptionSelected,
                ]}
                onPress={() => setFeedback('Help arrived')}
              >
                <Text style={styles.feedbackOptionText}>Help arrived</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.feedbackActions}>
              <TouchableOpacity
                style={styles.feedbackCancelButton}
                onPress={() => setShowFeedback(false)}
              >
                <Text style={styles.feedbackCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.feedbackSubmitButton, resolving && styles.buttonDisabled]}
                onPress={handleResolveSOS}
                disabled={resolving}
              >
                {resolving ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.feedbackSubmitText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Safety Tips */}
      <View style={styles.tipsCard}>
        <Text style={styles.cardTitle}>💡 Safety Tips</Text>
        <Text style={styles.tipText}>• Stay in a well-lit, public area if possible</Text>
        <Text style={styles.tipText}>• Keep your phone charged and accessible</Text>
        <Text style={styles.tipText}>• Share your live location with trusted contacts</Text>
        <Text style={styles.tipText}>• If in immediate danger, call 112 directly</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FEF2F2',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#DC2626',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
    paddingVertical: 20,
  },
  sosIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 30,
    marginBottom: 12,
  },
  sosIcon: {
    fontSize: 24,
    marginRight: 8,
  },
  sosText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: 2,
  },
  headerSubtext: {
    fontSize: 16,
    color: '#7F1D1D',
    textAlign: 'center',
  },
  locationCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  locationText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  locationHint: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    fontStyle: 'italic',
  },
  emergencyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    padding: 16,
    borderRadius: 12,
  },
  emergencyButtonIcon: {
    fontSize: 28,
    marginRight: 12,
  },
  emergencyButtonContent: {
    flex: 1,
  },
  emergencyButtonTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  emergencyButtonSubtitle: {
    color: '#FCA5A5',
    fontSize: 12,
  },
  contactsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  contactAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  contactInitial: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  contactRelation: {
    fontSize: 12,
    color: '#999',
  },
  contactPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  callIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callIconText: {
    fontSize: 20,
  },
  noContacts: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noContactsText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  noContactsHint: {
    fontSize: 12,
    color: '#999',
  },
  actions: {
    gap: 12,
    marginBottom: 24,
  },
  cancelButton: {
    backgroundColor: '#fff',
    borderWidth: 2,
    borderColor: '#DC2626',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#DC2626',
    fontSize: 16,
    fontWeight: '600',
  },
  safeButton: {
    backgroundColor: '#16A34A',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  safeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  feedbackOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  feedbackModal: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  feedbackSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    textAlign: 'center',
  },
  feedbackOptions: {
    gap: 8,
    marginBottom: 20,
  },
  feedbackOption: {
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  feedbackOptionSelected: {
    borderColor: '#16A34A',
    backgroundColor: '#DCFCE7',
  },
  feedbackOptionText: {
    fontSize: 14,
    color: '#333',
  },
  feedbackActions: {
    flexDirection: 'row',
    gap: 12,
  },
  feedbackCancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  feedbackCancelText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '600',
  },
  feedbackSubmitButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#16A34A',
    alignItems: 'center',
  },
  feedbackSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  tipsCard: {
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 16,
  },
  tipText: {
    fontSize: 14,
    color: '#92400E',
    marginBottom: 8,
    lineHeight: 20,
  },
});
