/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const SessionsController = require('../../controllers/ocpi/sessions.controller');
const { verifyOCPIToken } = require('../../middlewares/ocpi/ocpi.auth');
const rateLimiter = require('../../middlewares/ocpi/rate.limiter');

/**
 * OCPI 2.2.1 Sessions Module Routes - Sender Interface
 * 
 * Base path: /ocpi/sender/2.2.1/sessions
 * 
 * Allows CPO to:
 * - Push charging session information to Hub
 * - Update session progress (energy, cost)
 * - Mark sessions as completed
 * 
 * All routes require OCPI authentication via TOKEN_C
 */

// Apply rate limiting to all sessions routes
router.use(rateLimiter);

// Apply OCPI authentication to all routes
router.use(verifyOCPIToken);

/**
 * GET /ocpi/sender/2.2.1/sessions
 * Get list of sessions owned by the authenticated CPO
 * 
 * Query parameters:
 * - offset: Pagination offset (default: 0)
 * - limit: Items per page (default: 50, max: 100)
 * - date_from: Filter by last_updated >= date_from (ISO 8601)
 * - date_to: Filter by last_updated <= date_to (ISO 8601)
 * 
 * Response: Array of Session objects
 */
router.get('/', SessionsController.getSessions);

/**
 * GET /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
 * Get single session by OCPI identifiers
 * 
 * URL parameters:
 * - countryCode: ISO 3166-1 alpha-2 country code (case-insensitive)
 * - partyId: CPO party identifier (case-sensitive)
 * - sessionId: Session identifier
 * 
 * Response: Single Session object
 */
router.get('/:countryCode/:partyId/:sessionId', SessionsController.getSession);

/**
 * PUT /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
 * Create or replace a session
 * 
 * URL parameters:
 * - countryCode: Must match authenticated CPO's country_code
 * - partyId: Must match authenticated CPO's party_id
 * - sessionId: Session identifier
 * 
 * Request body: Full Session object (OCPI 2.2.1 spec)
 * 
 * Response:
 * - 201 Created: New session created
 * - 200 OK: Existing session replaced
 */
router.put('/:countryCode/:partyId/:sessionId', SessionsController.putSession);

/**
 * PATCH /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
 * Partially update a session
 * 
 * URL parameters:
 * - countryCode: Must match authenticated CPO's country_code
 * - partyId: Must match authenticated CPO's party_id
 * - sessionId: Session identifier
 * 
 * Request body: Partial Session object (only fields to update)
 * Common updates: kwh, charging_periods, total_cost, status, end_date_time
 * 
 * Response: 200 OK with updated Session object
 */
router.patch('/:countryCode/:partyId/:sessionId', SessionsController.patchSession);

module.exports = router;