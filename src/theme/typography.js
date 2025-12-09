/**
 * HushRyd Design System Typography Scale
 * 
 * Consistent typography scale with fontSize, fontWeight, and lineHeight
 * Requirements: 4.3
 */

const typography = {
  // Heading styles
  h1: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
  },
  h2: {
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600',
    lineHeight: 28,
  },
  
  // Body text styles
  body1: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  body2: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  
  // Caption and button styles
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  button: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
  },
  
  // Additional utility styles
  label: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  overline: {
    fontSize: 10,
    fontWeight: '600',
    lineHeight: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
};

module.exports = {
  typography,
};
