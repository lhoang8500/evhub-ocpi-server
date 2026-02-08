/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const Joi = require('joi');

/**
 * OCPI 2.2.1 Tariff Validation Schemas
 * 
 * Defines validation rules for Tariff objects according to OCPI specification
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_tariffs.asciidoc
 */

/**
 * Price object schema
 */
const priceSchema = Joi.object({
  excl_vat: Joi.number().min(0).required()
    .description('Price excluding VAT'),
  incl_vat: Joi.number().min(0).optional()
    .description('Price including VAT (optional)')
}).description('Price object with excl_vat and optional incl_vat');

/**
 * DisplayText object schema (multi-language text)
 */
const displayTextSchema = Joi.object({
  language: Joi.string().length(2).required()
    .description('Language code (ISO 639-1)'),
  text: Joi.string().max(512).required()
    .description('Text in the specified language')
}).description('Multi-language display text');

/**
 * PriceComponent schema
 */
const priceComponentSchema = Joi.object({
  type: Joi.string().valid(
    'ENERGY',           // Defined in kWh, step_size multiplier: 1 Wh
    'FLAT',             // Flat fee without unit
    'PARKING_TIME',     // Time not charging (after grace_period), step_size: 1 second
    'TIME'              // Time charging, step_size: 1 second
  ).required()
    .description('Type of tariff dimension'),
  
  price: Joi.number().min(0).required()
    .description('Price per unit (excl. VAT) or total amount for FLAT'),
  
  vat: Joi.number().min(0).max(100).optional()
    .description('Applicable VAT percentage'),
  
  step_size: Joi.number().integer().min(1).required()
    .description('Minimum amount to be billed (e.g., 1 kWh = 1000, 5 min = 300)')
}).description('Price component defining how charging is priced');

/**
 * TariffRestrictions schema
 */
const tariffRestrictionsSchema = Joi.object({
  start_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/).optional()
    .description('Start time of day in 24h format (HH:MM), for example 13:30'),
  
  end_time: Joi.string().pattern(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/).optional()
    .description('End time of day in 24h format (HH:MM)'),
  
  start_date: Joi.string().isoDate().optional()
    .description('Start date (YYYY-MM-DD)'),
  
  end_date: Joi.string().isoDate().optional()
    .description('End date (YYYY-MM-DD)'),
  
  min_kwh: Joi.number().min(0).optional()
    .description('Minimum consumed energy in kWh'),
  
  max_kwh: Joi.number().min(0).optional()
    .description('Maximum consumed energy in kWh'),
  
  min_current: Joi.number().min(0).optional()
    .description('Minimum current in Amperes (A)'),
  
  max_current: Joi.number().min(0).optional()
    .description('Maximum current in Amperes (A)'),
  
  min_power: Joi.number().min(0).optional()
    .description('Minimum power in kW'),
  
  max_power: Joi.number().min(0).optional()
    .description('Maximum power in kW'),
  
  min_duration: Joi.number().integer().min(0).optional()
    .description('Minimum duration in seconds'),
  
  max_duration: Joi.number().integer().min(0).optional()
    .description('Maximum duration in seconds'),
  
  day_of_week: Joi.array().items(
    Joi.string().valid('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')
  ).optional()
    .description('Which days of the week this tariff element applies'),
  
  reservation: Joi.string().valid('RESERVATION', 'RESERVATION_EXPIRES').optional()
    .description('When this tariff element applies in relation to reservation')
}).optional()
  .description('Restrictions that define when a tariff element applies');

/**
 * TariffElement schema
 */
const tariffElementSchema = Joi.object({
  price_components: Joi.array().items(priceComponentSchema).min(1).required()
    .description('List of price components that make up the pricing'),
  
  restrictions: tariffRestrictionsSchema
    .description('Restrictions defining when this element is active')
}).description('Tariff element with price components and optional restrictions');

/**
 * EnergyMix schema
 */
const energyMixSchema = Joi.object({
  is_green_energy: Joi.boolean().required()
    .description('True if 100% green energy is used'),
  
  energy_sources: Joi.array().items(Joi.object({
    source: Joi.string().valid(
      'NUCLEAR', 'GENERAL_FOSSIL', 'COAL', 'GAS', 'GENERAL_GREEN',
      'SOLAR', 'WIND', 'WATER'
    ).required(),
    percentage: Joi.number().min(0).max(100).required()
  })).optional()
    .description('Energy sources and percentage mix'),
  
  environ_impact: Joi.array().items(Joi.object({
    category: Joi.string().valid(
      'NUCLEAR_WASTE', 'CARBON_DIOXIDE'
    ).required(),
    amount: Joi.number().min(0).required()
  })).optional()
    .description('Environmental impact category and amount'),
  
  supplier_name: Joi.string().max(64).optional()
    .description('Name of the energy supplier'),
  
  energy_product_name: Joi.string().max(64).optional()
    .description('Name of the energy product/tariff')
}).optional()
  .description('Information about the energy mix');

/**
 * Full Tariff schema for PUT requests
 */
const tariffSchema = Joi.object({
  country_code: Joi.string().length(2).uppercase().optional()
    .description('ISO 3166-1 alpha-2 country code (optional in body, taken from URL)'),
  
  party_id: Joi.string().min(1).max(3).optional()
    .description('CPO party ID (optional in body, taken from URL)'),
  
  id: Joi.string().max(36).optional()
    .description('Tariff ID (optional in body, taken from URL)'),
  
  currency: Joi.string().length(3).uppercase().required()
    .description('ISO 4217 currency code (e.g., VND, USD, EUR)'),
  
  type: Joi.string().valid('ADHOC', 'PROFILE').optional()
    .description('Type of tariff'),
  
  tariff_alt_text: Joi.array().items(displayTextSchema).optional()
    .description('Multi-language alternative tariff info text'),
  
  tariff_alt_url: Joi.string().uri().max(512).optional()
    .description('URL to tariff details page'),
  
  min_price: priceSchema.optional()
    .description('Minimum total price'),
  
  max_price: priceSchema.optional()
    .description('Maximum total price'),
  
  elements: Joi.array().items(tariffElementSchema).min(1).required()
    .description('List of tariff elements'),
  
  energy_mix: energyMixSchema
    .description('Details about the energy supplied'),
  
  last_updated: Joi.string().isoDate().optional()
    .description('Timestamp when tariff was last updated (ISO 8601)')
}).description('OCPI 2.2.1 Tariff object');

/**
 * Partial Tariff schema for PATCH requests
 * All fields are optional
 */
const tariffPatchSchema = Joi.object({
  currency: Joi.string().length(3).uppercase().optional(),
  type: Joi.string().valid('ADHOC', 'PROFILE').optional(),
  tariff_alt_text: Joi.array().items(displayTextSchema).optional(),
  tariff_alt_url: Joi.string().uri().max(512).optional(),
  min_price: priceSchema.optional(),
  max_price: priceSchema.optional(),
  elements: Joi.array().items(tariffElementSchema).min(1).optional(),
  energy_mix: energyMixSchema,
  last_updated: Joi.string().isoDate().optional()
}).min(1) // At least one field must be present
  .description('Partial tariff object for PATCH operations');

/**
 * Validation middleware factory
 * 
 * @param {Joi.Schema} schema - Joi schema to validate against
 * @returns {Function} Express middleware
 */
function validateSchema(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });
    
    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join('; ');
      
      return res.status(400).json({
        status_code: 2001,
        status_message: `Validation error: ${errorMessage}`,
        timestamp: new Date().toISOString()
      });
    }
    
    req.body = value; // Use validated/sanitized value
    next();
  };
}

module.exports = {
  tariffSchema,
  tariffPatchSchema,
  tariffElementSchema,
  priceComponentSchema,
  tariffRestrictionsSchema,
  priceSchema,
  energyMixSchema,
  validateTariff: validateSchema(tariffSchema),
  validateTariffPatch: validateSchema(tariffPatchSchema)
};
