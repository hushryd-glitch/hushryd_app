/**
 * Emergency Contacts Component
 * 
 * Allows users to manage their emergency contacts (add, edit, delete).
 * Requirements: 9.3
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  validateEmergencyContact,
} from '../../services/profile/profileService';

const RELATIONSHIP_OPTIONS = [
  'Parent',
  'Spouse',
  'Sibling',
  'Child',
  'Friend',
  'Relative',
  'Other',
];

/**
 * @typedef {Object} EmergencyContact
 * @property {string} [id] - Contact ID
 * @property {string} name - Contact name
 * @property {string} phone - Contact phone
 * @property {string} relationship - Relationship to user
 */

/**
 * Emergency Contacts Management Component
 */
export default function EmergencyContacts() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    relationship: '',
  });
  const [errors, setErrors] = useState({});

  // Load contacts on mount
  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getEmergencyContacts();
      if (response.success) {
        setContacts(response.contacts || []);
      } else {
        Alert.alert('Error', response.error || 'Failed to load contacts');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load emergency contacts');
    } finally {
      setLoading(false);
    }
  }, []);

  const resetForm = useCallback(() => {
    setFormData({ name: '', phone: '', relationship: '' });
    setErrors({});
    setEditingContact(null);
  }, []);

  const handleAddPress = useCallback(() => {
    resetForm();
    setShowModal(true);
  }, [resetForm]);

  const handleEditPress = useCallback((contact) => {
    setEditingContact(contact);
    setFormData({
      name: contact.name || '',
      phone: contact.phone || '',
      relationship: contact.relationship || '',
    });
    setErrors({});
    setShowModal(true);
  }, []);

  const handleDeletePress = useCallback((contact) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const response = await deleteEmergencyContact(contact.id);
              if (response.success) {
                setContacts(prev => prev.filter(c => c.id !== contact.id));
                Alert.alert('Success', 'Contact deleted');
              } else {
                Alert.alert('Error', response.error || 'Failed to delete contact');
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete contact');
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  }, []);

  const handleSave = useCallback(async () => {
    const validation = validateEmergencyContact(formData);
    if (!validation.valid) {
      const newErrors = {};
      validation.errors.forEach(err => {
        if (err.includes('name')) newErrors.name = err;
        else if (err.includes('phone') || err.includes('Phone')) newErrors.phone = err;
        else if (err.includes('relationship') || err.includes('Relationship')) newErrors.relationship = err;
      });
      setErrors(newErrors);
      return;
    }

    setSaving(true);
    try {
      let response;
      if (editingContact) {
        response = await updateEmergencyContact(editingContact.id, formData);
      } else {
        response = await addEmergencyContact(formData);
      }

      if (response.success) {
        if (editingContact) {
          setContacts(prev =>
            prev.map(c => (c.id === editingContact.id ? response.contact : c))
          );
        } else {
          setContacts(prev => [...prev, response.contact]);
        }
        setShowModal(false);
        resetForm();
        Alert.alert('Success', editingContact ? 'Contact updated' : 'Contact added');
      } else {
        Alert.alert('Error', response.error || 'Failed to save contact');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save contact');
    } finally {
      setSaving(false);
    }
  }, [formData, editingContact, resetForm]);

  const handleInputChange = useCallback((field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  }, [errors]);

  const renderContact = useCallback(({ item }) => (
    <View style={styles.contactCard}>
      <View style={styles.contactInfo}>
        <View style={styles.contactIcon}>
          <Ionicons name="person-circle" size={40} color="#FF6B35" />
        </View>
        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{item.name}</Text>
          <Text style={styles.contactPhone}>{item.phone}</Text>
          <Text style={styles.contactRelationship}>{item.relationship}</Text>
        </View>
      </View>
      <View style={styles.contactActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleEditPress(item)}
          accessibilityLabel={`Edit ${item.name}`}
          accessibilityRole="button"
        >
          <Ionicons name="pencil" size={20} color="#666" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeletePress(item)}
          accessibilityLabel={`Delete ${item.name}`}
          accessibilityRole="button"
        >
          <Ionicons name="trash" size={20} color="#D32F2F" />
        </TouchableOpacity>
      </View>
    </View>
  ), [handleEditPress, handleDeletePress]);

  const renderRelationshipOption = useCallback((option) => (
    <TouchableOpacity
      key={option}
      style={[
        styles.relationshipOption,
        formData.relationship === option && styles.relationshipOptionSelected,
      ]}
      onPress={() => handleInputChange('relationship', option)}
      accessibilityLabel={option}
      accessibilityRole="button"
    >
      <Text
        style={[
          styles.relationshipOptionText,
          formData.relationship === option && styles.relationshipOptionTextSelected,
        ]}
      >
        {option}
      </Text>
    </TouchableOpacity>
  ), [formData.relationship, handleInputChange]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B35" />
        <Text style={styles.loadingText}>Loading contacts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Emergency Contacts</Text>
        <Text style={styles.headerSubtitle}>
          These contacts will be notified in case of an emergency
        </Text>
      </View>

      {/* Contacts List */}
      {contacts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="people-outline" size={64} color="#CCC" />
          <Text style={styles.emptyText}>No emergency contacts</Text>
          <Text style={styles.emptySubtext}>
            Add contacts who should be notified in emergencies
          </Text>
        </View>
      ) : (
        <FlatList
          data={contacts}
          renderItem={renderContact}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Add Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={handleAddPress}
        accessibilityLabel="Add emergency contact"
        accessibilityRole="button"
      >
        <Ionicons name="add" size={24} color="#FFF" />
        <Text style={styles.addButtonText}>Add Contact</Text>
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal
        visible={showModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowModal(false);
          resetForm();
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContainer}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                setShowModal(false);
                resetForm();
              }}
              style={styles.modalCloseButton}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <Ionicons name="close" size={24} color="#333" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingContact ? 'Edit Contact' : 'Add Contact'}
            </Text>
            <View style={styles.modalCloseButton} />
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* Name Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={[styles.input, errors.name && styles.inputError]}
                value={formData.name}
                onChangeText={(text) => handleInputChange('name', text)}
                placeholder="Contact name"
                placeholderTextColor="#999"
                autoCapitalize="words"
                editable={!saving}
                accessibilityLabel="Contact name"
              />
              {errors.name && (
                <Text style={styles.errorText}>{errors.name}</Text>
              )}
            </View>

            {/* Phone Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={[styles.input, errors.phone && styles.inputError]}
                value={formData.phone}
                onChangeText={(text) => handleInputChange('phone', text)}
                placeholder="Phone number"
                placeholderTextColor="#999"
                keyboardType="phone-pad"
                editable={!saving}
                accessibilityLabel="Phone number"
              />
              {errors.phone && (
                <Text style={styles.errorText}>{errors.phone}</Text>
              )}
            </View>

            {/* Relationship Selection */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Relationship</Text>
              <View style={styles.relationshipContainer}>
                {RELATIONSHIP_OPTIONS.map(renderRelationshipOption)}
              </View>
              {errors.relationship && (
                <Text style={styles.errorText}>{errors.relationship}</Text>
              )}
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={handleSave}
              disabled={saving}
              accessibilityLabel="Save contact"
              accessibilityRole="button"
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={styles.saveButtonText}>
                  {editingContact ? 'Update Contact' : 'Add Contact'}
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5F5F5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#FFF',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginTop: 8,
  },
  listContent: {
    padding: 16,
  },
  contactCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  contactIcon: {
    marginRight: 12,
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  contactPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  contactRelationship: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  contactActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B35',
    margin: 16,
    paddingVertical: 14,
    borderRadius: 8,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
    marginLeft: 8,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#FFF',
  },
  inputError: {
    borderColor: '#D32F2F',
  },
  errorText: {
    fontSize: 12,
    color: '#D32F2F',
    marginTop: 4,
  },
  relationshipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  relationshipOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#FFF',
  },
  relationshipOptionSelected: {
    backgroundColor: '#FF6B35',
    borderColor: '#FF6B35',
  },
  relationshipOptionText: {
    fontSize: 14,
    color: '#666',
  },
  relationshipOptionTextSelected: {
    color: '#FFF',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  saveButtonDisabled: {
    backgroundColor: '#CCCCCC',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
});
