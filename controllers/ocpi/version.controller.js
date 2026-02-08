/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');
const ocpiVersions = require('../../config/ocpi.versions');

/**
 * OCPI Versions Controller
 * Handles version negotiation endpoints
 */

/**
 * GET /ocpi/versions
 * Returns list of supported OCPI versions
 */
module.exports.getVersions = async (req, res) => {
    try {
        console.log('\n[VERSIONS] GET /ocpi/versions');
        console.log('[VERSIONS] Client IP:', req.ip || req.connection.remoteAddress);
        
        const versions = ocpiVersions.getSupportedVersions();
        
        console.log('[VERSIONS] ✅ Returned %d versions', versions.length);
        
        return OCPIResponse.success(res, versions);
    } catch (error) {
        console.error('[VERSIONS] Error getting versions:', error);
        return OCPIResponse.serverError(res, OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR, 'Failed to retrieve versions');
    }
};

/**
 * GET /ocpi/2.2.1
 * Returns version details with all available endpoints
 */
module.exports.getVersionDetails = async (req, res) => {
    try {
        const version = req.params.version || '2.2.1';
        
        console.log('\n[VERSIONS] GET /ocpi/%s', version);
        console.log('[VERSIONS] Client IP:', req.ip || req.connection.remoteAddress);
        
        const versionDetails = ocpiVersions.getVersionEndpoints(version);
        
        if (!versionDetails) {
            console.log('[VERSIONS] ❌ Unsupported version:', version);
            return OCPIResponse.unsupportedVersion(res, `Version ${version} is not supported`);
        }
        
        console.log('[VERSIONS] ✅ Returned %d endpoints', versionDetails.endpoints?.length || 0);
        
        return OCPIResponse.success(res, versionDetails);
    } catch (error) {
        console.error('[VERSIONS] Error getting version details:', error);
        return OCPIResponse.serverError(res, OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR, 'Failed to retrieve version details');
    }
};
