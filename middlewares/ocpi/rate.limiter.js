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

/**
 * Rate Limiting Middleware
 * Simple in-memory rate limiter for OCPI endpoints
 */

// Store request counts: { ip: { count, resetTime } }
const requestCounts = new Map();

/**
 * Rate limiter middleware
 * @param {number} windowMs - Time window in milliseconds (default 60000 = 1 minute)
 * @param {number} max - Max requests per window (default 100)
 */
const rateLimiter = (req, res, next) => {
    const windowMs = OCPI_CONSTANTS.RATE_LIMIT.WINDOW_MS;
    const max = OCPI_CONSTANTS.RATE_LIMIT.MAX_REQUESTS;
    
    // Use CPO ID if authenticated, otherwise use IP
    const key = req.cpo ? `cpo:${req.cpo.cpo_id}` : `ip:${req.ip}`;
    
    const now = Date.now();
    const record = requestCounts.get(key);

    if (!record) {
        // First request from this key
        requestCounts.set(key, {
            count: 1,
            resetTime: now + windowMs
        });
        return next();
    }

    if (now > record.resetTime) {
        // Window expired, reset
        record.count = 1;
        record.resetTime = now + windowMs;
        return next();
    }

    if (record.count >= max) {
        // Rate limit exceeded
        const retryAfter = Math.ceil((record.resetTime - now) / 1000);
        
        res.setHeader('Retry-After', retryAfter);
        res.setHeader('X-RateLimit-Limit', max);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());
        
        return res.status(429).json({
            status_code: OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
            status_message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
            timestamp: new Date().toISOString()
        });
    }

    // Increment count
    record.count++;
    
    // Set rate limit headers
    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', max - record.count);
    res.setHeader('X-RateLimit-Reset', new Date(record.resetTime).toISOString());
    
    next();
};

module.exports = rateLimiter;

/**
 * Clean up expired entries periodically
 */
setInterval(() => {
    const now = Date.now();
    for (const [key, record] of requestCounts.entries()) {
        if (now > record.resetTime) {
            requestCounts.delete(key);
        }
    }
}, 60000); // Clean up every minute
