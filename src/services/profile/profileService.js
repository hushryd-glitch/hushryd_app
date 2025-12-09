/**
 * Profile Service for HushRyd Mobile App
 * 
 * Implements profile management including get, update, and photo upload.
 * Requirements: 9.1, 9.2, 9.4
 */

import { get, post, put, del } from '../api';

/**
 * @typedef {Object} EmergencyContact
 * @property {string} [id] - Contact ID (for existing contacts)
 * @property {string} name - Contact name
 * @property {string} phone - Contact phone number
 * @property {string} relationship - Relationship to user
 */

/**
 * @typedef {Object} Profile
 * @property {string} id - User ID
 * @property {string} [name] - User's full name
 * @property {string} [phone] - Phone number
 * @property {string} [email] - Email address
 * @property {string} [profilePhoto] - Profile photo URL
 * @property {'passenger'|'driver'} role - User role
 * @property {EmergencyContact[]} emergencyContacts - Emergency contacts list
 * @property {boolean} biometricsEnabled - Whether biometrics is enabled
 * @property {string} createdAt - Account creation timestamp
 * @property {string} updatedAt - Last update timestamp
 */

/**
 * @typedef {Object} ProfileResponse
 * @property {boolean} success - Request success status
 * @property {Profile} [profile] - Profile data
 * @property {string} [error] - Error message if failed
 * @property {string} [code] - Error code if failed
 */

/**
 * @typedef {Object} ProfileUpdateData
 * @property {string} [name] - User's full name
 * @property {string} [email] - Email address
 */

/**
 * Validate profile name
 * Name should be non-empty and contain only valid characters (letters, spaces, hyphens)
 * @param {string} name - Name to validate
 * @returns {boolean} - True if valid
 * 
 * Requirements: 9.2
 */
export const validateProfileName = (name) => {
  if (!name || typeof name !== 'string') {
    return false;
  }
  
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return false;
  }
  
  // Allow letters (including unicode), spaces, hyphens, and apostrophes
  const validNamePattern = /^[\p{L}\s\-']+$/u;
  return validNamePattern.test(trimmed);
};

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} - True if valid
 */
export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return true; // Email is optional
  }
  
  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return true; // Empty email is valid (optional field)
  }
  
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(trimmed);
};

/**
 * Validate profile update data
 * @param {ProfileUpdateData} data - Data to validate
 * @returns {{valid: boolean, errors: string[]}}
 * 
 * Requirements: 9.2
 */
export const validateProfileUpdate = (data) => {
  const errors = [];
  
  if (data.name !== undefined && !validateProfileName(data.name)) {
    errors.push('Name must be non-empty and contain only letters, spaces, hyphens, or apostrophes');
  }
  
  if (data.email !== undefined && !validateEmail(data.email)) {
    errors.push('Invalid email format');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Get current user's profile
 * @returns {Promise<ProfileResponse>}
 * 
 * Requirements: 9.1
 */
export const getProfile = async () => {
  const response = await get('/api/profile');
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get profile',
      code: response.code,
    };
  }
  
  return {
    success: true,
    profile: transformProfile(response.data),
  };
};

/**
 * Update user's profile
 * @param {ProfileUpdateData} data - Profile data to update
 * @returns {Promise<ProfileResponse>}
 * 
 * Requirements: 9.2
 */
export const updateProfile = async (data) => {
  const validation = validateProfileUpdate(data);
  
  if (!validation.valid) {
    return {
      success: false,
      error: validation.errors.join(', '),
      code: 'VALIDATION_ERROR',
    };
  }
  
  const updateData = {};
  
  if (data.name !== undefined) {
    updateData.name = data.name.trim();
  }
  
  if (data.email !== undefined) {
    updateData.email = data.email.trim();
  }
  
  const response = await put('/api/profile', updateData);
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to update profile',
      code: response.code,
    };
  }
  
  return {
    success: true,
    profile: transformProfile(response.data),
  };
};

/**
 * Upload profile photo
 * @param {Object} image - Image object with uri, type, fileName
 * @param {Function} [onProgress] - Progress callback
 * @returns {Promise<ProfileResponse>}
 * 
 * Requirements: 9.4
 */
export const uploadProfilePhoto = async (image, onProgress) => {
  if (!image || !image.uri) {
    return {
      success: false,
      error: 'Image is required',
      code: 'INVALID_IMAGE',
    };
  }
  
  try {
    const formData = new FormData();
    formData.append('photo', {
      uri: image.uri,
      type: image.type || 'image/jpeg',
      name: image.fileName || `profile_${Date.now()}.jpg`,
    });
    
    // Initial progress
    if (onProgress) {
      onProgress({ progress: 0, loaded: 0, total: image.fileSize || 0 });
    }
    
    const response = await post('/api/profile/photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    // Final progress
    if (onProgress) {
      onProgress({ progress: 100, loaded: image.fileSize || 0, total: image.fileSize || 0 });
    }
    
    if (!response.success) {
      return {
        success: false,
        error: response.error || 'Failed to upload photo',
        code: response.code,
      };
    }
    
    return {
      success: true,
      profile: transformProfile(response.data),
      photoUrl: response.data?.profilePhoto || response.data?.url,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Failed to upload photo',
      code: 'UPLOAD_ERROR',
    };
  }
};

/**
 * Get emergency contacts
 * @returns {Promise<{success: boolean, contacts?: EmergencyContact[], error?: string}>}
 * 
 * Requirements: 9.3
 */
export const getEmergencyContacts = async () => {
  const response = await get('/api/profile/emergency-contacts');
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to get emergency contacts',
      code: response.code,
    };
  }
  
  const contacts = (response.data?.contacts || response.data || []).map(transformEmergencyContact);
  
  return {
    success: true,
    contacts,
  };
};

/**
 * Add emergency contact
 * @param {EmergencyContact} contact - Contact to add
 * @returns {Promise<{success: boolean, contact?: EmergencyContact, error?: string}>}
 * 
 * Requirements: 9.3
 */
export const addEmergencyContact = async (contact) => {
  const validation = validateEmergencyContact(contact);
  
  if (!validation.valid) {
    return {
      success: false,
      error: validation.errors.join(', '),
      code: 'VALIDATION_ERROR',
    };
  }
  
  const response = await post('/api/profile/emergency-contacts', {
    name: contact.name.trim(),
    phone: contact.phone.trim(),
    relationship: contact.relationship.trim(),
  });
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to add emergency contact',
      code: response.code,
    };
  }
  
  return {
    success: true,
    contact: transformEmergencyContact(response.data?.contact || response.data),
  };
};

/**
 * Update emergency contact
 * @param {string} contactId - Contact ID to update
 * @param {EmergencyContact} contact - Updated contact data
 * @returns {Promise<{success: boolean, contact?: EmergencyContact, error?: string}>}
 * 
 * Requirements: 9.3
 */
export const updateEmergencyContact = async (contactId, contact) => {
  if (!contactId) {
    return {
      success: false,
      error: 'Contact ID is required',
      code: 'INVALID_CONTACT_ID',
    };
  }
  
  const validation = validateEmergencyContact(contact);
  
  if (!validation.valid) {
    return {
      success: false,
      error: validation.errors.join(', '),
      code: 'VALIDATION_ERROR',
    };
  }
  
  const response = await put(`/api/profile/emergency-contacts/${contactId}`, {
    name: contact.name.trim(),
    phone: contact.phone.trim(),
    relationship: contact.relationship.trim(),
  });
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to update emergency contact',
      code: response.code,
    };
  }
  
  return {
    success: true,
    contact: transformEmergencyContact(response.data?.contact || response.data),
  };
};

/**
 * Delete emergency contact
 * @param {string} contactId - Contact ID to delete
 * @returns {Promise<{success: boolean, error?: string}>}
 * 
 * Requirements: 9.3
 */
export const deleteEmergencyContact = async (contactId) => {
  if (!contactId) {
    return {
      success: false,
      error: 'Contact ID is required',
      code: 'INVALID_CONTACT_ID',
    };
  }
  
  const response = await del(`/api/profile/emergency-contacts/${contactId}`);
  
  if (!response.success) {
    return {
      success: false,
      error: response.error || 'Failed to delete emergency contact',
      code: response.code,
    };
  }
  
  return {
    success: true,
  };
};

/**
 * Validate emergency contact data
 * @param {EmergencyContact} contact - Contact to validate
 * @returns {{valid: boolean, errors: string[]}}
 */
export const validateEmergencyContact = (contact) => {
  const errors = [];
  
  if (!contact) {
    errors.push('Contact data is required');
    return { valid: false, errors };
  }
  
  if (!contact.name || typeof contact.name !== 'string' || contact.name.trim().length === 0) {
    errors.push('Contact name is required');
  }
  
  if (!contact.phone || typeof contact.phone !== 'string' || contact.phone.trim().length === 0) {
    errors.push('Contact phone is required');
  } else {
    // Basic phone validation - at least 10 digits
    const phoneDigits = contact.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      errors.push('Phone number must have at least 10 digits');
    }
  }
  
  if (!contact.relationship || typeof contact.relationship !== 'string' || contact.relationship.trim().length === 0) {
    errors.push('Relationship is required');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Apply a sequence of CRUD operations to a contacts list
 * Used for testing CRUD consistency
 * @param {EmergencyContact[]} initialContacts - Initial contacts list
 * @param {Array<{type: 'add'|'edit'|'delete', contact?: EmergencyContact, id?: string}>} operations - Operations to apply
 * @returns {EmergencyContact[]} - Final contacts list
 */
export const applyContactOperations = (initialContacts, operations) => {
  let contacts = [...initialContacts];
  let nextId = initialContacts.length + 1;
  
  for (const op of operations) {
    switch (op.type) {
      case 'add':
        if (op.contact) {
          contacts.push({
            ...op.contact,
            id: op.contact.id || `contact_${nextId++}`,
          });
        }
        break;
      case 'edit':
        if (op.id && op.contact) {
          const index = contacts.findIndex(c => c.id === op.id);
          if (index !== -1) {
            contacts[index] = {
              ...contacts[index],
              ...op.contact,
              id: op.id,
            };
          }
        }
        break;
      case 'delete':
        if (op.id) {
          contacts = contacts.filter(c => c.id !== op.id);
        }
        break;
    }
  }
  
  return contacts;
};

/**
 * Transform API profile response to mobile app format
 * @param {Object} data - Raw profile from API
 * @returns {Profile}
 */
const transformProfile = (data) => {
  if (!data) return null;
  
  return {
    id: data._id || data.id,
    name: data.name,
    phone: data.phone,
    email: data.email,
    profilePhoto: data.profilePhoto || data.photo,
    role: data.role || 'passenger',
    emergencyContacts: (data.emergencyContacts || []).map(transformEmergencyContact),
    biometricsEnabled: data.biometricsEnabled || false,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

/**
 * Transform emergency contact from API
 * @param {Object} contact - Raw contact from API
 * @returns {EmergencyContact}
 */
const transformEmergencyContact = (contact) => {
  if (!contact) return null;
  
  return {
    id: contact._id || contact.id,
    name: contact.name,
    phone: contact.phone,
    relationship: contact.relationship,
  };
};

export default {
  validateProfileName,
  validateEmail,
  validateProfileUpdate,
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  getEmergencyContacts,
  addEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  validateEmergencyContact,
  applyContactOperations,
};
