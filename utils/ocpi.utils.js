/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const dayjs = require('dayjs');
const utc = require('dayjs/plugin/utc');
const timezone = require('dayjs/plugin/timezone');

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * OCPI Utilities
 * Helper functions for OCPI operations
 */

/**
 * Format datetime to RFC 3339 (OCPI standard)
 * @param {Date|string|number} date - Date to format
 * @returns {string} RFC 3339 formatted datetime
 */
exports.toRFC3339 = (date) => {
    if (!date) return dayjs().utc().format();
    return dayjs(date).utc().format();
};

/**
 * Get current timestamp in RFC 3339
 * @returns {string}
 */
exports.now = () => {
    return dayjs().utc().format();
};

/**
 * Validate RFC 3339 datetime
 * @param {string} dateStr
 * @returns {boolean}
 */
exports.isValidRFC3339 = (dateStr) => {
    if (!dateStr) return false;
    const parsed = dayjs(dateStr);
    return parsed.isValid();
};

/**
 * Normalize CiString (Case Insensitive String)
 * @param {string} str
 * @returns {string} Uppercase string
 */
exports.normalizeCiString = (str) => {
    if (!str) return str;
    return str.toString().toUpperCase();
};

/**
 * Compare two CiStrings
 * @param {string} str1
 * @param {string} str2
 * @returns {boolean}
 */
exports.compareCiString = (str1, str2) => {
    if (!str1 || !str2) return false;
    return exports.normalizeCiString(str1) === exports.normalizeCiString(str2);
};

/**
 * Validate country code (ISO 3166-1 alpha-2)
 * @param {string} code
 * @returns {boolean}
 */
exports.isValidCountryCode = (code) => {
    if (!code) return false;
    return /^[A-Z]{2}$/.test(code.toUpperCase());
};

/**
 * Validate party ID (3 characters max)
 * @param {string} id
 * @returns {boolean}
 */
exports.isValidPartyId = (id) => {
    if (!id) return false;
    return /^[A-Z0-9]{1,3}$/.test(id.toUpperCase());
};

/**
 * Validate URL format
 * @param {string} url
 * @returns {boolean}
 */
exports.isValidUrl = (url) => {
    if (!url) return false;
    try {
        const urlObj = new URL(url);
        return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch (e) {
        return false;
    }
};

/**
 * Create Price object
 * @param {number} excl_vat - Price excluding VAT
 * @param {number} vatRate - VAT rate (e.g., 0.10 for 10%)
 * @returns {object} Price object {excl_vat, incl_vat}
 */
exports.createPriceObject = (excl_vat, vatRate = 0.10) => {
    const excl = parseFloat(excl_vat);
    return {
        excl_vat: parseFloat(excl.toFixed(2)),
        incl_vat: parseFloat((excl * (1 + vatRate)).toFixed(2))
    };
};

/**
 * Validate Price object
 * @param {object} price
 * @returns {boolean}
 */
exports.isValidPriceObject = (price) => {
    if (!price || typeof price !== 'object') return false;
    if (typeof price.excl_vat !== 'number') return false;
    if (price.incl_vat !== undefined && typeof price.incl_vat !== 'number') return false;
    return true;
};

/**
 * Generate pagination metadata
 * @param {number} offset
 * @param {number} limit
 * @param {number} total
 * @returns {object}
 */
exports.createPaginationMeta = (offset, limit, total) => {
    return {
        offset: parseInt(offset) || 0,
        limit: parseInt(limit) || 25,
        total: parseInt(total) || 0
    };
};

/**
 * Extract pagination params from request
 * @param {object} req - Express request
 * @returns {object} {offset, limit}
 */
exports.getPaginationParams = (req) => {
    const offset = parseInt(req.query.offset) || 0;
    const limit = Math.min(parseInt(req.query.limit) || 25, 100); // Max 100
    
    return { offset, limit };
};

/**
 * Parse OCPI pagination parameters from query
 * @param {object} query - Query parameters
 * @returns {object} {offset, limit}
 */
exports.parseOCPIPagination = (query = {}) => {
    const offset = parseInt(query.offset) || 0;
    const limit = Math.min(parseInt(query.limit) || 50, 100); // Default 50, max 100
    
    return { offset, limit };
};

/**
 * Build OCPI pagination headers
 * @param {number} offset - Current offset
 * @param {number} limit - Items per page
 * @param {number} totalCount - Total items
 * @returns {object} {link, totalCount, limit}
 */
exports.buildOCPIPaginationHeaders = (offset, limit, totalCount) => {
    const headers = {
        totalCount,
        limit
    };
    
    // Build Link header for pagination (if needed)
    const links = [];
    
    // Next link
    if (offset + limit < totalCount) {
        links.push(`<next>; rel="next"; offset=${offset + limit}`);
    }
    
    // Previous link
    if (offset > 0) {
        const prevOffset = Math.max(0, offset - limit);
        links.push(`<prev>; rel="prev"; offset=${prevOffset}`);
    }
    
    if (links.length > 0) {
        headers.link = links.join(', ');
    }
    
    return headers;
};

/**
 * Generate OCPI-compliant location ID
 * @param {string} prefix
 * @returns {string}
 */
exports.generateLocationId = (prefix = 'LOC') => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
};

/**
 * Generate OCPI-compliant session ID
 * @param {string} prefix
 * @returns {string}
 */
exports.generateSessionId = (prefix = 'SESSION') => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
};

/**
 * Generate OCPI-compliant CDR ID
 * @param {string} prefix
 * @returns {string}
 */
exports.generateCdrId = (prefix = 'CDR') => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
};

/**
 * Validate URL format
 * @param {string} url
 * @returns {boolean}
 */
exports.isValidUrl = (url) => {
    if (!url) return false;
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
        return false;
    }
};

/**
 * Sanitize input string
 * @param {string} str
 * @returns {string}
 */
exports.sanitize = (str) => {
    if (!str) return str;
    return str.toString().trim();
};

/**
 * Deep clone object
 * @param {object} obj
 * @returns {object}
 */
exports.deepClone = (obj) => {
    return JSON.parse(JSON.stringify(obj));
};
