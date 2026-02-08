/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middlewares/auth');

/**
 * User Routes
 * Base path: /api/v1/user
 */

// Public routes (no authentication)
router.post('/login', userController.login.bind(userController));

// Protected routes (authentication required)
router.post('/logout', authenticate, userController.logout.bind(userController));
router.get('/profile', authenticate, userController.getProfile.bind(userController));
router.put('/profile', authenticate, userController.updateProfile.bind(userController));
router.post('/change-password', authenticate, userController.changePassword.bind(userController));

// Admin routes (authentication + authorization required)
router.get('/list', 
    authenticate, 
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    userController.listUsers.bind(userController)
);

router.post('/create',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    userController.createUser.bind(userController)
);

router.put('/:user_id',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    userController.updateUser.bind(userController)
);

router.delete('/:user_id',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    userController.deleteUser.bind(userController)
);

module.exports = router;
