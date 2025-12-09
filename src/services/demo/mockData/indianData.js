/**
 * Indian Market Data Constants for Demo Mode
 * 
 * Contains realistic Indian cities, names, and vehicle data for mock generation.
 * Requirements: 4.1, 4.2, 4.5
 */

/**
 * Indian cities with coordinates
 * Coordinates are within India bounds (lat: 6.5-35.5, lng: 68-97)
 */
export const IndianCities = [
  { name: 'Mumbai', state: 'Maharashtra', lat: 19.0760, lng: 72.8777 },
  { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { name: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.2090 },
  { name: 'Bangalore', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.3850, lng: 78.4867 },
  { name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { name: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { name: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { name: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { name: 'Chandigarh', state: 'Punjab', lat: 30.7333, lng: 76.7794 },
  { name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { name: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366 },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { name: 'Mysore', state: 'Karnataka', lat: 12.2958, lng: 76.6394 },
];

/**
 * India geographic bounds for coordinate validation
 */
export const IndiaBounds = {
  lat: { min: 6.5, max: 35.5 },
  lng: { min: 68, max: 97 },
};

/**
 * Indian first names (gender-neutral selection)
 */
export const IndianFirstNames = [
  'Rahul', 'Amit', 'Priya', 'Sneha', 'Vikram',
  'Anjali', 'Rajesh', 'Pooja', 'Suresh', 'Kavita',
  'Arjun', 'Neha', 'Sanjay', 'Deepika', 'Arun',
  'Meera', 'Kiran', 'Ravi', 'Sunita', 'Manoj',
  'Divya', 'Ashok', 'Lakshmi', 'Venkat', 'Ananya',
];

/**
 * Indian last names
 */
export const IndianLastNames = [
  'Sharma', 'Patel', 'Kumar', 'Singh', 'Gupta',
  'Verma', 'Reddy', 'Nair', 'Joshi', 'Mehta',
  'Rao', 'Iyer', 'Pillai', 'Desai', 'Shah',
  'Agarwal', 'Mishra', 'Chatterjee', 'Banerjee', 'Das',
];

/**
 * Combined Indian names object for easy access
 */
export const IndianNames = {
  firstNames: IndianFirstNames,
  lastNames: IndianLastNames,
};


/**
 * Indian vehicle makes and models
 * Popular vehicles in the Indian market
 */
export const IndianVehicles = [
  { make: 'Maruti Suzuki', models: ['Swift', 'Dzire', 'Ertiga', 'Baleno', 'Wagon R', 'Alto'] },
  { make: 'Hyundai', models: ['i20', 'Creta', 'Verna', 'Venue', 'Grand i10', 'Aura'] },
  { make: 'Honda', models: ['City', 'Amaze', 'WR-V', 'Jazz'] },
  { make: 'Tata', models: ['Nexon', 'Harrier', 'Safari', 'Altroz', 'Tiago', 'Punch'] },
  { make: 'Mahindra', models: ['XUV700', 'Scorpio', 'Thar', 'XUV300', 'Bolero'] },
  { make: 'Toyota', models: ['Innova', 'Fortuner', 'Glanza', 'Urban Cruiser'] },
  { make: 'Kia', models: ['Seltos', 'Sonet', 'Carens', 'Carnival'] },
  { make: 'Skoda', models: ['Kushaq', 'Slavia', 'Octavia'] },
  { make: 'Volkswagen', models: ['Virtus', 'Taigun', 'Polo'] },
  { make: 'MG', models: ['Hector', 'Astor', 'ZS EV', 'Gloster'] },
];

/**
 * Vehicle types available
 */
export const VehicleTypes = ['sedan', 'suv', 'hatchback', 'muv'];

/**
 * Common vehicle colors in India
 */
export const VehicleColors = [
  'White', 'Silver', 'Black', 'Grey', 'Red',
  'Blue', 'Brown', 'Beige', 'Orange', 'Green',
];

/**
 * Indian state codes for license plates
 */
export const IndianStateCodes = [
  'MH', 'DL', 'KA', 'TN', 'GJ', 'RJ', 'UP', 'WB',
  'AP', 'TS', 'KL', 'MP', 'HR', 'PB', 'OR', 'BR',
];

/**
 * Helper function to check if coordinates are within India bounds
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @returns {boolean} Whether coordinates are within India
 */
export const isWithinIndiaBounds = (lat, lng) => {
  return (
    lat >= IndiaBounds.lat.min &&
    lat <= IndiaBounds.lat.max &&
    lng >= IndiaBounds.lng.min &&
    lng <= IndiaBounds.lng.max
  );
};

/**
 * Helper function to check if a name is from the Indian name pool
 * @param {string} firstName - First name to check
 * @param {string} lastName - Last name to check
 * @returns {boolean} Whether both names are from the Indian pool
 */
export const isIndianName = (firstName, lastName) => {
  return (
    IndianFirstNames.includes(firstName) &&
    IndianLastNames.includes(lastName)
  );
};

/**
 * Helper function to check if a vehicle is from the Indian market
 * @param {string} make - Vehicle make
 * @param {string} model - Vehicle model
 * @returns {boolean} Whether vehicle is from Indian market list
 */
export const isIndianVehicle = (make, model) => {
  const vehicleEntry = IndianVehicles.find((v) => v.make === make);
  if (!vehicleEntry) return false;
  return vehicleEntry.models.includes(model);
};

export default {
  IndianCities,
  IndiaBounds,
  IndianFirstNames,
  IndianLastNames,
  IndianNames,
  IndianVehicles,
  VehicleTypes,
  VehicleColors,
  IndianStateCodes,
  isWithinIndiaBounds,
  isIndianName,
  isIndianVehicle,
};
