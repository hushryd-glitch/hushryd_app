/**
 * DocumentUpload Component
 * 
 * Provides document upload functionality with camera/gallery access,
 * image preview, retake option, and upload progress tracking.
 * Requirements: 4.2, 4.3, 4.4
 */

import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import {
  captureImage,
  pickImage,
  uploadDocument,
  DOCUMENT_TYPES,
  requestCameraPermission,
  requestMediaLibraryPermission,
} from '../../services/upload/uploadService';

/**
 * @typedef {Object} DocumentUploadProps
 * @property {string} documentType - Type of document (from DOCUMENT_TYPES)
 * @property {string} title - Display title for the document
 * @property {string} [description] - Optional description/instructions
 * @property {Function} onUploadComplete - Callback when upload completes
 * @property {Function} [onUploadError] - Callback when upload fails
 * @property {boolean} [required] - Whether this document is required
 * @property {string} [existingUrl] - URL of existing uploaded document
 */

/**
 * @typedef {Object} UploadState
 * @property {'idle'|'preview'|'uploading'|'success'|'error'} status
 * @property {Object|null} image - Selected image asset
 * @property {number} progress - Upload progress (0-100)
 * @property {string|null} error - Error message
 * @property {string|null} uploadedUrl - URL after successful upload
 */

const INITIAL_STATE = {
  status: 'idle',
  image: null,
  progress: 0,
  error: null,
  uploadedUrl: null,
};

/**
 * DocumentUpload component for driver document submission
 * @param {DocumentUploadProps} props
 */
export default function DocumentUpload({
  documentType,
  title,
  description,
  onUploadComplete,
  onUploadError,
  required = false,
  existingUrl = null,
}) {
  const [state, setState] = useState({
    ...INITIAL_STATE,
    uploadedUrl: existingUrl,
    status: existingUrl ? 'success' : 'idle',
  });
  const [showSourceModal, setShowSourceModal] = useState(false);

  const updateState = useCallback((updates) => {
    setState(prev => ({ ...prev, ...updates }));
  }, []);

  const handleCameraCapture = async () => {
    setShowSourceModal(false);
    
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert(
        'Camera Permission Required',
        'Please enable camera access in your device settings to capture documents.',
        [{ text: 'OK' }]
      );
      return;
    }

    const image = await captureImage({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (image) {
      updateState({
        status: 'preview',
        image,
        error: null,
      });
    }
  };

  const handleGalleryPick = async () => {
    setShowSourceModal(false);
    
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) {
      Alert.alert(
        'Gallery Permission Required',
        'Please enable photo library access in your device settings to select documents.',
        [{ text: 'OK' }]
      );
      return;
    }

    const image = await pickImage({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (image) {
      updateState({
        status: 'preview',
        image,
        error: null,
      });
    }
  };

  const handleRetake = () => {
    updateState({
      status: 'idle',
      image: null,
      progress: 0,
      error: null,
    });
  };

  const handleUpload = async () => {
    if (!state.image) return;

    updateState({
      status: 'uploading',
      progress: 0,
      error: null,
    });

    const result = await uploadDocument(
      state.image,
      documentType,
      (progressData) => {
        updateState({ progress: progressData.progress });
      }
    );

    if (result.success) {
      updateState({
        status: 'success',
        uploadedUrl: result.url,
        progress: 100,
      });
      onUploadComplete?.({
        documentType,
        url: result.url,
        documentId: result.documentId,
      });
    } else {
      updateState({
        status: 'error',
        error: result.error || 'Upload failed',
        progress: 0,
      });
      onUploadError?.({
        documentType,
        error: result.error,
        code: result.code,
      });
    }
  };

  const handleReplace = () => {
    updateState(INITIAL_STATE);
    setShowSourceModal(true);
  };

  const renderIdleState = () => (
    <TouchableOpacity
      style={styles.uploadArea}
      onPress={() => setShowSourceModal(true)}
      accessibilityLabel={`Upload ${title}`}
      accessibilityHint="Tap to select image source"
    >
      <View style={styles.uploadIcon}>
        <Text style={styles.uploadIconText}>📷</Text>
      </View>
      <Text style={styles.uploadText}>Tap to upload</Text>
      <Text style={styles.uploadHint}>Camera or Gallery</Text>
    </TouchableOpacity>
  );

  const renderPreviewState = () => (
    <View style={styles.previewContainer}>
      <Image
        source={{ uri: state.image?.uri }}
        style={styles.previewImage}
        resizeMode="cover"
        accessibilityLabel={`Preview of ${title}`}
      />
      <View style={styles.previewActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.retakeButton]}
          onPress={handleRetake}
          accessibilityLabel="Retake photo"
        >
          <Text style={styles.retakeButtonText}>Retake</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.uploadButton]}
          onPress={handleUpload}
          accessibilityLabel="Upload document"
        >
          <Text style={styles.uploadButtonText}>Upload</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderUploadingState = () => (
    <View style={styles.uploadingContainer}>
      <Image
        source={{ uri: state.image?.uri }}
        style={[styles.previewImage, styles.uploadingImage]}
        resizeMode="cover"
      />
      <View style={styles.progressOverlay}>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, { width: `${state.progress}%` }]}
            />
          </View>
          <Text style={styles.progressText}>{state.progress}%</Text>
        </View>
        <ActivityIndicator color="#007AFF" size="small" />
        <Text style={styles.uploadingText}>Uploading...</Text>
      </View>
    </View>
  );

  const renderSuccessState = () => (
    <View style={styles.successContainer}>
      {state.uploadedUrl ? (
        <Image
          source={{ uri: state.uploadedUrl }}
          style={styles.previewImage}
          resizeMode="cover"
          accessibilityLabel={`Uploaded ${title}`}
        />
      ) : state.image?.uri ? (
        <Image
          source={{ uri: state.image.uri }}
          style={styles.previewImage}
          resizeMode="cover"
          accessibilityLabel={`Uploaded ${title}`}
        />
      ) : (
        <View style={[styles.previewImage, styles.placeholderImage]}>
          <Text style={styles.successIcon}>✓</Text>
        </View>
      )}
      <View style={styles.successBadge}>
        <Text style={styles.successBadgeText}>✓ Uploaded</Text>
      </View>
      <TouchableOpacity
        style={styles.replaceButton}
        onPress={handleReplace}
        accessibilityLabel="Replace document"
      >
        <Text style={styles.replaceButtonText}>Replace</Text>
      </TouchableOpacity>
    </View>
  );

  const renderErrorState = () => (
    <View style={styles.errorContainer}>
      <View style={styles.errorContent}>
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{state.error}</Text>
      </View>
      <View style={styles.errorActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.retakeButton]}
          onPress={handleRetake}
          accessibilityLabel="Try again"
        >
          <Text style={styles.retakeButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderContent = () => {
    switch (state.status) {
      case 'preview':
        return renderPreviewState();
      case 'uploading':
        return renderUploadingState();
      case 'success':
        return renderSuccessState();
      case 'error':
        return renderErrorState();
      default:
        return renderIdleState();
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {title}
          {required && <Text style={styles.required}> *</Text>}
        </Text>
        {description && (
          <Text style={styles.description}>{description}</Text>
        )}
      </View>

      {/* Content Area */}
      <View style={styles.contentArea}>
        {renderContent()}
      </View>

      {/* Source Selection Modal */}
      <Modal
        visible={showSourceModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSourceModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSourceModal(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Image Source</Text>
            
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleCameraCapture}
              accessibilityLabel="Take photo with camera"
            >
              <Text style={styles.modalOptionIcon}>📷</Text>
              <Text style={styles.modalOptionText}>Take Photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalOption}
              onPress={handleGalleryPick}
              accessibilityLabel="Choose from gallery"
            >
              <Text style={styles.modalOptionIcon}>🖼️</Text>
              <Text style={styles.modalOptionText}>Choose from Gallery</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalOption, styles.modalCancel]}
              onPress={() => setShowSourceModal(false)}
              accessibilityLabel="Cancel"
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// Export DOCUMENT_TYPES for convenience
export { DOCUMENT_TYPES };


const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  required: {
    color: '#ef4444',
  },
  description: {
    fontSize: 14,
    color: '#666',
  },
  contentArea: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  uploadArea: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#e3f2fd',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  uploadIconText: {
    fontSize: 28,
  },
  uploadText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  uploadHint: {
    fontSize: 14,
    color: '#999',
  },
  previewContainer: {
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#e0e0e0',
  },
  previewActions: {
    flexDirection: 'row',
    padding: 12,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  retakeButton: {
    backgroundColor: '#f0f0f0',
  },
  retakeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  uploadButton: {
    backgroundColor: '#007AFF',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  uploadingContainer: {
    position: 'relative',
  },
  uploadingImage: {
    opacity: 0.5,
  },
  progressOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  progressContainer: {
    width: '80%',
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  uploadingText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  successContainer: {
    position: 'relative',
  },
  placeholderImage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8f5e9',
  },
  successIcon: {
    fontSize: 48,
    color: '#4caf50',
  },
  successBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#4caf50',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  successBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  replaceButton: {
    padding: 12,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  replaceButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  errorContainer: {
    padding: 24,
    alignItems: 'center',
  },
  errorContent: {
    alignItems: 'center',
    marginBottom: 16,
  },
  errorIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
  },
  errorActions: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    marginBottom: 12,
  },
  modalOptionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#333',
  },
  modalCancel: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    justifyContent: 'center',
    marginTop: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
