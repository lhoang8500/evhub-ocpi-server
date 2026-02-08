/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const Joi = require('joi');

/**
 * CPO Management Validation Schemas
 */
const cpoSchemas = {
    /**
     * Validate CPO registration
     */
    registerCPO: Joi.object({
        party_id: Joi.string()
            .length(3)
            .uppercase()
            .pattern(/^[A-Z0-9]{3}$/)
            .required()
            .description('OCPI party ID (3 characters, uppercase alphanumeric)'),
        
        country_code: Joi.string()
            .length(2)
            .uppercase()
            .pattern(/^[A-Z]{2}$/)
            .required()
            .description('ISO 3166-1 alpha-2 country code'),
        
        business_name: Joi.string()
            .min(1)
            .max(255)
            .required()
            .description('CPO business name'),
        
        website: Joi.string()
            .uri()
            .max(512)
            .optional()
            .description('CPO website URL'),
        
        logo_url: Joi.string()
            .uri()
            .max(512)
            .optional()
            .description('CPO logo URL'),
        
        logo_thumbnail: Joi.string()
            .uri()
            .max(512)
            .optional()
            .description('CPO logo thumbnail URL'),
        
        base_url: Joi.string()
            .uri()
            .max(512)
            .optional()
            .description('CPO OCPI base URL')
    }),
    
    /**
     * Validate CPO update
     */
    updateCPO: Joi.object({
        business_name: Joi.string()
            .min(1)
            .max(255)
            .optional()
            .description('CPO business name'),
        
        website: Joi.string()
            .uri()
            .max(512)
            .optional()
            .allow(null, '')
            .description('CPO website URL'),
        
        logo_url: Joi.string()
            .uri()
            .max(512)
            .optional()
            .allow(null, '')
            .description('CPO logo URL'),
        
        logo_thumbnail: Joi.string()
            .uri()
            .max(512)
            .optional()
            .allow(null, '')
            .description('CPO logo thumbnail URL'),
        
        base_url: Joi.string()
            .uri()
            .max(512)
            .optional()
            .allow(null, '')
            .description('CPO OCPI base URL')
    }).min(1), // At least one field required for update
    
    /**
     * Validate list CPOs query params
     */
    listCPOs: Joi.object({
        status: Joi.string()
            .valid('PENDING', 'ACTIVE', 'SUSPENDED', 'DISABLED')
            .optional()
            .description('Filter by CPO status'),
        
        search: Joi.string()
            .max(255)
            .optional()
            .description('Search by business_name, party_id, or country_code'),
        
        limit: Joi.number()
            .integer()
            .min(1)
            .max(100)
            .default(20)
            .optional()
            .description('Number of results per page'),
        
        offset: Joi.number()
            .integer()
            .min(0)
            .default(0)
            .optional()
            .description('Offset for pagination')
    }),
    
    /**
     * Validate CPO ID param
     */
    cpoIdParam: Joi.object({
        cpo_id: Joi.number()
            .integer()
            .positive()
            .required()
            .description('CPO ID')
    })
};

module.exports = cpoSchemas;
