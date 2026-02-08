/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

/**
 * Session validation schemas for OCPI 2.2.1
 * Validates charging session data according to OCPI specifications
 */

const Joi = require('joi');

/**
 * Charging Period schema - represents a single period during charging
 */
const chargingPeriodSchema = Joi.object({
  start_date_time: Joi.string()
    .isoDate()
    .required()
    .description('Start timestamp of the charging period (ISO 8601)'),
  
  dimensions: Joi.array()
    .items(
      Joi.object({
        type: Joi.string()
          .valid('ENERGY', 'FLAT', 'MAX_CURRENT', 'MIN_CURRENT', 'PARKING_TIME', 'TIME')
          .required()
          .description('Type of dimension'),
        
        volume: Joi.number()
          .positive()
          .required()
          .description('Volume of the dimension consumed')
      })
    )
    .required()
    .description('List of relevant dimensions for this period'),
  
  tariff_id: Joi.string()
    .max(36)
    .optional()
    .description('Reference to tariff used during this period')
}).required();

/**
 * CDR Token schema - authentication token information
 */
const cdrTokenSchema = Joi.object({
  country_code: Joi.string()
    .length(2)
    .uppercase()
    .required()
    .description('ISO-3166 alpha-2 country code'),
  
  party_id: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('CPO ID of this party (ISO-15118)'),
  
  uid: Joi.string()
    .max(36)
    .required()
    .description('Unique ID by which this Token can be identified'),
  
  type: Joi.string()
    .valid('AD_HOC_USER', 'APP_USER', 'OTHER', 'RFID')
    .required()
    .description('Type of the token'),
  
  contract_id: Joi.string()
    .max(36)
    .required()
    .description('Uniquely identifies the EV driver contract token')
}).required();

/**
 * Session PUT request schema - create or replace a session
 */
const sessionPutSchema = Joi.object({
  country_code: Joi.string()
    .length(2)
    .uppercase()
    .required()
    .description('ISO-3166 alpha-2 country code of the CPO'),
  
  party_id: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('CPO ID of this party'),
  
  id: Joi.string()
    .max(36)
    .required()
    .description('Unique ID for this session'),
  
  start_date_time: Joi.string()
    .isoDate()
    .required()
    .description('Start timestamp of the session'),
  
  end_date_time: Joi.string()
    .isoDate()
    .optional()
    .description('End timestamp of the session'),
  
  kwh: Joi.number()
    .min(0)
    .precision(3)
    .required()
    .description('Total kWh charged'),
  
  cdr_token: cdrTokenSchema,
  
  auth_method: Joi.string()
    .valid('AUTH_REQUEST', 'COMMAND', 'WHITELIST')
    .required()
    .description('Authentication method used'),
  
  authorization_reference: Joi.string()
    .max(36)
    .optional()
    .description('Reference to authorization given by eMSP'),
  
  location_id: Joi.string()
    .max(36)
    .required()
    .description('Location.id of the Location where this session took place'),
  
  evse_uid: Joi.string()
    .max(36)
    .required()
    .description('EVSE.uid of the EVSE that was used'),
  
  connector_id: Joi.string()
    .max(36)
    .required()
    .description('Connector.id of the Connector that was used'),
  
  meter_id: Joi.string()
    .max(255)
    .optional()
    .description('Identification of the energy meter'),
  
  currency: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('ISO 4217 code of the currency'),
  
  charging_periods: Joi.array()
    .items(chargingPeriodSchema)
    .optional()
    .description('Array of charging periods'),
  
  total_cost: Joi.object({
    excl_vat: Joi.number()
      .min(0)
      .precision(4)
      .optional()
      .description('Total cost excluding VAT'),
    
    incl_vat: Joi.number()
      .min(0)
      .precision(4)
      .optional()
      .description('Total cost including VAT')
  }).optional().description('Total cost of the session'),
  
  status: Joi.string()
    .valid('ACTIVE', 'COMPLETED', 'INVALID', 'PENDING')
    .required()
    .description('Current status of the session'),
  
  last_updated: Joi.string()
    .isoDate()
    .required()
    .description('Last update timestamp')
});

/**
 * Session PATCH request schema - partial update
 */
const sessionPatchSchema = Joi.object({
  kwh: Joi.number()
    .min(0)
    .precision(3)
    .optional()
    .description('Total kWh charged'),
  
  end_date_time: Joi.string()
    .isoDate()
    .optional()
    .description('End timestamp of the session'),
  
  charging_periods: Joi.array()
    .items(chargingPeriodSchema)
    .optional()
    .description('Array of charging periods'),
  
  total_cost: Joi.object({
    excl_vat: Joi.number()
      .min(0)
      .precision(4)
      .optional(),
    
    incl_vat: Joi.number()
      .min(0)
      .precision(4)
      .optional()
  }).optional(),
  
  status: Joi.string()
    .valid('ACTIVE', 'COMPLETED', 'INVALID', 'PENDING')
    .optional()
    .description('Current status of the session'),
  
  last_updated: Joi.string()
    .isoDate()
    .optional()
    .description('Last update timestamp')
}).min(1); // At least one field must be present

/**
 * Query parameters for GET sessions list
 */
const sessionListQuerySchema = Joi.object({
  date_from: Joi.string()
    .isoDate()
    .optional()
    .description('Only return Sessions that have been updated since this date'),
  
  date_to: Joi.string()
    .isoDate()
    .optional()
    .description('Only return Sessions that have been updated before this date'),
  
  offset: Joi.number()
    .integer()
    .min(0)
    .default(0)
    .optional()
    .description('Offset for pagination'),
  
  limit: Joi.number()
    .integer()
    .min(1)
    .max(100)
    .default(25)
    .optional()
    .description('Limit for pagination')
});

module.exports = {
  sessionPutSchema,
  sessionPatchSchema,
  sessionListQuerySchema,
  chargingPeriodSchema,
  cdrTokenSchema
};
