/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const crypto = require('crypto');

/**
 * Token Generator for OCPI
 */

/**
 * Generate random token
 * @param {number} length - Token length in bytes (default 32)
 * @returns {string} Random hex token
 */
exports.generateToken = (length = 32) => {
    return crypto.randomBytes(length).toString('hex');
};

/**
 * Generate Base64 encoded token (OCPI standard)
 * @param {number} length - Token length in bytes (default 32)
 * @returns {string} Base64 encoded token
 */
exports.generateBase64Token = (length = 32) => {
    return crypto.randomBytes(length).toString('base64');
};

/**
 * Encode token to Base64 (for OCPI Authorization header)
 * @param {string} token - Plain token
 * @returns {string} Base64 encoded token
 */
exports.encodeToken = (token) => {
    if (!token) return '';
    return Buffer.from(token).toString('base64');
};

/**
 * Decode Base64 token
 * @param {string} encodedToken - Base64 encoded token
 * @returns {string} Decoded token
 */
exports.decodeToken = (encodedToken) => {
    if (!encodedToken) return '';
    try {
        return Buffer.from(encodedToken, 'base64').toString('utf-8');
    } catch (e) {
        return '';
    }
};

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} Extracted token (decoded)
 */
exports.extractToken = (authHeader) => {
    if (!authHeader) return null;
    
    // OCPI format: "Token <base64_encoded_token>"
    const match = authHeader.match(/^Token\s+(.+)$/i);
    if (!match) return null;
    
    const encodedToken = match[1].trim();
    return exports.decodeToken(encodedToken);
};

/**
 * Generate Authorization header value
 * @param {string} token - Plain token
 * @returns {string} Authorization header value
 */
exports.generateAuthHeader = (token) => {
    const encoded = exports.encodeToken(token);
    return `Token ${encoded}`;
};

/**
 * Generate command ID
 * @returns {string} Command ID
 */
exports.generateCommandId = () => {
    const timestamp = Date.now();
    const random = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `CMD-${timestamp}-${random}`;
};

/**
 * Hash token for storage (one-way)
 * @param {string} token
 * @returns {string} SHA256 hash
 */
exports.hashToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Encrypt token for storage (reversible)
 * @param {string} token
 * @param {string} key - Encryption key (32 bytes)
 * @returns {string} Encrypted token (hex)
 */
exports.encryptToken = (token, key) => {
    if (!key || key.length !== 32) {
        throw new Error('Encryption key must be 32 bytes');
    }
    
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(key), iv);
    
    let encrypted = cipher.update(token, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Return IV + encrypted data
    return iv.toString('hex') + ':' + encrypted;
};

/**
 * Decrypt token from storage
 * @param {string} encryptedToken - Format: "iv:encrypted"
 * @param {string} key - Encryption key (32 bytes)
 * @returns {string} Decrypted token
 */
exports.decryptToken = (encryptedToken, key) => {
    if (!key || key.length !== 32) {
        throw new Error('Encryption key must be 32 bytes');
    }
    
    const parts = encryptedToken.split(':');
    if (parts.length !== 2) {
        throw new Error('Invalid encrypted token format');
    }
    
    const iv = Buffer.from(parts[0], 'hex');
    const encrypted = parts[1];
    
    const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key), iv);
    
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
};

/**
 * Validate token format
 * @param {string} token
 * @returns {boolean}
 */
exports.isValidToken = (token) => {
    if (!token) return false;
    // Token should be at least 32 characters
    return token.length >= 32;
};
