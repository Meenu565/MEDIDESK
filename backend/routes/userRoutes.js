const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const userController = require('../controllers/userController');
const { check } = require('express-validator');

// @route   GET api/users
router.get('/', auth, userController.getAllUsers);

// @route   GET api/users/doctors
router.get('/doctors', auth, userController.getAllDoctors);

// @route   PUT api/users/profile
router.put('/profile', auth, [check('name', 'Name is required').not().isEmpty()], userController.updateUserProfile);

// @route   PUT api/users/change-password
router.put('/change-password', auth, [
    check('oldPassword', 'Old password is required').exists(),
    // --- NEW PASSWORD COMPLEXITY VALIDATION ---
    check('newPassword', 'New password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character')
      .isLength({ min: 8 })
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
], userController.changePassword);

// @route   GET api/users/:id
router.get('/:id', auth, userController.getUserById);

// @route   DELETE api/users/:id
router.delete('/:id', auth, userController.deleteUser);

module.exports = router;