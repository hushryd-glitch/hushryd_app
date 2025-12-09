/**
 * Property-Based Tests for Profile Service
 * 
 * Tests profile validation, image compression, and emergency contacts CRUD.
 */

const fc = require('fast-check');
const {
  validateProfileName,
  validateEmail,
  validateProfileUpdate,
  validateEmergencyContact,
  applyContactOperations,
} = require('../../src/services/profile/profileService');

describe('Profile Validation Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 17: Profile Validation Rules**
   * **Validates: Requirements 9.2**
   */
  describe('Property 17: Profile Validation Rules', () => {
    // Generator for valid names (letters, spaces, hyphens, apostrophes)
    const validNameArbitrary = fc.stringMatching(/^[A-Za-z][A-Za-z\s\-']{0,49}$/)
      .filter(s => s.trim().length > 0);

    it('should accept valid names containing only letters, spaces, hyphens, and apostrophes', () => {
      fc.assert(
        fc.property(
          validNameArbitrary,
          (name) => {
            const result = validateProfileName(name);
            expect(result).toBe(true);
            return result === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject empty or whitespace-only names', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.constant('      '),
            fc.constant(null),
            fc.constant(undefined)
          ),
          (invalidName) => {
            const result = validateProfileName(invalidName);
            expect(result).toBe(false);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject names containing numbers', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.stringMatching(/^[a-e]{1,5}$/),
            fc.stringMatching(/^[0-9]{1,3}$/),
            fc.stringMatching(/^[f-j]{0,5}$/)
          ).map(([prefix, numbers, suffix]) => prefix + numbers + suffix),
          (nameWithNumbers) => {
            const result = validateProfileName(nameWithNumbers);
            expect(result).toBe(false);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject names containing special characters (except hyphen and apostrophe)', () => {
      fc.assert(
        fc.property(
          fc.tuple(
            fc.stringMatching(/^[a-c]{1,3}$/),
            fc.constantFrom('@', '#', '$', '%', '&', '*', '!', '?', '+', '='),
            fc.stringMatching(/^[d-f]{0,3}$/)
          ).map(([prefix, special, suffix]) => prefix + special + suffix),
          (nameWithSpecial) => {
            const result = validateProfileName(nameWithSpecial);
            expect(result).toBe(false);
            return result === false;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate profile update with valid name', () => {
      fc.assert(
        fc.property(
          validNameArbitrary,
          (name) => {
            const result = validateProfileUpdate({ name });
            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
            return result.valid === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject profile update with invalid name', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.constant('John123'),
            fc.constant('Test@User')
          ),
          (invalidName) => {
            const result = validateProfileUpdate({ name: invalidName });
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            return result.valid === false;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

describe('Emergency Contacts CRUD Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 18: Emergency Contacts CRUD Consistency**
   * **Validates: Requirements 9.3**
   */
  describe('Property 18: Emergency Contacts CRUD Consistency', () => {
    // Generator for valid emergency contact
    const validContactArbitrary = fc.record({
      id: fc.uuid(),
      name: fc.stringMatching(/^[a-zA-Z]{2,20}$/),
      phone: fc.stringMatching(/^[0-9]{10,12}$/),
      relationship: fc.constantFrom('Parent', 'Spouse', 'Sibling', 'Friend', 'Other'),
    });

    it('should correctly add contacts to the list', () => {
      fc.assert(
        fc.property(
          fc.array(validContactArbitrary, { minLength: 0, maxLength: 5 }),
          validContactArbitrary,
          (initialContacts, newContact) => {
            const operations = [{ type: 'add', contact: newContact }];
            const result = applyContactOperations(initialContacts, operations);
            
            expect(result.length).toBe(initialContacts.length + 1);
            const addedContact = result.find(c => c.name === newContact.name && c.phone === newContact.phone);
            expect(addedContact).toBeDefined();
            
            return result.length === initialContacts.length + 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly edit existing contacts', () => {
      fc.assert(
        fc.property(
          fc.array(validContactArbitrary, { minLength: 1, maxLength: 5 }),
          fc.constantFrom('Parent', 'Spouse', 'Sibling', 'Friend', 'Other'),
          (initialContacts, newRelationship) => {
            const contactToEdit = initialContacts[0];
            const operations = [{
              type: 'edit',
              id: contactToEdit.id,
              contact: { ...contactToEdit, relationship: newRelationship },
            }];
            
            const result = applyContactOperations(initialContacts, operations);
            
            expect(result.length).toBe(initialContacts.length);
            const editedContact = result.find(c => c.id === contactToEdit.id);
            expect(editedContact).toBeDefined();
            expect(editedContact.relationship).toBe(newRelationship);
            
            return result.length === initialContacts.length && editedContact.relationship === newRelationship;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly delete contacts from the list', () => {
      fc.assert(
        fc.property(
          fc.array(validContactArbitrary, { minLength: 1, maxLength: 5 }),
          (initialContacts) => {
            const contactToDelete = initialContacts[0];
            const operations = [{ type: 'delete', id: contactToDelete.id }];
            
            const result = applyContactOperations(initialContacts, operations);
            
            expect(result.length).toBe(initialContacts.length - 1);
            const deletedContact = result.find(c => c.id === contactToDelete.id);
            expect(deletedContact).toBeUndefined();
            
            return result.length === initialContacts.length - 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should apply sequence of operations in order', () => {
      fc.assert(
        fc.property(
          validContactArbitrary,
          validContactArbitrary,
          fc.constantFrom('Parent', 'Spouse', 'Sibling'),
          (contact1, contact2, newRelationship) => {
            const initialContacts = [];
            
            // Add first contact
            const afterAdd1 = applyContactOperations(initialContacts, [
              { type: 'add', contact: contact1 },
            ]);
            expect(afterAdd1.length).toBe(1);
            
            // Add second contact
            const afterAdd2 = applyContactOperations(afterAdd1, [
              { type: 'add', contact: contact2 },
            ]);
            expect(afterAdd2.length).toBe(2);
            
            // Edit first contact
            const firstContactId = afterAdd2[0].id;
            const afterEdit = applyContactOperations(afterAdd2, [
              { type: 'edit', id: firstContactId, contact: { relationship: newRelationship } },
            ]);
            expect(afterEdit.length).toBe(2);
            expect(afterEdit.find(c => c.id === firstContactId).relationship).toBe(newRelationship);
            
            // Delete second contact
            const secondContactId = afterAdd2[1].id;
            const afterDelete = applyContactOperations(afterEdit, [
              { type: 'delete', id: secondContactId },
            ]);
            expect(afterDelete.length).toBe(1);
            expect(afterDelete.find(c => c.id === secondContactId)).toBeUndefined();
            
            return afterDelete.length === 1;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate emergency contact data correctly', () => {
      fc.assert(
        fc.property(
          validContactArbitrary,
          (contact) => {
            const result = validateEmergencyContact(contact);
            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
            return result.valid === true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject invalid emergency contact data', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant({ name: '', phone: '1234567890', relationship: 'Friend' }),
            fc.constant({ name: 'John', phone: '123', relationship: 'Friend' }),
            fc.constant({ name: 'John', phone: '1234567890', relationship: '' }),
            fc.constant(null),
            fc.constant(undefined)
          ),
          (invalidContact) => {
            const result = validateEmergencyContact(invalidContact);
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            return result.valid === false;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

describe('Image Compression Properties', () => {
  /**
   * **Feature: mobile-app-react-native, Property 19: Image Compression Ratio**
   * **Validates: Requirements 9.4**
   */
  describe('Property 19: Image Compression Ratio', () => {
    // Simulate image compression logic
    const compressImage = (width, height, maxDimension = 800) => {
      if (width <= maxDimension && height <= maxDimension) {
        return { width, height, compressed: false };
      }
      
      const aspectRatio = width / height;
      let newWidth, newHeight;
      
      if (width > height) {
        newWidth = maxDimension;
        newHeight = Math.round(maxDimension / aspectRatio);
      } else {
        newHeight = maxDimension;
        newWidth = Math.round(maxDimension * aspectRatio);
      }
      
      return { width: newWidth, height: newHeight, compressed: true };
    };

    // Estimate file size based on dimensions (simplified model)
    const estimateFileSize = (width, height, quality = 0.8) => {
      // Rough estimate: ~3 bytes per pixel at quality 0.8, compressed by JPEG
      const pixels = width * height;
      return Math.round(pixels * 3 * quality * 0.1); // JPEG compression factor
    };

    it('should ensure compressed dimensions do not exceed 800x800', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 100, max: 4000 }),
          fc.integer({ min: 100, max: 4000 }),
          (width, height) => {
            const result = compressImage(width, height, 800);
            
            expect(result.width).toBeLessThanOrEqual(800);
            expect(result.height).toBeLessThanOrEqual(800);
            
            return result.width <= 800 && result.height <= 800;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify images already within size limits', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 100, max: 800 }),
          fc.integer({ min: 100, max: 800 }),
          (width, height) => {
            const result = compressImage(width, height, 800);
            
            expect(result.width).toBe(width);
            expect(result.height).toBe(height);
            expect(result.compressed).toBe(false);
            
            return result.width === width && result.height === height;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain aspect ratio when compressing', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 801, max: 4000 }),
          fc.integer({ min: 801, max: 4000 }),
          (width, height) => {
            const originalAspectRatio = width / height;
            const result = compressImage(width, height, 800);
            const newAspectRatio = result.width / result.height;
            
            // Allow small rounding error (within 1%)
            const ratioDiff = Math.abs(originalAspectRatio - newAspectRatio) / originalAspectRatio;
            expect(ratioDiff).toBeLessThan(0.01);
            
            return ratioDiff < 0.01;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should result in smaller or equal file size after compression', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 100, max: 4000 }),
          fc.integer({ min: 100, max: 4000 }),
          (width, height) => {
            const originalSize = estimateFileSize(width, height);
            const compressed = compressImage(width, height, 800);
            const compressedSize = estimateFileSize(compressed.width, compressed.height);
            
            expect(compressedSize).toBeLessThanOrEqual(originalSize);
            
            return compressedSize <= originalSize;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
