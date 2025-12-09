/**
 * Dashboard Component
 * 
 * Displays driver verification status and pending documents.
 * Requirements: 4.5
 */

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { get } from '../../services/api';
import { DOCUMENT_TYPES } from '../../services/upload/uploadService';

/**
 * @typedef {Object} DriverStatus
 * @property {boolean} isDriver
 * @property {string} [driverId]
 * @property {string} [verificationStatus] - 'pending' | 'approved' | 'rejected'
 * @property {boolean} [hasVehicle]
 * @property {boolean} [hasDocuments]
 * @property {string} [estimatedReviewTime]
 */

/**
 * @typedef {Object} Document
 * @property {string} _id
 * @property {string} type
 * @property {string} status - 'pending' | 'approved' | 'rejected'
 * @property {string} [url]
 * @property {string} [rejectionReason]
 * @property {string} createdAt
 */

/**
 * @typedef {Object} DashboardProps
 * @property {Function} [onNavigateToDocuments] - Callback to navigate to documents
 * @property {Function} [onNavigateToTrips] - Callback to navigate to trips
 * @property {Function} [onNavigateToRegister] - Callback to navigate to registration
 */

/**
 * Required document types for driver verification
 */
const REQUIRED_DOCUMENTS = [
  { type: DOCUMENT_TYPES.DRIVING_LICENSE, label: 'Driving License', description: 'Valid driving license' },
  { type: DOCUMENT_TYPES.VEHICLE_RC, label: 'Vehicle RC', description: 'Registration certificate' },
  { type: DOCUMENT_TYPES.INSURANCE, label: 'Insurance', description: 'Valid vehicle insurance' },
  { type: DOCUMENT_TYPES.PERMIT, label: 'Permit', description: 'Commercial permit (if applicable)' },
];

/**
 * Get status color based on verification status
 * @param {string} status
 * @returns {string}
 */
const getStatusColor = (status) => {
  switch (status) {
    case 'approved':
      return '#4caf50';
    case 'rejected':
      return '#ef4444';
    case 'pending':
    default:
      return '#f59e0b';
  }
};

/**
 * Get status icon based on verification status
 * @param {string} status
 * @returns {string}
 */
const getStatusIcon = (status) => {
  switch (status) {
    case 'approved':
      return '✓';
    case 'rejected':
      return '✗';
    case 'pending':
    default:
      return '⏳';
  }
};

/**
 * Format document type for display
 * @param {string} type
 * @returns {string}
 */
const formatDocumentType = (type) => {
  const doc = REQUIRED_DOCUMENTS.find(d => d.type === type);
  return doc?.label || type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
};

/**
 * Dashboard component for driver home screen
 * @param {DashboardProps} props
 */
export default function Dashboard({
  onNavigateToDocuments,
  onNavigateToTrips,
  onNavigateToRegister,
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [driverStatus, setDriverStatus] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [profile, setProfile] = useState(null);

  /**
   * Fetch driver status and documents
   */
  const fetchDashboardData = useCallback(async () => {
    try {
      setError('');
      
      // Fetch driver status
      const statusResponse = await get('/driver/status');
      
      if (!statusResponse.success) {
        setError(statusResponse.error || 'Failed to load driver status');
        return;
      }

      setDriverStatus(statusResponse.data);

      // If driver is registered, fetch documents
      if (statusResponse.data?.isDriver) {
        const docsResponse = await get('/driver/documents');
        if (docsResponse.success) {
          setDocuments(docsResponse.data?.documents || []);
        }

        // Fetch complete profile
        const profileResponse = await get('/driver/profile/complete');
        if (profileResponse.success) {
          setProfile(profileResponse.data?.profile);
        }
      }
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleNavigateToDocuments = () => {
    if (onNavigateToDocuments) {
      onNavigateToDocuments();
    } else {
      router.push('/driver/documents');
    }
  };

  const handleNavigateToTrips = () => {
    if (onNavigateToTrips) {
      onNavigateToTrips();
    } else {
      router.push('/driver/trips/new');
    }
  };

  const handleNavigateToRegister = () => {
    if (onNavigateToRegister) {
      onNavigateToRegister();
    } else {
      router.push('/driver/register');
    }
  };

  /**
   * Get pending documents (not yet uploaded or rejected)
   */
  const getPendingDocuments = () => {
    const uploadedTypes = documents.map(d => d.type);
    const pending = REQUIRED_DOCUMENTS.filter(req => {
      const uploaded = documents.find(d => d.type === req.type);
      return !uploaded || uploaded.status === 'rejected';
    });
    return pending;
  };

  /**
   * Get document status summary
   */
  const getDocumentSummary = () => {
    const approved = documents.filter(d => d.status === 'approved').length;
    const pending = documents.filter(d => d.status === 'pending').length;
    const rejected = documents.filter(d => d.status === 'rejected').length;
    const notUploaded = REQUIRED_DOCUMENTS.length - documents.length;
    
    return { approved, pending, rejected, notUploaded };
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  // Not registered as driver
  if (!driverStatus?.isDriver) {
    return (
      <View style={styles.notRegisteredContainer}>
        <View style={styles.notRegisteredContent}>
          <Text style={styles.notRegisteredIcon}>🚗</Text>
          <Text style={styles.notRegisteredTitle}>Become a Driver</Text>
          <Text style={styles.notRegisteredText}>
            Register as a driver to start offering rides and earning money.
          </Text>
          <TouchableOpacity
            style={styles.registerButton}
            onPress={handleNavigateToRegister}
            accessibilityLabel="Register as driver"
          >
            <Text style={styles.registerButtonText}>Start Registration</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const pendingDocs = getPendingDocuments();
  const docSummary = getDocumentSummary();
  const verificationStatus = driverStatus?.verificationStatus || 'pending';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
      }
    >
      {/* Error Display */}
      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={handleRefresh}>
            <Text style={styles.retryText}>Tap to retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Verification Status Card */}
      <View style={styles.statusCard}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusTitle}>Verification Status</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(verificationStatus) }]}>
            <Text style={styles.statusBadgeText}>
              {getStatusIcon(verificationStatus)} {verificationStatus.charAt(0).toUpperCase() + verificationStatus.slice(1)}
            </Text>
          </View>
        </View>
        
        {verificationStatus === 'pending' && (
          <View style={styles.statusMessage}>
            <Text style={styles.statusMessageText}>
              Your documents are being reviewed. Estimated review time: 24-48 hours.
            </Text>
          </View>
        )}
        
        {verificationStatus === 'approved' && (
          <View style={styles.statusMessage}>
            <Text style={[styles.statusMessageText, { color: '#4caf50' }]}>
              ✓ You are verified and can create trips!
            </Text>
          </View>
        )}
        
        {verificationStatus === 'rejected' && (
          <View style={styles.statusMessage}>
            <Text style={[styles.statusMessageText, { color: '#ef4444' }]}>
              Some documents were rejected. Please re-upload them.
            </Text>
          </View>
        )}
      </View>

      {/* Profile Summary */}
      {profile && (
        <View style={styles.profileCard}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{profile.driverName}</Text>
            <Text style={styles.profileDetail}>{profile.driverPhone}</Text>
            <Text style={styles.profileDetail}>{profile.driverEmail}</Text>
            {profile.licenseNumber && (
              <Text style={styles.profileDetail}>License: {profile.licenseNumber}</Text>
            )}
          </View>
        </View>
      )}

      {/* Document Summary */}
      <View style={styles.documentSummaryCard}>
        <Text style={styles.sectionTitle}>Documents</Text>
        <View style={styles.documentStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#4caf50' }]}>{docSummary.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#f59e0b' }]}>{docSummary.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#ef4444' }]}>{docSummary.rejected}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#999' }]}>{docSummary.notUploaded}</Text>
            <Text style={styles.statLabel}>Missing</Text>
          </View>
        </View>
      </View>

      {/* Pending Documents List */}
      {pendingDocs.length > 0 && (
        <View style={styles.pendingDocsCard}>
          <Text style={styles.sectionTitle}>Pending Documents</Text>
          <Text style={styles.pendingDocsSubtitle}>
            Upload these documents to complete verification
          </Text>
          {pendingDocs.map((doc) => {
            const uploadedDoc = documents.find(d => d.type === doc.type);
            const isRejected = uploadedDoc?.status === 'rejected';
            
            return (
              <View key={doc.type} style={styles.pendingDocItem}>
                <View style={styles.pendingDocInfo}>
                  <Text style={styles.pendingDocLabel}>{doc.label}</Text>
                  <Text style={styles.pendingDocDescription}>{doc.description}</Text>
                  {isRejected && uploadedDoc?.rejectionReason && (
                    <Text style={styles.rejectionReason}>
                      Reason: {uploadedDoc.rejectionReason}
                    </Text>
                  )}
                </View>
                <View style={[
                  styles.pendingDocStatus,
                  { backgroundColor: isRejected ? '#fee2e2' : '#f3f4f6' }
                ]}>
                  <Text style={[
                    styles.pendingDocStatusText,
                    { color: isRejected ? '#ef4444' : '#666' }
                  ]}>
                    {isRejected ? 'Re-upload' : 'Upload'}
                  </Text>
                </View>
              </View>
            );
          })}
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleNavigateToDocuments}
            accessibilityLabel="Upload documents"
          >
            <Text style={styles.uploadButtonText}>Upload Documents</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Uploaded Documents List */}
      {documents.length > 0 && (
        <View style={styles.uploadedDocsCard}>
          <Text style={styles.sectionTitle}>Uploaded Documents</Text>
          {documents.map((doc) => (
            <View key={doc._id} style={styles.uploadedDocItem}>
              <View style={styles.uploadedDocInfo}>
                <Text style={styles.uploadedDocLabel}>{formatDocumentType(doc.type)}</Text>
                <Text style={styles.uploadedDocDate}>
                  Uploaded: {new Date(doc.createdAt).toLocaleDateString()}
                </Text>
              </View>
              <View style={[
                styles.uploadedDocStatus,
                { backgroundColor: getStatusColor(doc.status) + '20' }
              ]}>
                <Text style={[
                  styles.uploadedDocStatusText,
                  { color: getStatusColor(doc.status) }
                ]}>
                  {getStatusIcon(doc.status)} {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      {verificationStatus === 'approved' && (
        <View style={styles.actionsCard}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleNavigateToTrips}
              accessibilityLabel="Create new trip"
            >
              <Text style={styles.actionIcon}>🚗</Text>
              <Text style={styles.actionLabel}>Create Trip</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/driver/trips')}
              accessibilityLabel="View my trips"
            >
              <Text style={styles.actionIcon}>📋</Text>
              <Text style={styles.actionLabel}>My Trips</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => router.push('/driver/earnings')}
              accessibilityLabel="View earnings"
            >
              <Text style={styles.actionIcon}>💰</Text>
              <Text style={styles.actionLabel}>Earnings</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleNavigateToDocuments}
              accessibilityLabel="Manage documents"
            >
              <Text style={styles.actionIcon}>📄</Text>
              <Text style={styles.actionLabel}>Documents</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  notRegisteredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 24,
  },
  notRegisteredContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  notRegisteredIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  notRegisteredTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    textAlign: 'center',
  },
  notRegisteredText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  registerButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  errorText: {
    color: '#dc2626',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  retryText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '600',
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  statusMessage: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
  },
  statusMessageText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  profileInfo: {
    gap: 4,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  profileDetail: {
    fontSize: 14,
    color: '#666',
  },
  documentSummaryCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  documentStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  pendingDocsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pendingDocsSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  pendingDocItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  pendingDocInfo: {
    flex: 1,
    marginRight: 12,
  },
  pendingDocLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  pendingDocDescription: {
    fontSize: 12,
    color: '#999',
  },
  rejectionReason: {
    fontSize: 12,
    color: '#ef4444',
    marginTop: 4,
    fontStyle: 'italic',
  },
  pendingDocStatus: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  pendingDocStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  uploadButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  uploadedDocsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  uploadedDocItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  uploadedDocInfo: {
    flex: 1,
  },
  uploadedDocLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  uploadedDocDate: {
    fontSize: 12,
    color: '#999',
  },
  uploadedDocStatus: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  uploadedDocStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actionsCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    width: '47%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
});
