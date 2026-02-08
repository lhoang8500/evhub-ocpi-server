/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const SessionsService = require('../../services/ocpi/sessions.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * Sessions Controller
 * OCPI 2.2.1 Sessions Module - Sender Interface
 * 
 * Endpoints for CPO to push charging session information to Hub
 */
class SessionsController {
  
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
   * GET /ocpi/sender/2.2.1/sessions
   * Get list of sessions
   */
  static async getSessions(req, res) {
    try {
      const cpo = req.cpo; // Set by authentication middleware
      
      const { sessions, pagination } = await SessionsService.getSessions(cpo, req.query);
      
      // Set pagination headers
      if (pagination.link) {
        res.setHeader('Link', pagination.link);
      }
      res.setHeader('X-Total-Count', pagination.totalCount);
      res.setHeader('X-Limit', pagination.limit);
      
      return OCPIResponse.success(res, sessions, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getSessions:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * GET /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
   * Get single session by ID
   */
  static async getSession(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, sessionId } = req.params;
      
      // Validate party identifiers
      try {
        SessionsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const session = await SessionsService.getSession(cpo, countryCode, partyId, sessionId);
      
      if (!session) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Session not found: ${sessionId}`
        );
      }
      
      return OCPIResponse.success(res, session, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getSession:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * PUT /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
   * Create or replace a session
   */
  static async putSession(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, sessionId } = req.params;
      const sessionData = req.body;
      
      // Validate party identifiers
      try {
        SessionsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      // Validate required fields
      const requiredFields = [
        'location_id', 'evse_uid', 'connector_id',
        'cdr_token', 'auth_method', 'start_date_time', 'currency'
      ];
      
      for (const field of requiredFields) {
        if (!sessionData[field]) {
          return OCPIResponse.clientError(
            res,
            OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
            `Missing required field: ${field}`
          );
        }
      }
      
      const { session, isNew } = await SessionsService.putSession(
        cpo,
        countryCode,
        partyId,
        sessionId,
        sessionData
      );
      
      const statusCode = OCPI_CONSTANTS.STATUS_CODE.SUCCESS;
      const httpStatus = isNew ? 201 : 200;
      
      return OCPIResponse.success(res, session, statusCode, httpStatus);
      
    } catch (error) {
      console.error('Error in putSession:', error);
      
      // Handle validation errors
      if (error.message.includes('does not match') ||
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
  
  /**
   * PATCH /ocpi/sender/2.2.1/sessions/:countryCode/:partyId/:sessionId
   * Partially update a session
   */
  static async patchSession(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, sessionId } = req.params;
      const patchData = req.body;
      
      // Validate party identifiers
      try {
        SessionsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const session = await SessionsService.patchSession(
        cpo,
        countryCode,
        partyId,
        sessionId,
        patchData
      );
      
      if (!session) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Session not found: ${sessionId}`
        );
      }
      
      return OCPIResponse.success(res, session, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in patchSession:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
}

module.exports = SessionsController;
