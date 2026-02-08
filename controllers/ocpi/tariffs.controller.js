/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const TariffsService = require('../../services/ocpi/tariffs.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * Tariffs Controller
 * OCPI 2.2.1 Tariffs Module - Sender Interface
 * 
 * Endpoints for CPO to push tariff information to Hub
 */
class TariffsController {
  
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
   * GET /ocpi/sender/2.2.1/tariffs
   * Get list of tariffs
   */
  static async getTariffs(req, res) {
    try {
      const cpo = req.cpo; // Set by authentication middleware
      
      const { tariffs, pagination } = await TariffsService.getTariffs(cpo, req.query);
      
      // Set pagination headers
      if (pagination.link) {
        res.setHeader('Link', pagination.link);
      }
      res.setHeader('X-Total-Count', pagination.totalCount);
      res.setHeader('X-Limit', pagination.limit);
      
      return OCPIResponse.success(res, tariffs, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getTariffs:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * GET /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
   * Get single tariff by ID
   */
  static async getTariff(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, tariffId } = req.params;
      
      // Validate party identifiers
      try {
        TariffsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const tariff = await TariffsService.getTariff(cpo, countryCode, partyId, tariffId);
      
      if (!tariff) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Tariff not found: ${tariffId}`
        );
      }
      
      return OCPIResponse.success(res, tariff, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in getTariff:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * PUT /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
   * Create or replace a tariff
   */
  static async putTariff(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, tariffId } = req.params;
      const tariffData = req.body;
      
      // Validate party identifiers
      try {
        TariffsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      // Validate required fields
      if (!tariffData.currency) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: currency'
        );
      }
      
      if (!tariffData.elements || !Array.isArray(tariffData.elements) || tariffData.elements.length === 0) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'At least one tariff element is required'
        );
      }
      
      const { tariff, isNew } = await TariffsService.putTariff(
        cpo,
        countryCode,
        partyId,
        tariffId,
        tariffData
      );
      
      const statusCode = isNew ? OCPI_CONSTANTS.STATUS_CODE.SUCCESS : OCPI_CONSTANTS.STATUS_CODE.SUCCESS;
      const httpStatus = isNew ? 201 : 200;
      
      return OCPIResponse.success(res, tariff, statusCode, httpStatus);
      
    } catch (error) {
      console.error('Error in putTariff:', error);
      
      if (error.message.includes('does not match')) {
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
   * PATCH /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
   * Partially update a tariff
   */
  static async patchTariff(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, tariffId } = req.params;
      const patchData = req.body;
      
      // Validate party identifiers
      try {
        TariffsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const tariff = await TariffsService.patchTariff(
        cpo,
        countryCode,
        partyId,
        tariffId,
        patchData
      );
      
      if (!tariff) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Tariff not found: ${tariffId}`
        );
      }
      
      return OCPIResponse.success(res, tariff, OCPI_CONSTANTS.STATUS_CODE.SUCCESS);
      
    } catch (error) {
      console.error('Error in patchTariff:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * DELETE /ocpi/sender/2.2.1/tariffs/:countryCode/:partyId/:tariffId
   * Delete a tariff
   */
  static async deleteTariff(req, res) {
    try {
      const cpo = req.cpo;
      const { countryCode, partyId, tariffId } = req.params;
      
      // Validate party identifiers
      try {
        TariffsController.validatePartyIdentifiers(cpo, countryCode, partyId);
      } catch (error) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          error.message
        );
      }
      
      const deleted = await TariffsService.deleteTariff(cpo, countryCode, partyId, tariffId);
      
      if (!deleted) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Tariff not found: ${tariffId}`
        );
      }
      
      return OCPIResponse.success(
        res,
        null,
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        200,
        'Tariff deleted successfully'
      );
      
    } catch (error) {
      console.error('Error in deleteTariff:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
}

module.exports = TariffsController;
