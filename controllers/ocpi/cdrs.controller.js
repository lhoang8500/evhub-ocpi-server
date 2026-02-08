/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const CDRsService = require('../../services/ocpi/cdrs.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * CDRs Controller
 * OCPI 2.2.1 CDRs Module - Sender Interface
 * 
 * Endpoints for CPO to post Charge Detail Records to Hub
 */
class CDRsController {
  
  /**
   * Validate that country_code and party_id in URL match authenticated CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @throws {Error} If validation fails
   */
  static validatePartyIdentifiers(cpo, countryCode, partyId) {
    if (cpo.country_code.toUpperCase() !== countryCode.toUpperCase()) {
      throw new Error(`Country code mismatch: expected ${cpo.country_code}, got ${countryCode}`);
    }
    
    if (cpo.party_id !== partyId) {
      throw new Error(`Party ID mismatch: expected ${cpo.party_id}, got ${partyId}`);
    }
  }
  
  /**
   * GET /ocpi/sender/2.2.1/cdrs
   * Get list of CDRs
   */
  static async getCDRs(req, res) {
    try {
      const cpo = req.cpo; // Set by authentication middleware
      
      const { cdrs, pagination } = await CDRsService.getCDRs(cpo, req.query);
      
      // Set pagination headers
      if (pagination.link) {
        res.setHeader('Link', pagination.link);
      }
      res.setHeader('X-Total-Count', pagination.totalCount);
      res.setHeader('X-Limit', pagination.limit);
      
      return OCPIResponse.success(res, cdrs, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getCDRs:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * GET /ocpi/sender/2.2.1/cdrs/:countryCode/:partyId/:cdrId
   * Get single CDR by ID
   */
  static async getCDR(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, cdrId } = req.params;
      
      // Validate party identifiers
      try {
        CDRsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const cdr = await CDRsService.getCDR(cpo, countryCode, partyId, cdrId);
      
      if (!cdr) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `CDR not found: ${cdrId}`
        );
      }
      
      return OCPIResponse.success(res, cdr, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getCDR:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * POST /ocpi/sender/2.2.1/cdrs
   * Create a new CDR
   * 
   * Note: CDRs are immutable - no PUT/PATCH allowed
   */
  static async postCDR(req, res) {
    try {
      const cpo = req.cpo;
      const cdrData = req.body;
      
      // Validate party identifiers in body match CPO
      if (cdrData.country_code && cdrData.country_code.toUpperCase() !== cpo.country_code.toUpperCase()) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          `Country code in body does not match CPO: ${cdrData.country_code}`
        );
      }
      
      if (cdrData.party_id && cdrData.party_id !== cpo.party_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          `Party ID in body does not match CPO: ${cdrData.party_id}`
        );
      }
      
      // Validate required fields
      const requiredFields = [
        'id', 'start_date_time', 'end_date_time',
        'cdr_token', 'auth_method', 'cdr_location',
        'currency', 'total_cost', 'total_energy', 
        'total_time', 'charging_periods'
      ];
      
      for (const field of requiredFields) {
        if (cdrData[field] == null) {
          return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
            `Missing required field: ${field}`
          );
        }
      }
      
      // Validate required fields inside cdr_location
      const requiredLocationFields = {
        'id': 'Location ID',
        'address': 'Location address',
        'city': 'Location city',
        'country': 'Location country code',
        'coordinates': 'Location coordinates',
        'evse_uid': 'EVSE UID',
        'connector_id': 'Connector ID'
      };
      
      for (const [field, description] of Object.entries(requiredLocationFields)) {
        if (cdrData.cdr_location[field] == null) {
          return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
            `Missing required field in cdr_location: ${field} (${description})`
          );
        }
      }
      
      // Validate coordinates structure
      if (cdrData.cdr_location.coordinates.latitude == null || cdrData.cdr_location.coordinates.longitude == null) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing latitude or longitude in cdr_location.coordinates'
        );
      }
      
      // Note: cdr_token is NOT validated for ownership
      // Reason: Token belongs to eMSP (EV driver), not CPO
      // CPO only records which token was used for the session
      
      // Note: cdr_location ownership IS validated in service layer
      // Security: CPO cannot create CDRs for other CPO's locations/EVSEs
      // Validation happens in CDRsService.validateLocationOwnership()
      
      // Set country_code and party_id from CPO if not in body
      if (!cdrData.country_code) {
        cdrData.country_code = cpo.country_code;
      }
      if (!cdrData.party_id) {
        cdrData.party_id = cpo.party_id;
      }
      
      const cdr = await CDRsService.postCDR(cpo, cdrData);
      
      return OCPIResponse.success(res, cdr, OCPI_CONSTANTS.STATUS_CODE.SUCCESS, 201);
      
    } catch (error) {
      console.error('Error in postCDR:', error);
      
      // Handle validation errors
      if (error.message.includes('already exists') ||
          error.message.includes('must be') ||
          error.message.includes('required') ||
          error.message.includes('must have') ||
          error.message.includes('not found') ||
          error.message.includes('does not belong')) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
}

module.exports = CDRsController;
