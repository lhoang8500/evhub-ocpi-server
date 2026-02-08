
const OCPIResponse = require('../utils/ocpi.response');
const OCPI_CONSTANTS = require('../config/ocpi.constants');

/**
 * Centralized Error Handler Middleware
 */

/**
 * Error handler
 */
module.exports = (err, req, res, next) => {
    // Log error
    console.error('[ERROR]', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        timestamp: new Date().toISOString()
    });

    // Sequelize validation errors
    if (err.name === 'SequelizeValidationError') {
        const errors = err.errors.map(e => e.message).join(', ');
        return OCPIResponse.invalidParameters(res, `Validation error: ${errors}`);
    }

    // Sequelize unique constraint errors
    if (err.name === 'SequelizeUniqueConstraintError') {
        return OCPIResponse.clientError(res, OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR, 'Resource already exists');
    }

    // Sequelize foreign key constraint errors
    if (err.name === 'SequelizeForeignKeyConstraintError') {
        return OCPIResponse.clientError(res, OCPI_CONSTANTS.STATUS_CODE.CLIENT_INVALID_PARAMETERS, 'Invalid reference to related resource');
    }

    // JSON parse errors
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return OCPIResponse.invalidParameters(res, 'Invalid JSON in request body');
    }

    // Custom OCPI errors
    if (err.ocpiStatusCode) {
        return OCPIResponse.error(
            res,
            err.httpStatus || 400,
            err.ocpiStatusCode,
            err.message
        );
    }

    // Default server error
    return OCPIResponse.serverError(res, OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR, 'Internal server error');
};

/**
 * 404 Not Found handler
 */
module.exports.notFoundHandler = (req, res, next) => {
    return OCPIResponse.notFound(res, `Endpoint not found: ${req.method} ${req.originalUrl}`);
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 */
module.exports.asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
