/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const OCPI_CONSTANTS = require('../config/ocpi.constants');
const ocpiUtils = require('./ocpi.utils');

/**
 * OCPI Response Formatter
 * Standardizes API responses according to OCPI 2.2.1 specification
 */

class OCPIResponse {
    /**
     * Send successful response
     * @param {object} res - Express response
     * @param {any} data - Response data
     * @param {number} statusCode - OCPI status code (default 1000)
     * @param {string} message - Optional message
     */
    static success(res, data = null, statusCode = OCPI_CONSTANTS.STATUS_CODE.SUCCESS, message = null) {
        const response = {
            data: data,
            status_code: statusCode,
            status_message: message || 'Success',
            timestamp: ocpiUtils.now()
        };
        
        return res.status(200).json(response);
    }

    /**
     * Send error response
     * @param {object} res - Express response
     * @param {number} httpStatus - HTTP status code
     * @param {number} ocpiStatus - OCPI status code
     * @param {string} message - Error message
     */
    static error(res, httpStatus, ocpiStatus, message) {
        const response = {
            status_code: ocpiStatus,
            status_message: message,
            timestamp: ocpiUtils.now()
        };
        
        return res.status(httpStatus).json(response);
    }

    /**
     * Send client error (2xxx)
     * @param {object} res - Express response
     * @param {number} ocpiStatus - OCPI status code (2xxx)
     * @param {string} message - Error message
     */
    static clientError(res, ocpiStatus, message) {
        return OCPIResponse.error(res, 400, ocpiStatus, message);
    }

    /**
     * Send invalid parameters error
     */
    static invalidParameters(res, message = 'Invalid or missing parameters') {
        return OCPIResponse.error(
            res, 
            400, 
            OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS, 
            message
        );
    }

    /**
     * Send not found error
     */
    static notFound(res, message = 'Resource not found', ocpiStatus = OCPI_CONSTANTS.STATUS_CODE.UNKNOWN_LOCATION) {
        return OCPIResponse.error(res, 404, ocpiStatus, message);
    }

    /**
     * Send unauthorized error
     */
    static unauthorized(res, message = 'Unauthorized') {
        return OCPIResponse.error(
            res, 
            401, 
            OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS, 
            message
        );
    }

    /**
     * Send server error (3xxx)
     * @param {object} res - Express response
     * @param {number} ocpiStatus - OCPI status code (3xxx)
     * @param {string} message - Error message
     */
    static serverError(res, ocpiStatus, message) {
        return OCPIResponse.error(res, 500, ocpiStatus, message);
    }

    /**
     * Send unsupported version error
     */
    static unsupportedVersion(res, message = 'Unsupported OCPI version') {
        return OCPIResponse.error(
            res, 
            400, 
            OCPI_CONSTANTS.STATUS_CODE.UNSUPPORTED_VERSION, 
            message
        );
    }

    /**
     * Send paginated response
     */
    static paginated(res, data, offset, limit, total) {
        const pagination = ocpiUtils.createPaginationMeta(offset, limit, total);
        
        const response = {
            data: data,
            status_code: OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
            status_message: 'Success',
            timestamp: ocpiUtils.now(),
            ...pagination
        };
        
        return res.status(200).json(response);
    }

    /**
     * Send created response (201)
     */
    static created(res, data = null, message = 'Resource created successfully') {
        const response = {
            data: data,
            status_code: OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
            status_message: message,
            timestamp: ocpiUtils.now()
        };
        
        return res.status(201).json(response);
    }

    /**
     * Send accepted response (202) - for async operations
     */
    static accepted(res, data = null, message = 'Request accepted') {
        const response = {
            data: data,
            status_code: OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
            status_message: message,
            timestamp: ocpiUtils.now()
        };
        
        return res.status(202).json(response);
    }

    /**
     * Send no content response (204)
     */
    static noContent(res) {
        return res.status(204).send();
    }
}

module.exports = OCPIResponse;
