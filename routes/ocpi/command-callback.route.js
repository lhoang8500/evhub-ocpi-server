/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const CommandsController = require('../../controllers/ocpi/commands.controller');
const { verifyOCPIToken } = require('../../middlewares/ocpi/ocpi.auth');

/**
 * Command Callback Routes
 * OCPI 2.2.1 Commands Module - Async Result Callback
 * 
 * CPO calls these endpoints to send command results back to Hub
 * Format: POST /ocpi/2.2.1/commands/:command_type/:command_id
 */

// Apply OCPI authentication middleware
router.use(verifyOCPIToken);

// Async command result callback from CPO
router.post('/:command_type/:command_id', CommandsController.handleCommandResult);

module.exports = router;
