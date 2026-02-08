/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const CDRsController = require('../../controllers/ocpi/cdrs.controller');
const { verifyOCPIToken } = require('../../middlewares/ocpi/ocpi.auth');
const rateLimiter = require('../../middlewares/ocpi/rate.limiter');

/**
 * CDRs Routes - OCPI 2.2.1
 * Sender Interface (CPO → Hub)
 * 
 * Base path: /ocpi/sender/2.2.1/cdrs
 */

// Apply middleware to all routes
router.use(verifyOCPIToken);
router.use(rateLimiter);

/**
 * GET /ocpi/sender/2.2.1/cdrs
 * Retrieve list of CDRs
 * 
 * Query params:
 * - offset: Pagination offset
 * - limit: Pagination limit
 * - date_from: Filter by last_updated >= date_from
 * - date_to: Filter by last_updated <= date_to
 */
router.get('/', CDRsController.getCDRs);

/**
 * GET /ocpi/sender/2.2.1/cdrs/:countryCode/:partyId/:cdrId
 * Retrieve a specific CDR
 * 
 * Path params:
 * - countryCode: ISO-3166 alpha-2 country code
 * - partyId: CPO party identifier (3 chars)
 * - cdrId: CDR identifier
 */
router.get('/:countryCode/:partyId/:cdrId', CDRsController.getCDR);

/**
 * POST /ocpi/sender/2.2.1/cdrs
 * Submit a new CDR
 * 
 * Body: Complete CDR object
 * 
 * Note: CDRs are immutable - no PUT/PATCH allowed
 * Once submitted, a CDR cannot be modified
 */
router.post('/', CDRsController.postCDR);

module.exports = router;
