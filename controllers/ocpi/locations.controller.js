/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const LocationsService = require('../../services/ocpi/locations.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * Validate country_code and party_id from URL match authenticated CPO
 */
const validatePartyIdentifiers = (req, res) => {
    const { countryCode, partyId } = req.params;
    const authenticatedCPO = req.cpo;
    
    if (!countryCode || !partyId) {
        OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Missing country_code or party_id in URL'
        );
        return false;
    }
    
    // Validate country_code and party_id match authenticated CPO
    if (countryCode.toUpperCase() !== authenticatedCPO.country_code || 
        partyId.toUpperCase() !== authenticatedCPO.party_id) {
        OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            `Country code and party ID must match authenticated credentials (expected: ${authenticatedCPO.country_code}/${authenticatedCPO.party_id})`
        );
        return false;
    }
    
    return true;
};

/**
 * GET /ocpi/sender/2.2.1/locations/:countryCode/:partyId
 * Get all locations for authenticated CPO
 */
module.exports.getLocations = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { offset, limit, date_from, date_to } = req.query;
    
    try {
        const result = await LocationsService.getLocations(authenticatedCPO, {
            offset,
            limit,
            date_from,
            date_to
        });
        
        // Add pagination headers
        res.set('X-Total-Count', result.pagination.total.toString());
        res.set('X-Limit', result.pagination.limit.toString());
        
        return OCPIResponse.success(res, result.data);
    } catch (error) {
        console.error('[LOCATIONS] Get locations error:', error);
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to retrieve locations'
        );
    }
};

/**
 * GET /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId
 * Get single location
 */
module.exports.getLocation = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId } = req.params;
    
    try {
        const location = await LocationsService.getLocation(authenticatedCPO, locationId);
        return OCPIResponse.success(res, location);
    } catch (error) {
        console.error('[LOCATIONS] Get location error:', error);
        
        if (error.message === 'Location not found') {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to retrieve location'
        );
    }
};

/**
 * PUT /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId
 * Create or update full location
 */
module.exports.putLocation = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId } = req.params;
    const locationData = req.body;
    
    if (!locationData || typeof locationData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid location object'
        );
    }
    
    try {
        const location = await LocationsService.putLocation(authenticatedCPO, locationId, locationData);
        return OCPIResponse.success(res, location, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Location saved successfully');
    } catch (error) {
        console.error('[LOCATIONS] Put location error:', error);
        
        if (error.message.includes('Missing required field') || error.message.includes('Coordinates must')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
                error.message
            );
        }
        
        // Check for EVSE UID conflict (when location body includes nested evses)
        if (error.message.includes('EVSE UID conflict') || 
            error.message.includes('already exists in another location') ||
            error.message.includes('already exists in other locations')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to save location'
        );
    }
};

/**
 * PATCH /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId
 * Partially update location
 */
module.exports.patchLocation = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId } = req.params;
    const patchData = req.body;
    
    if (!patchData || typeof patchData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid object'
        );
    }
    
    try {
        const location = await LocationsService.patchLocation(authenticatedCPO, locationId, patchData);
        return OCPIResponse.success(res, location, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Location updated successfully');
    } catch (error) {
        console.error('[LOCATIONS] Patch location error:', error);
        
        if (error.message === 'Location not found') {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to update location'
        );
    }
};

/**
 * GET /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid
 * Get single EVSE
 */
module.exports.getEVSE = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid } = req.params;
    
    try {
        const evse = await LocationsService.getEVSE(authenticatedCPO, locationId, evseUid);
        return OCPIResponse.success(res, evse);
    } catch (error) {
        console.error('[LOCATIONS] Get EVSE error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,                                
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message,
            );
        }
        
        return OCPIResponse.serverError(
            res,            
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to retrieve EVSE',
            
        );
    }
};

/**
 * PUT /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid
 * Create or update EVSE
 */
module.exports.putEVSE = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid } = req.params;
    const evseData = req.body;
    
    if (!evseData || typeof evseData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid EVSE object'
        );
    }
    
    try {
        const evse = await LocationsService.putEVSE(authenticatedCPO, locationId, evseUid, evseData);
        return OCPIResponse.success(res, evse, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'EVSE saved successfully');
    } catch (error) {
        console.error('[LOCATIONS] Put EVSE error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        // Check for EVSE UID conflict (already exists in another location)
        if (error.message.includes('already exists in another location')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        // Check for database unique constraint violation
        if (error.name === 'SequelizeUniqueConstraintError' || 
            error.message.includes('evse_uid_unique_per_cpo')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                `EVSE UID '${evseUid}' is already in use by another location in this CPO. EVSE UIDs must be globally unique within ${authenticatedCPO.country_code}/${authenticatedCPO.party_id}.`
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to save EVSE'
        );
    }
};

/**
 * PATCH /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid
 * Partially update EVSE
 */
module.exports.patchEVSE = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid } = req.params;
    const patchData = req.body;
    
    if (!patchData || typeof patchData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid object'
        );
    }
    
    try {
        const evse = await LocationsService.patchEVSE(authenticatedCPO, locationId, evseUid, patchData);
        
        // If EVSE was deleted (status REMOVED), return success with no data
        if (evse === null) {
            return OCPIResponse.success(res, {}, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'EVSE removed and deleted successfully');
        }
        
        return OCPIResponse.success(res, evse, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'EVSE updated successfully');
    } catch (error) {
        console.error('[LOCATIONS] Patch EVSE error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to update EVSE'
        );
    }
};

/**
 * GET /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid/:connectorId
 * Get single connector
 */
module.exports.getConnector = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid, connectorId } = req.params;
    
    try {
        const connector = await LocationsService.getConnector(authenticatedCPO, locationId, evseUid, connectorId);
        return OCPIResponse.success(res, connector);
    } catch (error) {
        console.error('[LOCATIONS] Get connector error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to retrieve connector'
        );
    }
};

/**
 * PUT /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid/:connectorId
 * Create or update connector
 */
module.exports.putConnector = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid, connectorId } = req.params;
    const connectorData = req.body;
    
    if (!connectorData || typeof connectorData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid connector object'
        );
    }
    
    try {
        const connector = await LocationsService.putConnector(authenticatedCPO, locationId, evseUid, connectorId, connectorData);
        return OCPIResponse.success(res, connector, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Connector saved successfully');
    } catch (error) {
        console.error('[LOCATIONS] Put connector error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to save connector'
        );
    }
};

/**
 * PATCH /ocpi/sender/2.2.1/locations/:countryCode/:partyId/:locationId/:evseUid/:connectorId
 * Partially update connector
 */
module.exports.patchConnector = async (req, res) => {
    if (!validatePartyIdentifiers(req, res)) return;
    
    const authenticatedCPO = req.cpo;
    const { locationId, evseUid, connectorId } = req.params;
    const patchData = req.body;
    
    if (!patchData || typeof patchData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid object'
        );
    }
    
    try {
        const connector = await LocationsService.patchConnector(authenticatedCPO, locationId, evseUid, connectorId, patchData);
        
        // If connector was deleted (status REMOVED), return success with no data
        if (connector === null) {
            return OCPIResponse.success(res, {}, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Connector removed and deleted successfully');
        }
        
        return OCPIResponse.success(res, connector, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Connector updated successfully');
    } catch (error) {
        console.error('[LOCATIONS] Patch connector error:', error);
        
        if (error.message.includes('not found')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to update connector'
        );
    }
};
