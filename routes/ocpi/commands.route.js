/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const CommandsController = require('../../controllers/ocpi/commands.controller');
const { verifyOCPIToken } = require('../../middlewares/authorization');
const { rateLimiter } = require('../../middlewares/log');

/**
 * Commands Routes
 * OCPI 2.2.1 Commands Module
 * 
 * Hub-initiated endpoints (Hub sends commands to CPO)
 */

// Internal Hub API - Send commands to CPO
router.post('/start-session', CommandsController.startSession);
router.post('/stop-session', CommandsController.stopSession);
router.post('/reserve-now', CommandsController.reserveNow);
router.post('/unlock-connector', CommandsController.unlockConnector);
router.post('/cancel-reservation', CommandsController.cancelReservation);

// Get command status
router.get('/:command_id', CommandsController.getCommand);

// List all commands (with filters)
router.get('/', CommandsController.listCommands);

module.exports = router;
