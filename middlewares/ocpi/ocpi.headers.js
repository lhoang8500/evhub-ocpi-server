/*

COPYRIGHT NOTICE
THONG BAO BAN QUYEN

EVHUB OCPI HUB SERVER
Phan mem may chu EVHUB OCPI

Copyright MDC MEDIA CO.,LTD 2026 All Rights Reserved
Toan bo quyen so huu tri tue thuoc ve cong ty TNHH Cong nghe va Truyen thong MDC Viet Nam

Viec sao chep, su dung ma khong co su cho phep bang van ban cua cong ty la viet vi pham luat so huu tri tue cua Viet Nam
Unauthorized distribution without prior written by MDC MEDIA CO.,LTD is violating copyright law in Viet Nam

*/

const OCPI_CONSTANTS = require('../../config/ocpi.constants');
const OCPIResponse = require('../../utils/ocpi.response');
const ocpiUtils = require('../../utils/ocpi.utils');

/**
 * OCPI Routing Headers Validation Middleware
 * Validates mandatory OCPI routing headers for Hub operations
 */

/**
 * Validate OCPI routing headers
 * Required for sender operations (when CPO sends data to Hub)
 * 
 * Required headers:
 * - OCPI-from-country-code: Country code of sender (CPO)
 * - OCPI-from-party-id: Party ID of sender (CPO)
 * - OCPI-to-country-code: Country code of receiver (Hub)
 * - OCPI-to-party-id: Party ID of receiver (Hub)
 */
module.exports.validateRoutingHeaders = (req, res, next) => {
    const fromCountryCode = req.headers[OCPI_CONSTANTS.HEADERS.FROM_COUNTRY_CODE];
    const fromPartyId = req.headers[OCPI_CONSTANTS.HEADERS.FROM_PARTY_ID];
    const toCountryCode = req.headers[OCPI_CONSTANTS.HEADERS.TO_COUNTRY_CODE];
    const toPartyId = req.headers[OCPI_CONSTANTS.HEADERS.TO_PARTY_ID];

    const errors = [];

    // Validate FROM headers
    if (!fromCountryCode) {
        errors.push('Missing OCPI-from-country-code header');
    } else if (!ocpiUtils.isValidCountryCode(fromCountryCode)) {
        errors.push('Invalid OCPI-from-country-code format (must be 2 uppercase letters)');
    }

    if (!fromPartyId) {
        errors.push('Missing OCPI-from-party-id header');
    } else if (!ocpiUtils.isValidPartyId(fromPartyId)) {
        errors.push('Invalid OCPI-from-party-id format (must be 1-3 uppercase alphanumeric)');
    }

    // Validate TO headers
    if (!toCountryCode) {
        errors.push('Missing OCPI-to-country-code header');
    } else if (!ocpiUtils.isValidCountryCode(toCountryCode)) {
        errors.push('Invalid OCPI-to-country-code format (must be 2 uppercase letters)');
    }

    if (!toPartyId) {
        errors.push('Missing OCPI-to-party-id header');
    } else if (!ocpiUtils.isValidPartyId(toPartyId)) {
        errors.push('Invalid OCPI-to-party-id format (must be 1-3 uppercase alphanumeric)');
    }

    if (errors.length > 0) {
        return OCPIResponse.invalidParameters(res, errors.join(', '));
    }

    // Verify TO headers match Hub's identity
    const hubCountryCode = OCPI_CONSTANTS.HUB.COUNTRY_CODE;
    const hubPartyId = OCPI_CONSTANTS.HUB.PARTY_ID;

    if (!ocpiUtils.compareCiString(toCountryCode, hubCountryCode)) {
        return OCPIResponse.invalidParameters(
            res, 
            `Invalid OCPI-to-country-code. Expected: ${hubCountryCode}, Got: ${toCountryCode}`
        );
    }

    if (!ocpiUtils.compareCiString(toPartyId, hubPartyId)) {
        return OCPIResponse.invalidParameters(
            res, 
            `Invalid OCPI-to-party-id. Expected: ${hubPartyId}, Got: ${toPartyId}`
        );
    }

    // If CPO is authenticated, verify FROM headers match CPO identity
    if (req.cpo) {
        if (!ocpiUtils.compareCiString(fromCountryCode, req.cpo.country_code)) {
            return OCPIResponse.invalidParameters(
                res,
                `OCPI-from-country-code does not match authenticated CPO`
            );
        }

        if (!ocpiUtils.compareCiString(fromPartyId, req.cpo.party_id)) {
            return OCPIResponse.invalidParameters(
                res,
                `OCPI-from-party-id does not match authenticated CPO`
            );
        }
    }

    // Attach routing info to request
    req.routing = {
        from: {
            country_code: ocpiUtils.normalizeCiString(fromCountryCode),
            party_id: ocpiUtils.normalizeCiString(fromPartyId)
        },
        to: {
            country_code: ocpiUtils.normalizeCiString(toCountryCode),
            party_id: ocpiUtils.normalizeCiString(toPartyId)
        }
    };

    next();
};

/**
 * Optional routing headers validation
 * Used for endpoints where routing headers are optional
 */
module.exports.optionalRoutingHeaders = (req, res, next) => {
    const fromCountryCode = req.headers[OCPI_CONSTANTS.HEADERS.FROM_COUNTRY_CODE];
    const fromPartyId = req.headers[OCPI_CONSTANTS.HEADERS.FROM_PARTY_ID];
    const toCountryCode = req.headers[OCPI_CONSTANTS.HEADERS.TO_COUNTRY_CODE];
    const toPartyId = req.headers[OCPI_CONSTANTS.HEADERS.TO_PARTY_ID];

    // If any routing header is present, validate all
    if (fromCountryCode || fromPartyId || toCountryCode || toPartyId) {
        return module.exports.validateRoutingHeaders(req, res, next);
    }

    // No routing headers, continue
    next();
};
