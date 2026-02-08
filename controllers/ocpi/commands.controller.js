/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const CommandsService = require('../../services/ocpi/commands.service');
const OCPIResponse = require('../../utils/ocpi.response');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');

/**
 * Commands Controller
 * OCPI 2.2.1 Commands Module
 * 
 * Hub sends commands to CPO (Sender Interface)
 * Hub receives async command results from CPO
 */
class CommandsController {
  
  /**
   * POST /commands/start-session
   * Send START_SESSION command to CPO
   */
  static async startSession(req, res) {
    try {
      const { cpo_id, ...commandData } = req.body;
      
      if (!cpo_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: cpo_id'
        );
      }
      
      const command = await CommandsService.sendStartSession(
        cpo_id,
        commandData,
        {
          initiated_by: req.user?.username || 'api',
          callback_url: req.body.callback_url
        }
      );
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        201
      );
      
    } catch (error) {
      console.error('Error in startSession:', error);
      
      if (error.message.includes('not found') || error.message.includes('not active')) {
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
   * POST /commands/stop-session
   * Send STOP_SESSION command to CPO
   */
  static async stopSession(req, res) {
    try {
      const { cpo_id, ...commandData } = req.body;
      
      if (!cpo_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: cpo_id'
        );
      }
      
      if (!commandData.session_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: session_id'
        );
      }
      
      const command = await CommandsService.sendStopSession(
        cpo_id,
        commandData,
        {
          initiated_by: req.user?.username || 'api',
          callback_url: req.body.callback_url
        }
      );
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        201
      );
      
    } catch (error) {
      console.error('Error in stopSession:', error);
      
      if (error.message.includes('not found') || error.message.includes('not active')) {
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
   * POST /commands/reserve-now
   * Send RESERVE_NOW command to CPO
   */
  static async reserveNow(req, res) {
    try {
      const { cpo_id, ...commandData } = req.body;
      
      if (!cpo_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: cpo_id'
        );
      }
      
      const command = await CommandsService.sendReserveNow(
        cpo_id,
        commandData,
        {
          initiated_by: req.user?.username || 'api',
          callback_url: req.body.callback_url
        }
      );
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        201
      );
      
    } catch (error) {
      console.error('Error in reserveNow:', error);
      
      if (error.message.includes('not found') || error.message.includes('not active')) {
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
   * POST /commands/unlock-connector
   * Send UNLOCK_CONNECTOR command to CPO
   */
  static async unlockConnector(req, res) {
    try {
      const { cpo_id, ...commandData } = req.body;
      
      if (!cpo_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: cpo_id'
        );
      }
      
      const command = await CommandsService.sendUnlockConnector(
        cpo_id,
        commandData,
        {
          initiated_by: req.user?.username || 'api',
          callback_url: req.body.callback_url
        }
      );
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        201
      );
      
    } catch (error) {
      console.error('Error in unlockConnector:', error);
      
      if (error.message.includes('not found') || error.message.includes('not active')) {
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
   * POST /commands/cancel-reservation
   * Send CANCEL_RESERVATION command to CPO
   */
  static async cancelReservation(req, res) {
    try {
      const { cpo_id, ...commandData } = req.body;
      
      if (!cpo_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: cpo_id'
        );
      }
      
      if (!commandData.reservation_id) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.INVALID_PARAMETERS,
          'Missing required field: reservation_id'
        );
      }
      
      const command = await CommandsService.sendCancelReservation(
        cpo_id,
        commandData,
        {
          initiated_by: req.user?.username || 'api',
          callback_url: req.body.callback_url
        }
      );
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS,
        201
      );
      
    } catch (error) {
      console.error('Error in cancelReservation:', error);
      
      if (error.message.includes('not found') || error.message.includes('not active')) {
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
   * GET /commands/:command_id
   * Get command status
   */
  static async getCommand(req, res) {
    try {
      const { command_id } = req.params;
      
      const command = await CommandsService.getCommand(command_id);
      
      if (!command) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
          `Command not found: ${command_id}`
        );
      }
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS
      );
      
    } catch (error) {
      console.error('Error in getCommand:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * GET /commands
   * List commands (with filters)
   */
  static async listCommands(req, res) {
    try {
      const filters = {
        cpo_id: req.query.cpo_id,
        status: req.query.status,
        command_type: req.query.command_type,
        limit: req.query.limit || 100
      };
      
      const commands = await CommandsService.getCommands(filters);
      
      return OCPIResponse.success(
        res,
        commands.map(cmd => CommandsService.formatCommandResponse(cmd)),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS
      );
      
    } catch (error) {
      console.error('Error in listCommands:', error);
      return OCPIResponse.serverError(
        res,
        OCPI_CONSTANTS.STATUS_CODE.GENERIC_SERVER_ERROR,
        error.message
      );
    }
  }
  
  /**
   * POST /ocpi/sender/2.2.1/commands/:command_type/:command_id
   * Async callback from CPO with command result
   */
  static async handleCommandResult(req, res) {
    try {
      const { command_id } = req.params;
      const resultData = req.body;
      
      const command = await CommandsService.handleCommandResult(command_id, resultData);
      
      return OCPIResponse.success(
        res,
        CommandsService.formatCommandResponse(command),
        OCPI_CONSTANTS.STATUS_CODE.SUCCESS
      );
      
    } catch (error) {
      console.error('Error in handleCommandResult:', error);
      
      if (error.message.includes('not found')) {
        return OCPIResponse.clientError(
          res,
          OCPI_CONSTANTS.STATUS_CODE.CLIENT_ERROR,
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

module.exports = CommandsController;
