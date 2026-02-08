/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const CredentialsService = require('../../services/ocpi/credential.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * POST /ocpi/2.2.1/credentials
 * Register CPO and exchange TOKEN_A for TOKEN_B/TOKEN_C
 */
module.exports.registerCredential = async (req, res) => {
    const cpoData = req.body;
    const authenticatedCPO = req.cpo;
    
    console.log('\n========================================');
    console.log('[CONTROLLER] POST /credentials - Registration');
    console.log('[CONTROLLER] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
    console.log('[CONTROLLER] Status:', authenticatedCPO.status);
    
    // Validate request body
    if (!cpoData || typeof cpoData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid credentials object'
        );
    }
    
    // Check if CPO is in PENDING status (first-time registration with TOKEN_A)
    if (authenticatedCPO.status !== 'PENDING') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.NOT_ALLOWED,
            'CPO already registered. Use PUT to update credentials.'
        );
    }
    
    try {
        const hubCredential = await CredentialsService.registerCredential(cpoData, authenticatedCPO);
        
        return OCPIResponse.success(res, hubCredential, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Registration successful');
    } catch (error) {
        console.error('[CREDENTIALS] Registration error:', error);
        
        if (error.message.includes('Invalid')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Registration failed'
        );
    }
};

/**
 * GET /ocpi/2.2.1/credentials
 * Retrieve Hub's credentials for authenticated CPO
 */
module.exports.getCredential = async (req, res) => {
    const authenticatedCPO = req.cpo;
    
    console.log('\n[CONTROLLER] GET /credentials');
    console.log('[CONTROLLER] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
    
    // Only active CPOs can get credentials
    if (authenticatedCPO.status !== 'ACTIVE') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.NOT_ALLOWED,
            'CPO is not active'
        );
    }
    
    try {
        const hubCredential = await CredentialsService.getCredential(authenticatedCPO);
        
        return OCPIResponse.success(res, hubCredential);
    } catch (error) {
        console.error('[CREDENTIALS] Get credentials error:', error);
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Failed to retrieve credentials'
        );
    }
};

/**
 * PUT /ocpi/2.2.1/credentials
 * Update existing credentials
 */
module.exports.updateCredential = async (req, res) => {
    const cpoData = req.body;
    const authenticatedCPO = req.cpo;
    
    // Validate request body
    if (!cpoData || typeof cpoData !== 'object') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
            'Request body must be a valid credential object'
        );
    }
    
    // Only active CPOs can update
    if (authenticatedCPO.status !== 'ACTIVE') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.NOT_ALLOWED,
            'Only active CPOs can update credentials'
        );
    }
    
    try {
        const hubCredentials = await CredentialsService.updateCredentials(cpoData, authenticatedCPO);
        
        return OCPIResponse.success(res, hubCredentials, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'Credentials updated successfully');
    } catch (error) {
        console.error('[CREDENTIALS] Update error:', error);
        
        if (error.message.includes('Invalid')) {
            return OCPIResponse.clientError(
                res,
                OCPI_CONSTANTS.STATUS_CODE.INVALID_OR_MISSING_PARAMETERS,
                error.message
            );
        }
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Update failed'
        );
    }
};

/**
 * DELETE /ocpi/2.2.1/credentials
 * Unregister CPO from Hub
 */
module.exports.deleteCredentials = async (req, res) => {
    const authenticatedCPO = req.cpo;
    
    // Only active CPOs can delete
    if (authenticatedCPO.status !== 'ACTIVE') {
        return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.NOT_ALLOWED,
            'Only active CPOs can unregister'
        );
    }
    
    try {
        await CredentialsService.deleteCredentials(authenticatedCPO);
        
        return OCPIResponse.success(res, null, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 'CPO unregistered successfully');
    } catch (error) {
        console.error('[CREDENTIALS] Delete error:', error);
        
        return OCPIResponse.serverError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            'Unregistration failed'
        );
    }
};
