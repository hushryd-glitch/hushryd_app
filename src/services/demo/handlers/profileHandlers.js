/**
 * Mock Profile Handlers for Demo Mode
 * 
 * Handles profile retrieval and updates in demo mode.
 * Requirements: 5.1, 5.2
 */

import demoStateManager from '../demoStateManager';
import { getDemoRole, getRoleUserData } from '../demoConfig';
import { mockSuccess, mockError, registerGetHandler, registerPostHandler, registerPutHandler, registerDeleteHandler } from '../mockApiInterceptor';

/**
 * Handle get profile
 * Returns current demo user profile
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with profile
 */
export const handleGetProfile = async (url, params) => {
  let user = demoStateManager.getCurrentUser();
  
  if (!user) {
    // Try to get user from role
    const role = await getDemoRole();
    if (role) {
      user = getRoleUserData(role);
      demoStateManager.setCurrentUser(user);
    }
  }
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  return mockSuccess({
    user,
    profile: user,
  });
};

/**
 * Handle update profile
 * Updates demo user profile
 * @param {string} url - Request URL
 * @param {Object} data - Profile update data
 * @returns {Object} Mock response with updated profile
 */
export const handleUpdateProfile = async (url, data) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  // Update user fields
  const updatedUser = {
    ...user,
    ...data,
    updatedAt: new Date().toISOString(),
  };
  
  demoStateManager.setCurrentUser(updatedUser);
  
  return mockSuccess({
    user: updatedUser,
    profile: updatedUser,
    message: 'Profile updated successfully',
  });
};

/**
 * Handle get emergency contacts
 * Returns demo user's emergency contacts
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with contacts
 */
export const handleGetEmergencyContacts = async (url, params) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  return mockSuccess({
    contacts: user.emergencyContacts || [],
  });
};

/**
 * Handle add emergency contact
 * Adds a new emergency contact
 * @param {string} url - Request URL
 * @param {Object} data - Contact data
 * @returns {Object} Mock response with updated contacts
 */
export const handleAddEmergencyContact = async (url, data) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  const newContact = {
    _id: `contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: data.name,
    phone: data.phone,
    relation: data.relation || 'Other',
    createdAt: new Date().toISOString(),
  };
  
  const updatedContacts = [...(user.emergencyContacts || []), newContact];
  
  const updatedUser = {
    ...user,
    emergencyContacts: updatedContacts,
    updatedAt: new Date().toISOString(),
  };
  
  demoStateManager.setCurrentUser(updatedUser);
  
  return mockSuccess({
    contact: newContact,
    contacts: updatedContacts,
    message: 'Emergency contact added successfully',
  });
};

/**
 * Handle update emergency contact
 * Updates an existing emergency contact
 * @param {string} url - Request URL
 * @param {Object} data - Contact update data
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response with updated contact
 */
export const handleUpdateEmergencyContact = async (url, data, match) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  // Extract contact ID from URL
  let contactId;
  if (Array.isArray(match) && match[1]) {
    contactId = match[1];
  } else {
    const urlParts = url.split('/');
    contactId = urlParts[urlParts.length - 1];
  }
  
  const contacts = user.emergencyContacts || [];
  const contactIndex = contacts.findIndex(c => c._id === contactId);
  
  if (contactIndex === -1) {
    return mockError('Contact not found', 'CONTACT_NOT_FOUND');
  }
  
  const updatedContact = {
    ...contacts[contactIndex],
    ...data,
    updatedAt: new Date().toISOString(),
  };
  
  contacts[contactIndex] = updatedContact;
  
  const updatedUser = {
    ...user,
    emergencyContacts: contacts,
    updatedAt: new Date().toISOString(),
  };
  
  demoStateManager.setCurrentUser(updatedUser);
  
  return mockSuccess({
    contact: updatedContact,
    contacts,
    message: 'Emergency contact updated successfully',
  });
};

/**
 * Handle delete emergency contact
 * Deletes an emergency contact
 * @param {string} url - Request URL
 * @param {Array|string} match - URL match result
 * @returns {Object} Mock response
 */
export const handleDeleteEmergencyContact = async (url, match) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  // Extract contact ID from URL
  let contactId;
  if (Array.isArray(match) && match[1]) {
    contactId = match[1];
  } else {
    const urlParts = url.split('/');
    contactId = urlParts[urlParts.length - 1];
  }
  
  const contacts = user.emergencyContacts || [];
  const filteredContacts = contacts.filter(c => c._id !== contactId);
  
  if (filteredContacts.length === contacts.length) {
    return mockError('Contact not found', 'CONTACT_NOT_FOUND');
  }
  
  const updatedUser = {
    ...user,
    emergencyContacts: filteredContacts,
    updatedAt: new Date().toISOString(),
  };
  
  demoStateManager.setCurrentUser(updatedUser);
  
  return mockSuccess({
    contacts: filteredContacts,
    message: 'Emergency contact deleted successfully',
  });
};

/**
 * Handle profile photo upload (mock)
 * @param {string} url - Request URL
 * @param {Object} data - Form data
 * @returns {Object} Mock response with photo URL
 */
export const handleUploadProfilePhoto = async (url, data) => {
  const user = demoStateManager.getCurrentUser();
  
  if (!user) {
    return mockError('Not authenticated', 'AUTH_REQUIRED');
  }
  
  // Generate a mock photo URL
  const photoUrl = `https://demo.hushryd.com/photos/profile-${user._id}-${Date.now()}.jpg`;
  
  const updatedUser = {
    ...user,
    profilePhoto: photoUrl,
    updatedAt: new Date().toISOString(),
  };
  
  demoStateManager.setCurrentUser(updatedUser);
  
  return mockSuccess({
    photoUrl,
    user: updatedUser,
    message: 'Profile photo uploaded successfully',
  });
};

/**
 * Handle get driver status
 * Returns driver verification status for demo mode
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with driver status
 */
export const handleGetDriverStatus = async (url, params) => {
  const role = await getDemoRole();
  
  // If user is in driver role, return approved driver status
  if (role === 'driver') {
    return mockSuccess({
      isDriver: true,
      driverId: 'demo-driver-001',
      verificationStatus: 'approved',
      hasVehicle: true,
      hasDocuments: true,
      estimatedReviewTime: null,
    });
  }
  
  // For passenger role, return not registered
  return mockSuccess({
    isDriver: false,
    driverId: null,
    verificationStatus: null,
    hasVehicle: false,
    hasDocuments: false,
  });
};

/**
 * Handle get driver documents
 * Returns mock documents for demo driver
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with documents
 */
export const handleGetDriverDocuments = async (url, params) => {
  const role = await getDemoRole();
  
  if (role !== 'driver') {
    return mockError('Not registered as driver', 'NOT_DRIVER');
  }
  
  // Return mock approved documents
  const documents = [
    {
      _id: 'doc-dl-001',
      type: 'driving_license',
      status: 'approved',
      url: 'https://demo.hushryd.com/docs/driving-license.jpg',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'doc-rc-001',
      type: 'vehicle_rc',
      status: 'approved',
      url: 'https://demo.hushryd.com/docs/vehicle-rc.jpg',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'doc-ins-001',
      type: 'insurance',
      status: 'approved',
      url: 'https://demo.hushryd.com/docs/insurance.jpg',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      _id: 'doc-permit-001',
      type: 'permit',
      status: 'approved',
      url: 'https://demo.hushryd.com/docs/permit.jpg',
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];
  
  return mockSuccess({ documents });
};

/**
 * Handle get driver complete profile
 * Returns complete driver profile for demo mode
 * @param {string} url - Request URL
 * @param {Object} params - Query params
 * @returns {Object} Mock response with profile
 */
export const handleGetDriverCompleteProfile = async (url, params) => {
  const role = await getDemoRole();
  const user = demoStateManager.getCurrentUser();
  
  if (role !== 'driver') {
    return mockError('Not registered as driver', 'NOT_DRIVER');
  }
  
  const profile = {
    driverName: user?.name || 'Demo Driver',
    driverPhone: user?.phone || '+91 98765 43210',
    driverEmail: user?.email || 'driver@demo.hushryd.com',
    licenseNumber: 'DL-1234567890',
    vehicleNumber: 'MH 01 AB 1234',
    vehicleType: 'sedan',
    vehicleMake: 'Maruti Suzuki',
    vehicleModel: 'Swift Dzire',
    vehicleColor: 'White',
    rating: 4.8,
    totalTrips: 156,
    verified: true,
  };
  
  return mockSuccess({ profile });
};

/**
 * Register all profile handlers with the interceptor
 */
export const registerProfileHandlers = () => {
  // Register with /api/ prefix to match actual API calls
  registerGetHandler('/api/profile', handleGetProfile);
  registerPutHandler('/api/profile', handleUpdateProfile);
  registerPostHandler('/api/profile/photo', handleUploadProfilePhoto);
  registerGetHandler('/api/profile/emergency-contacts', handleGetEmergencyContacts);
  registerPostHandler('/api/profile/emergency-contacts', handleAddEmergencyContact);
  registerPutHandler(/^\/api\/profile\/emergency-contacts\/([^/]+)$/, handleUpdateEmergencyContact);
  registerDeleteHandler(/^\/api\/profile\/emergency-contacts\/([^/]+)$/, handleDeleteEmergencyContact);
  
  // Driver-specific endpoints
  registerGetHandler('/driver/status', handleGetDriverStatus);
  registerGetHandler('/driver/documents', handleGetDriverDocuments);
  registerGetHandler('/driver/profile/complete', handleGetDriverCompleteProfile);
  
  // Also register without /api/ prefix for backward compatibility
  registerGetHandler('/profile', handleGetProfile);
  registerPutHandler('/profile', handleUpdateProfile);
  registerPostHandler('/profile/photo', handleUploadProfilePhoto);
  registerGetHandler('/profile/emergency-contacts', handleGetEmergencyContacts);
  registerPostHandler('/profile/emergency-contacts', handleAddEmergencyContact);
  registerPutHandler(/^\/profile\/emergency-contacts\/([^/]+)$/, handleUpdateEmergencyContact);
  registerDeleteHandler(/^\/profile\/emergency-contacts\/([^/]+)$/, handleDeleteEmergencyContact);
};

export default {
  handleGetProfile,
  handleUpdateProfile,
  handleGetEmergencyContacts,
  handleAddEmergencyContact,
  handleUpdateEmergencyContact,
  handleDeleteEmergencyContact,
  handleUploadProfilePhoto,
  handleGetDriverStatus,
  handleGetDriverDocuments,
  handleGetDriverCompleteProfile,
  registerProfileHandlers,
};
