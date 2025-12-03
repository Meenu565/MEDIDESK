const express = require('express');
const router = express.Router();
const { check, body } = require('express-validator'); // Import 'body' for conditional validation
const authController = require('../controllers/authController');

// @route   POST api/auth/register
// @desc    Register a user with advanced validation
router.post(
  '/register',
  [
    check('name', 'Name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),

    // --- NEW CONDITIONAL VALIDATION ---
    check('role', 'A valid role is required').isIn(['patient', 'doctor', 'admin']),

    // If role is 'patient', dateOfBirth is required
    body('dateOfBirth').if(body('role').equals('patient')).not().isEmpty().withMessage('Date of Birth is required for patients.'),

    // If role is 'doctor', specialization and licenseNumber are required
    body('specialization').if(body('role').equals('doctor')).not().isEmpty().withMessage('Specialization is required for doctors.'),
    body('licenseNumber').if(body('role').equals('doctor')).not().isEmpty().withMessage('Medical License Number is required for doctors.'),
  ],
  authController.register
);

// @route   POST api/auth/login
// @desc    Authenticate user & get token
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists(),
  ],
  authController.login
);

module.exports = router;