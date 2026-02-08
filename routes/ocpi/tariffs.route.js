/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const TariffsController = require('../../controllers/ocpi/tariffs.controller');
const { verifyOCPIToken } = require('../../middlewares/ocpi/ocpi.auth');
const rateLimiter = require('../../middlewares/ocpi/rate.limiter');

/**
 * OCPI 2.2.1 Tariffs Module Routes - Sender Interface
 * 
 * Base path: /ocpi/sender/2.2.1/tariffs
 * 
 * Allows CPO to:
 * - Push tariff information to Hub
 * - Update existing tariffs
 * - Delete tariffs
 * 
 * All routes require OCPI authentication via TOKEN_C
 */

module.exports = app => {
    // Apply rate limiting to all tariffs routes
    router.use(rateLimiter);

    // Apply OCPI authentication to all routes
    router.use(verifyOCPIToken);

    /**
     * GET /ocpi/sender/2.2.1/tariffs
     * Get list of tariffs owned by the authenticated CPO
     * 
     * Query parameters:
     * - offset: Pagination offset (default: 0)
     * - limit: Items per page (default: 50, max: 100)
     * - date_from: Filter by last_updated >= date_from (ISO 8601)
     * - date_to: Filter by last_updated <= date_to (ISO 8601)
     * 
     * Response: Array of Tariff objects
     */
    router.get('/', TariffsController.getTariffs);

    /**
     * GET /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
     * Get single tariff by OCPI identifiers
     * 
     * URL parameters:
     * - countryCode: ISO 3166-1 alpha-2 country code (case-insensitive)
     * - partyId: CPO party identifier (case-sensitive)
     * - tariffId: Tariff identifier (case-insensitive)
     * 
     * Response: Single Tariff object
     */
    router.get('/:countryCode/:partyId/:tariffId', TariffsController.getTariff);

    /**
     * PUT /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
     * Create or replace a tariff
     * 
     * URL parameters:
     * - countryCode: Must match authenticated CPO's country_code
     * - partyId: Must match authenticated CPO's party_id
     * - tariffId: Tariff identifier
     * 
     * Request body: Full Tariff object (OCPI 2.2.1 spec)
     * 
     * Response:
     * - 201 Created: New tariff created
     * - 200 OK: Existing tariff replaced
     */
    router.put('/:countryCode/:partyId/:tariffId', TariffsController.putTariff);

    /**
     * PATCH /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
     * Partially update a tariff
     * 
     * URL parameters:
     * - countryCode: Must match authenticated CPO's country_code
     * - partyId: Must match authenticated CPO's party_id
     * - tariffId: Tariff identifier
     * 
     * Request body: Partial Tariff object (only fields to update)
     * 
     * Response: 200 OK with updated Tariff object
     */
    router.patch('/:countryCode/:partyId/:tariffId', TariffsController.patchTariff);

    /**
     * DELETE /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
     * Delete a tariff
     * 
     * URL parameters:
     * - countryCode: Must match authenticated CPO's country_code
     * - partyId: Must match authenticated CPO's party_id
     * - tariffId: Tariff identifier
     * 
     * Response: 200 OK
     */
    router.delete('/:countryCode/:partyId/:tariffId', TariffsController.deleteTariff);
    app.use('/ocpi/2.2.1/tariffs', router);
}

