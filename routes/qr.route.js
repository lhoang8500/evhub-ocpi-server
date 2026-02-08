/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const qrController = require('../controllers/qr.controller');
const { validate } = require('../middlewares/validator');
const qrSchemas = require('../validators/qr.schema');

/**
 * QR Resolution Routes
 * Base path: /api/v1/qr
 */

/**
 * POST /api/v1/qr/resolve
 * Resolve QR code to OCPI identifiers
 * 
 * Request body:
 * {
 *   "qr_code": "EVBOX-LOC123-EVSE456-CONN1"
 * }
 */
router.post('/resolve', 
    validate(qrSchemas.resolveQR), 
    qrController.resolveQR.bind(qrController)
);

module.exports = router;
