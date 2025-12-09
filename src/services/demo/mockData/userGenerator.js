/**
 * User/Driver Generator for Demo Mode
 * 
 * Generates realistic passenger and driver profiles with Indian market data.
 * Includes vehicle details for drivers.
 * Requirements: 4.1, 5.1, 5.2
 */

import {
  IndianFirstNames,
  IndianLastNames,
  IndianVehicles,
  VehicleTypes,
  VehicleColors,
  IndianStateCodes,
} from './indianData';

/**
 * Get a random element from an array
 * @param {Array} array - Array to pick from
 * @returns {*} Random element
 */
const getRandomElement = (array) => {
  return array[Math.floor(Math.random() * array.length)];
};

/**
 * Get a random integer between min and max (inclusive)
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {number} Random integer
 */
const getRandomInt = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Generate a random Indian phone number
 * @returns {string} Phone number with +91 prefix
 */
export const generatePhoneNumber = () => {
  // Indian mobile numbers start with 6, 7, 8, or 9
  const firstDigit = getRandomElement(['6', '7', '8', '9']);
  const remainingDigits = Array.from({ length: 9 }, () => getRandomInt(0, 9)).join('');
  return `+91${firstDigit}${remainingDigits}`;
};

/**
 * Generate a random email based on name
 * @param {string} firstName - First name
 * @param {string} lastName - Last name
 * @returns {string} Email address
 */
export const generateEmail = (firstName, lastName) => {
  const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];
  const domain = getRandomElement(domains);
  const randomNum = getRandomInt(1, 999);
  return `${firstName.toLowerCase()}.${lastName.toLowerCase()}${randomNum}@${domain}`;
};

/**
 * Generate an Indian name
 * @returns {Object} Name object with firstName, lastName, fullName
 */
export const generateName = () => {
  const firstName = getRandomElement(IndianFirstNames);
  const lastName = getRandomElement(IndianLastNames);
  return {
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`,
  };
};


/**
 * Generate a vehicle for a driver
 * @returns {Object} Vehicle object with all details
 */
export const generateVehicle = () => {
  const vehicleEntry = getRandomElement(IndianVehicles);
  const make = vehicleEntry.make;
  const model = getRandomElement(vehicleEntry.models);
  const type = getRandomElement(VehicleTypes);
  const color = getRandomElement(VehicleColors);
  
  // Generate Indian license plate
  const stateCode = getRandomElement(IndianStateCodes);
  const districtCode = String(getRandomInt(1, 99)).padStart(2, '0');
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const letterPart = letters[getRandomInt(0, letters.length - 1)] + letters[getRandomInt(0, letters.length - 1)];
  const numberPart = String(getRandomInt(1000, 9999));
  const plateNumber = `${stateCode}${districtCode}${letterPart}${numberPart}`;
  
  // Seats based on vehicle type
  const seatsByType = {
    sedan: 4,
    hatchback: 4,
    suv: 6,
    muv: 7,
  };
  
  return {
    type,
    make,
    model,
    year: getRandomInt(2018, 2024),
    color,
    plateNumber,
    seats: seatsByType[type] || 4,
  };
};

/**
 * Generate driver documents (all verified for demo)
 * @returns {Object} Documents object with verification status
 */
export const generateDriverDocuments = () => {
  return {
    license: {
      status: 'verified',
      uploadedAt: new Date(Date.now() - getRandomInt(30, 365) * 24 * 60 * 60 * 1000).toISOString(),
      verifiedAt: new Date(Date.now() - getRandomInt(1, 29) * 24 * 60 * 60 * 1000).toISOString(),
    },
    registration: {
      status: 'verified',
      uploadedAt: new Date(Date.now() - getRandomInt(30, 365) * 24 * 60 * 60 * 1000).toISOString(),
      verifiedAt: new Date(Date.now() - getRandomInt(1, 29) * 24 * 60 * 60 * 1000).toISOString(),
    },
    insurance: {
      status: 'verified',
      uploadedAt: new Date(Date.now() - getRandomInt(30, 365) * 24 * 60 * 60 * 1000).toISOString(),
      verifiedAt: new Date(Date.now() - getRandomInt(1, 29) * 24 * 60 * 60 * 1000).toISOString(),
    },
    permit: {
      status: 'verified',
      uploadedAt: new Date(Date.now() - getRandomInt(30, 365) * 24 * 60 * 60 * 1000).toISOString(),
      verifiedAt: new Date(Date.now() - getRandomInt(1, 29) * 24 * 60 * 60 * 1000).toISOString(),
    },
  };
};

/**
 * Generate emergency contacts
 * @param {number} count - Number of contacts (default 2)
 * @returns {Array} Array of emergency contact objects
 */
export const generateEmergencyContacts = (count = 2) => {
  const relations = ['Spouse', 'Parent', 'Sibling', 'Friend', 'Relative'];
  const contacts = [];
  
  for (let i = 0; i < count; i++) {
    const name = generateName();
    contacts.push({
      name: name.fullName,
      phone: generatePhoneNumber(),
      relation: getRandomElement(relations),
    });
  }
  
  return contacts;
};

/**
 * Generate a passenger user profile
 * @param {Object} options - Optional overrides
 * @returns {Object} Passenger user object
 */
export const generatePassenger = (options = {}) => {
  const name = generateName();
  const phone = options.phone || generatePhoneNumber();
  const email = generateEmail(name.firstName, name.lastName);
  const now = new Date().toISOString();
  
  return {
    _id: options._id || `demo-passenger-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: name.fullName,
    firstName: name.firstName,
    lastName: name.lastName,
    phone,
    email,
    role: 'passenger',
    profilePhoto: null,
    emergencyContacts: generateEmergencyContacts(2),
    verified: true,
    createdAt: options.createdAt || now,
    updatedAt: now,
  };
};


/**
 * Generate a driver user profile
 * @param {Object} options - Optional overrides
 * @returns {Object} Driver user object with vehicle and documents
 */
export const generateDriverProfile = (options = {}) => {
  const name = generateName();
  const phone = options.phone || generatePhoneNumber();
  const email = generateEmail(name.firstName, name.lastName);
  const vehicle = options.vehicle || generateVehicle();
  const now = new Date().toISOString();
  
  return {
    _id: options._id || `demo-driver-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name: name.fullName,
    firstName: name.firstName,
    lastName: name.lastName,
    phone,
    email,
    role: 'driver',
    profilePhoto: null,
    rating: parseFloat((3.5 + Math.random() * 1.5).toFixed(1)), // 3.5 to 5.0
    totalTrips: getRandomInt(10, 500),
    verified: true,
    documents: generateDriverDocuments(),
    vehicle,
    emergencyContacts: generateEmergencyContacts(2),
    createdAt: options.createdAt || now,
    updatedAt: now,
  };
};

/**
 * Generate a user based on role
 * @param {'passenger'|'driver'} role - User role
 * @param {Object} options - Optional overrides
 * @returns {Object} User object
 */
export const generateUser = (role = 'passenger', options = {}) => {
  if (role === 'driver') {
    return generateDriverProfile(options);
  }
  return generatePassenger(options);
};

/**
 * Pre-defined demo users for consistent testing
 */
export const DemoUsers = {
  passenger: {
    _id: 'demo-passenger-001',
    name: 'Rahul Sharma',
    firstName: 'Rahul',
    lastName: 'Sharma',
    phone: '+919876543210',
    email: 'rahul.demo@hushryd.com',
    role: 'passenger',
    profilePhoto: null,
    emergencyContacts: [
      { name: 'Priya Sharma', phone: '+919876543211', relation: 'Spouse' },
      { name: 'Amit Sharma', phone: '+919876543212', relation: 'Sibling' },
    ],
    verified: true,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
  driver: {
    _id: 'demo-driver-001',
    name: 'Amit Kumar',
    firstName: 'Amit',
    lastName: 'Kumar',
    phone: '+919876543220',
    email: 'amit.driver@hushryd.com',
    role: 'driver',
    profilePhoto: null,
    rating: 4.8,
    totalTrips: 156,
    verified: true,
    documents: {
      license: { status: 'verified', uploadedAt: '2024-06-01T00:00:00.000Z', verifiedAt: '2024-06-02T00:00:00.000Z' },
      registration: { status: 'verified', uploadedAt: '2024-06-01T00:00:00.000Z', verifiedAt: '2024-06-02T00:00:00.000Z' },
      insurance: { status: 'verified', uploadedAt: '2024-06-01T00:00:00.000Z', verifiedAt: '2024-06-02T00:00:00.000Z' },
      permit: { status: 'verified', uploadedAt: '2024-06-01T00:00:00.000Z', verifiedAt: '2024-06-02T00:00:00.000Z' },
    },
    vehicle: {
      type: 'sedan',
      make: 'Maruti Suzuki',
      model: 'Dzire',
      year: 2022,
      color: 'White',
      plateNumber: 'MH12AB1234',
      seats: 4,
    },
    emergencyContacts: [
      { name: 'Sunita Kumar', phone: '+919876543221', relation: 'Spouse' },
    ],
    createdAt: '2024-06-01T00:00:00.000Z',
    updatedAt: '2024-06-01T00:00:00.000Z',
  },
};

/**
 * Get demo user by role
 * @param {'passenger'|'driver'} role - User role
 * @returns {Object} Demo user object
 */
export const getDemoUser = (role = 'passenger') => {
  return { ...DemoUsers[role] };
};

export default {
  generatePhoneNumber,
  generateEmail,
  generateName,
  generateVehicle,
  generateDriverDocuments,
  generateEmergencyContacts,
  generatePassenger,
  generateDriverProfile,
  generateUser,
  getDemoUser,
  DemoUsers,
};
