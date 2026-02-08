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

const db = require('../../models');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');
const tokenGenerator = require('../../utils/token.generator');
const dayjs = require('dayjs');

const { CPO } = db;

/**
 * Get encryption key from environment (ensure 32 bytes)
 * @returns {string} 32-byte encryption key
 */
const getEncryptionKey = () => {
    const key = process.env.ENCRYPTION_KEY || '';
    // Pad or truncate to 32 bytes
    return Buffer.from(key).toString('utf8').padEnd(32, '0').slice(0, 32);
};

/**
 * OCPI Token Authentication Middleware
 * Authenticates OCPI requests using Token-based authentication
 */

/**
 * Verify OCPI token from CPO
 * @param {object} req - Express request
 * @param {object} res - Express response
 * @param {function} next - Next middleware
 */
module.exports.verifyOCPIToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        
        if (!authHeader) {
            return OCPIResponse.unauthorized(res, 'Missing Authorization header');
        }

        // Extract and decode token
        const token = tokenGenerator.extractToken(authHeader);
        
        if (!token) {
            return OCPIResponse.unauthorized(res, 'Invalid Authorization header format. Expected: Token <base64_token>');
        }

        // Find CPO by token_c (TOKEN_C - operational token CPO uses to call Hub)
        // const encryptionKey = getEncryptionKey();
        // const encryptedToken = tokenGenerator.encryptToken(token, encryptionKey);
        const cpo = await CPO.findOne({
            where: {
                token_c: token,
                status: 'ACTIVE'
            },
            logging: false
        });

        if (!cpo) {
            console.log(`[OCPI AUTH] Invalid token or inactive CPO`);
            return OCPIResponse.unauthorized(res, 'Invalid or expired token');
        }

        // Update last heartbeat
        cpo.last_heartbeat = dayjs().format('YYYY-MM-DD HH:mm:ss');
        cpo.connection_status = 'CONNECTED';
        await cpo.save({ logging: false });

        // Attach CPO to request
        req.cpo = cpo;
        req.ocpiToken = token;

        next();
    } catch (error) {
        console.error('[OCPI AUTH] Error:', error);
        return OCPIResponse.serverError(res, OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR, 'Authentication error');
    }
};

/**
 * Verify registration token (TOKEN_A) for initial credentials exchange
 * @param {object} req
 * @param {object} res
 * @param {function} next
 */
module.exports.verifyRegistrationToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        
        if (!authHeader) {
            return OCPIResponse.unauthorized(res, 'Missing Authorization header');
        }

        const token = tokenGenerator.extractToken(authHeader);
        
        if (!token) {
            return OCPIResponse.unauthorized(res, 'Invalid Authorization header format');
        }

        // Find CPO by registration token (TOKEN_A)
        // CPO with PENDING status can use TOKEN_A for credentials exchange
        // const encryptionKey = getEncryptionKey();
        // const encryptedToken = tokenGenerator.encryptToken(token, encryptionKey);
        const cpo = await CPO.findOne({
            where: {
                token_a: token,
                status: 'PENDING'
            },
            logging: false
        });

        if (!cpo) {
            return OCPIResponse.unauthorized(res, 'Invalid registration token');
        }

        // Attach CPO to request
        req.cpo = cpo;
        req.ocpiToken = token;
        req.isRegistration = true;

        next();
    } catch (error) {
        console.error('[OCPI AUTH] Registration error:', error);
        return OCPIResponse.serverError(res, OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR, 'Authentication error');
    }
};

/**
 * Optional authentication - continues even if no valid token
 * Used for public endpoints
 */
module.exports.optionalOCPIAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        
        if (!authHeader) {
            return next();
        }

        const token = tokenGenerator.extractToken(authHeader);
        
        if (!token) {
            return next();
        }

        // Find CPO by token_c (TOKEN_C - operational token)
        // const encryptionKey = getEncryptionKey();
        // const encryptedToken = tokenGenerator.encryptToken(token, encryptionKey);
        const cpo = await CPO.findOne({
            where: {
                token_c: token,
                status: 'ACTIVE'
            },
            logging: false
        });

        if (cpo) {
            req.cpo = cpo;
            req.ocpiToken = token;
        }

        next();
    } catch (error) {
        console.error('[OCPI AUTH] Optional auth error:', error);
        next();
    }
};
