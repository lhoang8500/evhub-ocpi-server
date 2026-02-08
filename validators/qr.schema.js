/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const Joi = require('joi');

/**
 * QR Resolution Validation Schemas
 */
const qrSchemas = {
    /**
     * Validate QR code resolve request
     */
    resolveQR: Joi.object({
        qr_code: Joi.string()
            .min(1)
            .max(1000)
            .required()
            .description('QR code string to resolve')
    })
};

module.exports = qrSchemas;
