/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

/**
 * Command validation schemas for OCPI 2.2.1
 * Validates command requests according to OCPI specifications
 */

const Joi = require('joi');

/**
 * Token schema (for START_SESSION and RESERVE_NOW)
 */
const tokenSchema = Joi.object({
  country_code: Joi.string()
    .length(2)
    .uppercase()
    .required()
    .description('ISO-3166 alpha-2 country code of token issuer'),
  
  party_id: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('Party ID of token issuer (eMSP)'),
  
  uid: Joi.string()
    .max(36)
    .required()
    .description('Token UID'),
  
  type: Joi.string()
    .valid('AD_HOC_USER', 'APP_USER', 'OTHER', 'RFID')
    .required()
    .description('Token type'),
  
  contract_id: Joi.string()
    .max(36)
    .required()
    .description('Contract ID')
});

/**
 * START_SESSION command schema
 */
const startSessionSchema = Joi.object({
  cpo_id: Joi.number()
    .integer()
    .positive()
    .required()
    .description('CPO ID to send command to'),
  
  token: tokenSchema.required()
    .description('Token to authorize the session'),
  
  location_id: Joi.string()
    .max(36)
    .required()
    .description('Location ID (required for CPO to locate charging point)'),
  
  evse_uid: Joi.string()
    .max(36)
    .optional()
    .description('EVSE UID (optional, but recommended for precise location)'),
  
  connector_id: Joi.string()
    .max(36)
    .optional()
    .description('Connector ID (optional, CPO will choose available connector if not specified)'),
  
  response_url: Joi.string()
    .uri()
    .optional()
    .description('Auto-filled by Hub - URL for CPO to send async result'),
  
  authorization_reference: Joi.string()
    .max(36)
    .optional()
    .description('Authorization reference from previous auth request'),
  
  callback_url: Joi.string()
    .uri()
    .optional()
    .description('Webhook URL for async result notification')
});

/**
 * STOP_SESSION command schema
 */
const stopSessionSchema = Joi.object({
  cpo_id: Joi.number()
    .integer()
    .positive()
    .required()
    .description('CPO ID to send command to'),
  
  session_id: Joi.string()
    .max(36)
    .required()
    .description('Session ID to stop'),
  
  callback_url: Joi.string()
    .uri()
    .optional()
    .description('Webhook URL for async result notification')
});

/**
 * RESERVE_NOW command schema
 */
const reserveNowSchema = Joi.object({
  cpo_id: Joi.number()
    .integer()
    .positive()
    .required()
    .description('CPO ID to send command to'),
  
  token: tokenSchema.required()
    .description('Token for reservation'),
  
  expiry_date: Joi.string()
    .isoDate()
    .required()
    .description('Reservation expiry date (ISO 8601)'),
  
  reservation_id: Joi.string()
    .max(36)
    .required()
    .description('Unique reservation ID'),
  
  location_id: Joi.string()
    .max(36)
    .required()
    .description('Location ID'),
  
  evse_uid: Joi.string()
    .max(36)
    .optional()
    .description('EVSE UID (optional)'),
  
  authorization_reference: Joi.string()
    .max(36)
    .optional()
    .description('Authorization reference'),
  
  callback_url: Joi.string()
    .uri()
    .optional()
    .description('Webhook URL for async result notification')
});

/**
 * UNLOCK_CONNECTOR command schema
 */
const unlockConnectorSchema = Joi.object({
  cpo_id: Joi.number()
    .integer()
    .positive()
    .required()
    .description('CPO ID to send command to'),
  
  location_id: Joi.string()
    .max(36)
    .required()
    .description('Location ID'),
  
  evse_uid: Joi.string()
    .max(36)
    .required()
    .description('EVSE UID'),
  
  connector_id: Joi.string()
    .max(36)
    .required()
    .description('Connector ID to unlock'),
  
  callback_url: Joi.string()
    .uri()
    .optional()
    .description('Webhook URL for async result notification')
});

/**
 * CANCEL_RESERVATION command schema
 */
const cancelReservationSchema = Joi.object({
  cpo_id: Joi.number()
    .integer()
    .positive()
    .required()
    .description('CPO ID to send command to'),
  
  reservation_id: Joi.string()
    .max(36)
    .required()
    .description('Reservation ID to cancel'),
  
  callback_url: Joi.string()
    .uri()
    .optional()
    .description('Webhook URL for async result notification')
});

/**
 * Command result schema (from CPO async callback)
 */
const commandResultSchema = Joi.object({
  result: Joi.string()
    .valid(
      'ACCEPTED',
      'CANCELED_RESERVATION',
      'EVSE_OCCUPIED',
      'EVSE_INOPERATIVE',
      'FAILED',
      'NOT_SUPPORTED',
      'REJECTED',
      'TIMEOUT',
      'UNKNOWN_RESERVATION'
    )
    .required()
    .description('Command result from CPO'),
  
  message: Joi.string()
    .max(1000)
    .optional()
    .description('Optional message from CPO')
});

module.exports = {
  startSessionSchema,
  stopSessionSchema,
  reserveNowSchema,
  unlockConnectorSchema,
  cancelReservationSchema,
  commandResultSchema,
  tokenSchema
};
