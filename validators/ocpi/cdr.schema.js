/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

/**
 * CDR validation schemas for OCPI 2.2.1
 * Validates Charge Detail Record data according to OCPI specifications
 */

const Joi = require('joi');

/**
 * Price component schema
 */
const priceSchema = Joi.object({
  excl_vat: Joi.number()
    .min(0)
    .precision(4)
    .optional()
    .description('Price excluding VAT'),
  
  incl_vat: Joi.number()
    .min(0)
    .precision(4)
    .optional()
    .description('Price including VAT')
}).or('excl_vat', 'incl_vat').required();

/**
 * Charging Period Dimension schema
 */
const chargingDimensionSchema = Joi.object({
  type: Joi.string()
    .valid('ENERGY', 'FLAT', 'MAX_CURRENT', 'MIN_CURRENT', 'PARKING_TIME', 'TIME')
    .required()
    .description('Type of dimension'),
  
  volume: Joi.number()
    .positive()
    .required()
    .description('Volume of the dimension consumed')
});

/**
 * Charging Period schema
 */
const chargingPeriodSchema = Joi.object({
  start_date_time: Joi.string()
    .isoDate()
    .required()
    .description('Start timestamp of the charging period (ISO 8601)'),
  
  dimensions: Joi.array()
    .items(chargingDimensionSchema)
    .min(1)
    .required()
    .description('List of relevant dimensions for this period'),
  
  tariff_id: Joi.string()
    .max(36)
    .optional()
    .description('Reference to tariff used during this period')
}).required();

/**
 * CDR Token schema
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
    .description('Party ID of token issuer'),
  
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
 * CDR Location schema (snapshot at time of charging)
 * Per OCPI 2.2.1-d2 spec
 */
const cdrLocationSchema = Joi.object({
  // Location basic info
  id: Joi.string()
    .max(36)
    .required()
    .description('Location ID'),
  
  name: Joi.string()
    .max(255)
    .optional()
    .description('Location name'),
  
  address: Joi.string()
    .max(45)
    .required()
    .description('Street address'),
  
  city: Joi.string()
    .max(45)
    .required()
    .description('City'),
  
  postal_code: Joi.string()
    .max(10)
    .optional()
    .description('Postal code'),
  
  country: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('ISO 3166-1 alpha-3 country code'),
  
  coordinates: Joi.object({
    latitude: Joi.number()
      .min(-90)
      .max(90)
      .required(),
    longitude: Joi.number()
      .min(-180)
      .max(180)
      .required()
  }).required(),
  
  // EVSE & Connector info (REQUIRED for CDR)
  evse_uid: Joi.string()
    .max(36)
    .required()
    .description('EVSE.uid of the EVSE used for this charging session'),
  
  evse_id: Joi.string()
    .max(48)
    .optional()
    .description('EVSE.evse_id (eMA ID) - optional alternative to evse_uid'),
  
  connector_id: Joi.string()
    .max(36)
    .required()
    .description('Connector.id of the connector used'),
  
  connector_standard: Joi.string()
    .valid('CHADEMO', 'CHAOJI', 'DOMESTIC_A', 'DOMESTIC_B', 'DOMESTIC_C', 'DOMESTIC_D', 'DOMESTIC_E', 'DOMESTIC_F', 'DOMESTIC_G', 'DOMESTIC_H', 'DOMESTIC_I', 'DOMESTIC_J', 'DOMESTIC_K', 'DOMESTIC_L', 'GBT_AC', 'GBT_DC', 'IEC_60309_2_single_16', 'IEC_60309_2_three_16', 'IEC_60309_2_three_32', 'IEC_60309_2_three_64', 'IEC_62196_T1', 'IEC_62196_T1_COMBO', 'IEC_62196_T2', 'IEC_62196_T2_COMBO', 'IEC_62196_T3A', 'IEC_62196_T3C', 'NEMA_5_20', 'NEMA_6_30', 'NEMA_6_50', 'NEMA_10_30', 'NEMA_10_50', 'NEMA_14_30', 'NEMA_14_50', 'PANTOGRAPH_BOTTOM_UP', 'PANTOGRAPH_TOP_DOWN', 'TESLA_R', 'TESLA_S')
    .optional()
    .description('Connector standard/type'),
  
  connector_format: Joi.string()
    .valid('SOCKET', 'CABLE')
    .optional()
    .description('Connector format'),
  
  connector_power_type: Joi.string()
    .valid('AC_1_PHASE', 'AC_2_PHASE', 'AC_2_PHASE_SPLIT', 'AC_3_PHASE', 'DC')
    .optional()
    .description('Connector power type')
}).required();

/**
 * Signed Data schema (for legal metering compliance)
 */
const signedDataSchema = Joi.object({
  encoding_method: Joi.string()
    .required()
    .description('Encoding method (e.g., OCMF)'),
  
  encoding_method_version: Joi.number()
    .optional(),
  
  public_key: Joi.string()
    .optional()
    .description('Public key for verification'),
  
  signed_values: Joi.array()
    .items(
      Joi.object({
        nature: Joi.string().required(),
        plain_data: Joi.string().required(),
        signed_data: Joi.string().required()
      })
    )
    .required(),
  
  url: Joi.string()
    .uri()
    .optional()
}).optional();

/**
 * CDR POST request schema - submit new CDR
 */
const cdrPostSchema = Joi.object({
  country_code: Joi.string()
    .length(2)
    .uppercase()
    .optional()
    .description('ISO-3166 alpha-2 country code of the CPO'),
  
  party_id: Joi.string()
    .length(3)
    .uppercase()
    .optional()
    .description('CPO ID of this party'),
  
  id: Joi.string()
    .max(39)
    .required()
    .description('Unique ID for this CDR'),
  
  start_date_time: Joi.string()
    .isoDate()
    .required()
    .description('Start timestamp of the session'),
  
  end_date_time: Joi.string()
    .isoDate()
    .required()
    .description('End timestamp of the session'),
  
  session_id: Joi.string()
    .max(36)
    .optional()
    .description('Reference to Session'),
  
  cdr_token: cdrTokenSchema,
  
  auth_method: Joi.string()
    .valid('AUTH_REQUEST', 'COMMAND', 'WHITELIST')
    .required()
    .description('Authentication method used'),
  
  authorization_reference: Joi.string()
    .max(36)
    .optional()
    .description('Reference to authorization given by eMSP'),
  
  cdr_location: cdrLocationSchema,
  
  location: cdrLocationSchema.optional(),
  
  meter_id: Joi.string()
    .max(255)
    .optional()
    .description('Identification of the energy meter'),
  
  currency: Joi.string()
    .length(3)
    .uppercase()
    .required()
    .description('ISO 4217 code of the currency'),
  
  tariffs: Joi.array()
    .items(Joi.object().unknown(true))
    .optional()
    .description('List of tariffs that were used'),
  
  charging_periods: Joi.array()
    .items(chargingPeriodSchema)
    .min(1)
    .required()
    .description('Array of charging periods'),
  
  signed_data: signedDataSchema,
  
  total_cost: priceSchema
    .description('Total cost of the session'),
  
  total_fixed_cost: priceSchema
    .optional()
    .description('Fixed cost component'),
  
  total_energy: Joi.number()
    .min(0)
    .precision(3)
    .required()
    .description('Total energy consumed in kWh'),
  
  total_energy_cost: priceSchema
    .optional()
    .description('Energy cost component'),
  
  total_time: Joi.number()
    .min(0)
    .precision(2)
    .required()
    .description('Total charging time in hours'),
  
  total_time_cost: priceSchema
    .optional()
    .description('Time cost component'),
  
  total_parking_time: Joi.number()
    .min(0)
    .precision(2)
    .optional()
    .description('Total parking time in hours'),
  
  total_parking_cost: priceSchema
    .optional()
    .description('Parking cost component'),
  
  total_reservation_cost: priceSchema
    .optional()
    .description('Reservation cost component'),
  
  remark: Joi.string()
    .max(1000)
    .optional()
    .description('Optional remark'),
  
  invoice_reference_id: Joi.string()
    .max(39)
    .optional()
    .description('Invoice reference ID'),
  
  credit: Joi.boolean()
    .optional()
    .description('Credit CDR (refund/correction)'),
  
  credit_reference_id: Joi.string()
    .max(36)
    .optional()
    .description('Reference to original CDR if this is a credit'),
  
  home_charging_compensation: Joi.boolean()
    .optional()
    .description('Home charging compensation flag'),
  
  last_updated: Joi.string()
    .isoDate()
    .optional()
    .description('Last update timestamp')
});

/**
 * Query parameters for GET CDRs list
 */
const cdrListQuerySchema = Joi.object({
  date_from: Joi.string()
    .isoDate()
    .optional()
    .description('Only return CDRs that have been updated since this date'),
  
  date_to: Joi.string()
    .isoDate()
    .optional()
    .description('Only return CDRs that have been updated before this date'),
  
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
  cdrPostSchema,
  cdrListQuerySchema,
  chargingPeriodSchema,
  cdrTokenSchema,
  cdrLocationSchema,
  priceSchema
};
