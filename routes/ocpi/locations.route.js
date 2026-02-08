/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();

const locationsController = require('../../controllers/ocpi/locations.controller');
const { verifyOCPIToken } = require('../../middlewares/ocpi/ocpi.auth');
const rateLimiter = require('../../middlewares/ocpi/rate.limiter');

/**
 * OCPI 2.2.1 Locations Module Routes (Sender Interface)
 * 
 * Hub acts as RECEIVER - CPO sends location data to Hub
 * Format: /ocpi/sender/2.2.1/locations/{country_code}/{party_id}/{location_id}
 */

module.exports = app => {
    // Apply OCPI authentication and rate limiting
    router.use(verifyOCPIToken);
    router.use(rateLimiter);
    
    // Location routes with country_code and party_id
    router.get('/:countryCode/:partyId', locationsController.getLocations);
    router.get('/:countryCode/:partyId/:locationId', locationsController.getLocation);
    router.put('/:countryCode/:partyId/:locationId', locationsController.putLocation);
    router.patch('/:countryCode/:partyId/:locationId', locationsController.patchLocation);
    
    // EVSE routes
    router.get('/:countryCode/:partyId/:locationId/:evseUid', locationsController.getEVSE);
    router.put('/:countryCode/:partyId/:locationId/:evseUid', locationsController.putEVSE);
    router.patch('/:countryCode/:partyId/:locationId/:evseUid', locationsController.patchEVSE);
    
    // Connector routes
    router.get('/:countryCode/:partyId/:locationId/:evseUid/:connectorId', locationsController.getConnector);
    router.put('/:countryCode/:partyId/:locationId/:evseUid/:connectorId', locationsController.putConnector);
    router.patch('/:countryCode/:partyId/:locationId/:evseUid/:connectorId', locationsController.patchConnector);
    
    app.use('/ocpi/2.2.1/locations', router);
};
