/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const { v4: uuidv4 } = require('uuid');
const { Command, CPO, Location, EVSE, Connector } = require('../../models');
const CPOClient = require('../http/cpo.client');
const { getBaseUrl } = require('../../config/ocpi.versions');

/**
 * Commands Service
 * Business logic for OCPI 2.2.1 Commands Module
 * 
 * Hub sends commands to CPO (Sender Interface)
 */
class CommandsService {
	
	/**
	 * Validate that location_id, evse_uid, connector_id belong to the CPO
	 * This prevents Hub from sending commands to wrong CPO's infrastructure
	 * 
	 * @param {Object} cpo - CPO object
	 * @param {string} locationId - OCPI location ID (not database PK)
	 * @param {string} evseUid - OCPI EVSE UID (optional)
	 * @param {string} connectorId - OCPI connector ID (optional)
	 * @throws {Error} If location/EVSE/connector doesn't belong to CPO
	 */
	static async _validateLocationOwnership(cpo, locationId, evseUid = null, connectorId = null) {
		if (!locationId) {
			return; // No validation needed if location_id not provided
		}
		
		// 1. Validate location belongs to CPO (using OCPI location.id, not database PK)
		const location = await Location.findOne({
			where: {
				cpo_id: cpo.cpo_id,
				id: locationId  // OCPI location.id (string)
			}
		});
		
		if (!location) {
			throw new Error(`Location '${locationId}' not found or does not belong to CPO ${cpo.party_id}`);
		}
		
		// 2. Validate EVSE belongs to this location (if evse_uid provided)
		if (evseUid) {
			const evse = await EVSE.findOne({
				where: {
					location_id: location.location_id,  // Database PK
					uid: evseUid  // OCPI evse.uid (string)
				}
			});
			
			if (!evse) {
				throw new Error(`EVSE '${evseUid}' not found in location '${locationId}' or does not belong to CPO ${cpo.party_id}`);
			}
			
			// 3. Validate connector exists on this EVSE (if connector_id provided)
			if (connectorId) {
				// Tìm trong bảng connectors thuộc về EVSE này
				let connector = await Connector.findOne({
					where: {
						evse_id: evse.evse_id, // Database PK
						id: connectorId // OCPI connector.id (string)
					}
				});
				if (!connector) {
					throw new Error(`Connector '${connectorId}' not found on EVSE '${evseUid}' in location '${locationId}'`);
				}
			}              
		} else if (connectorId) {
			// connector_id provided but evse_uid missing - this is invalid
			throw new Error('connector_id requires evse_uid to be specified');
		}
		
		return true;
	}
	
	/**
	 * Build command payload with response_url and validation
	 * 
	 * @param {string} commandType - Command type
	 * @param {string} commandId - Command ID
	 * @param {Object} commandData - Original command data
	 * @returns {Object} Command payload ready to send to CPO
	 * @throws {Error} If required fields missing
	 */
	static _buildCommandPayload(commandType, commandId, commandData) {
		// Auto-fill response_url (OCPI requires this for async callback)
		const baseUrl = getBaseUrl();
		const responseUrl = `${baseUrl}/ocpi/2.2.1/commands/${commandType}/${commandId}`;
		
		// Validate required fields based on command type
		switch (commandType) {
			case 'START_SESSION':
				if (!commandData.token) {
					throw new Error('START_SESSION requires token');
				}
				if (!commandData.location_id) {
					throw new Error('START_SESSION requires location_id for CPO to locate charging point');
				}
				// evse_uid is optional but recommended for precise location
				// connector_id is optional (CPO will choose available connector)
				break;
			
			case 'STOP_SESSION':
				if (!commandData.session_id) {
					throw new Error('STOP_SESSION requires session_id');
				}
				break;
			
			case 'RESERVE_NOW':
				if (!commandData.token) {
					throw new Error('RESERVE_NOW requires token');
				}
				if (!commandData.expiry_date) {
					throw new Error('RESERVE_NOW requires expiry_date');
				}
				if (!commandData.reservation_id) {
					throw new Error('RESERVE_NOW requires reservation_id');
				}
				if (!commandData.location_id) {
					throw new Error('RESERVE_NOW requires location_id for CPO to locate charging point');
				}
				// evse_uid is optional
				break;
			
			case 'UNLOCK_CONNECTOR':
				if (!commandData.location_id) {
					throw new Error('UNLOCK_CONNECTOR requires location_id');
				}
				if (!commandData.evse_uid) {
					throw new Error('UNLOCK_CONNECTOR requires evse_uid');
				}
				if (!commandData.connector_id) {
					throw new Error('UNLOCK_CONNECTOR requires connector_id to identify exact connector');
				}
				break;
			
			case 'CANCEL_RESERVATION':
				if (!commandData.reservation_id) {
					throw new Error('CANCEL_RESERVATION requires reservation_id');
				}
				break;
			
			default:
				throw new Error(`Unknown command type: ${commandType}`);
		}
		
		// Build payload with response_url
		return {
			...commandData,
			response_url: responseUrl
		};
	}
	
	/**
	 * Get command by ID
	 * 
	 * @param {string} commandId - OCPI command ID
	 * @returns {Object|null} Command object
	 */
	static async getCommand(commandId) {
		const command = await Command.findOne({
			where: { id: commandId },
			include: [{
				model: CPO,
				as: 'cpo',
				attributes: ['cpo_id', 'party_id', 'country_code', 'name', 'status']
			}]
		});
		
		return command;
	}
	
	/**
	 * Get all commands (with filters)
	 * 
	 * @param {Object} filters - Filter options
	 * @returns {Array} List of commands
	 */
	static async getCommands(filters = {}) {
		const where = {};
		
		if (filters.cpo_id) {
			where.cpo_id = filters.cpo_id;
		}
		
		if (filters.status) {
			where.status = filters.status;
		}
		
		if (filters.command_type) {
			where.command_type = filters.command_type;
		}
		
		const commands = await Command.findAll({
			where,
			include: [{
				model: CPO,
				as: 'cpo',
				attributes: ['cpo_id', 'party_id', 'country_code', 'name']
			}],
			order: [['created_at', 'DESC']],
			limit: filters.limit || 100
		});
		
		return commands;
	}
	
	/**
	 * Send START_SESSION command to CPO
	 * 
	 * @param {number} cpoId - CPO ID
	 * @param {Object} commandData - Command data
	 * @param {Object} options - Additional options
	 * @returns {Object} Created command
	 */
	static async sendStartSession(cpoId, commandData, options = {}) {
		console.log('\n[COMMANDS] ========================================');
		console.log('[COMMANDS] Sending START_SESSION command');
		console.log('[COMMANDS] CPO ID:', cpoId);
		console.log('[COMMANDS] Location:', commandData.location_id);
		console.log('[COMMANDS] EVSE:', commandData.evse_uid || 'not specified');
		console.log('[COMMANDS] Connector:', commandData.connector_id || 'not specified');
		
		// Validate CPO
		const cpo = await CPOClient.getCPO(cpoId);
		
		// Validate location/EVSE/connector ownership (security check)
		await this._validateLocationOwnership(
			cpo,
			commandData.location_id,
			commandData.evse_uid,
			commandData.connector_id
		);
		
		// Create command record
		const commandId = uuidv4();
		const timeout = options.timeout || 300000; // 5 minutes default
		
		// Validate and build payload with response_url
		const payload = this._buildCommandPayload('START_SESSION', commandId, commandData);
		
		const command = await Command.create({
			id: commandId,
			cpo_id: cpoId,
			command_type: 'START_SESSION',
			request_data: payload,
			status: 'PENDING',
			timeout_at: new Date(Date.now() + timeout),
			initiated_by: options.initiated_by || 'system',
			callback_url: options.callback_url
		});
		
		console.log('[COMMANDS] ✅ Command created - ID:', commandId);
		console.log('[COMMANDS] Sending to CPO:', cpo.party_id, `(${cpo.country_code})`);
		console.log('[COMMANDS] Timeout:', timeout / 1000, 'seconds');
		
		// Send to CPO asynchronously
		this._sendCommandToCPO(command.command_id, cpo, commandId, payload, 'START_SESSION')
			.catch(error => {
				console.error('[COMMANDS] ❌ Failed to send START_SESSION command %s:', commandId, error.message);
			});
		
		console.log('[COMMANDS] ========================================\n');
		
		return command;
	}
	
	/**
	 * Send STOP_SESSION command to CPO
	 * 
	 * @param {number} cpoId - CPO ID
	 * @param {Object} commandData - Command data (must include session_id)
	 * @param {Object} options - Additional options
	 * @returns {Object} Created command
	 */
	static async sendStopSession(cpoId, commandData, options = {}) {
		console.log('\n[COMMANDS] Sending STOP_SESSION command');
		console.log('[COMMANDS] CPO ID:', cpoId);
		console.log('[COMMANDS] Session ID:', commandData.session_id);
		
		// Validate CPO
		const cpo = await CPOClient.getCPO(cpoId);
		
		// Create command record
		const commandId = uuidv4();
		const timeout = options.timeout || 300000; // 5 minutes default
		
		// Validate and build payload with response_url
		const payload = this._buildCommandPayload('STOP_SESSION', commandId, commandData);
		
		const command = await Command.create({
			id: commandId,
			cpo_id: cpoId,
			command_type: 'STOP_SESSION',
			request_data: payload,
			status: 'PENDING',
			timeout_at: new Date(Date.now() + timeout),
			initiated_by: options.initiated_by || 'system',
			callback_url: options.callback_url
		});
		
		console.log('[COMMANDS] ✅ Command created - ID:', commandId);
		console.log('[COMMANDS] Sending to CPO:', cpo.party_id, `(${cpo.country_code})`);
		
		// Send to CPO asynchronously
		this._sendCommandToCPO(command.command_id, cpo, commandId, payload, 'STOP_SESSION')
			.catch(error => {
				console.error('[COMMANDS] ❌ Failed to send STOP_SESSION command %s:', commandId, error.message);
			});
		
		return command;
	}
	
	/**
	 * Send RESERVE_NOW command to CPO
	 * 
	 * @param {number} cpoId - CPO ID
	 * @param {Object} commandData - Reservation data
	 * @param {Object} options - Additional options
	 * @returns {Object} Created command
	 */
	static async sendReserveNow(cpoId, commandData, options = {}) {
		const cpo = await CPOClient.getCPO(cpoId);
		
		// Validate location/EVSE ownership
		await this._validateLocationOwnership(
			cpo,
			commandData.location_id,
			commandData.evse_uid
		);
		
		const commandId = uuidv4();
		const timeout = options.timeout || 120000; // 2 minutes default
		
		// Validate and build payload with response_url
		const payload = this._buildCommandPayload('RESERVE_NOW', commandId, commandData);
		
		const command = await Command.create({
			id: commandId,
			cpo_id: cpoId,
			command_type: 'RESERVE_NOW',
			request_data: payload,
			status: 'PENDING',
			timeout_at: new Date(Date.now() + timeout),
			initiated_by: options.initiated_by || 'system',
			callback_url: options.callback_url
		});
		
		this._sendCommandToCPO(command.command_id, cpo, commandId, payload, 'RESERVE_NOW')
			.catch(error => {
				console.error(`Failed to send RESERVE_NOW command ${commandId}:`, error);
			});
		
		return command;
	}
	
	/**
	 * Send UNLOCK_CONNECTOR command to CPO
	 * 
	 * @param {number} cpoId - CPO ID
	 * @param {Object} commandData - Unlock data
	 * @param {Object} options - Additional options
	 * @returns {Object} Created command
	 */
	static async sendUnlockConnector(cpoId, commandData, options = {}) {
		const cpo = await CPOClient.getCPO(cpoId);
		
		// Validate location/EVSE/connector ownership (all required for UNLOCK)
		await this._validateLocationOwnership(
			cpo,
			commandData.location_id,
			commandData.evse_uid,
			commandData.connector_id
		);
		
		const commandId = uuidv4();
		const timeout = options.timeout || 60000; // 1 minute default
		
		// Validate and build payload with response_url
		const payload = this._buildCommandPayload('UNLOCK_CONNECTOR', commandId, commandData);
		
		const command = await Command.create({
			id: commandId,
			cpo_id: cpoId,
			command_type: 'UNLOCK_CONNECTOR',
			request_data: payload,
			status: 'PENDING',
			timeout_at: new Date(Date.now() + timeout),
			initiated_by: options.initiated_by || 'system',
			callback_url: options.callback_url
		});
		
		this._sendCommandToCPO(command.command_id, cpo, commandId, payload, 'UNLOCK_CONNECTOR')
			.catch(error => {
				console.error(`Failed to send UNLOCK_CONNECTOR command ${commandId}:`, error);
			});
		
		return command;
	}
	
	/**
	 * Send CANCEL_RESERVATION command to CPO
	 * 
	 * @param {number} cpoId - CPO ID
	 * @param {Object} commandData - Cancellation data
	 * @param {Object} options - Additional options
	 * @returns {Object} Created command
	 */
	static async sendCancelReservation(cpoId, commandData, options = {}) {
		const cpo = await CPOClient.getCPO(cpoId);
		
		const commandId = uuidv4();
		const timeout = options.timeout || 60000; // 1 minute default
		
		// Validate and build payload with response_url
		const payload = this._buildCommandPayload('CANCEL_RESERVATION', commandId, commandData);
		
		const command = await Command.create({
			id: commandId,
			cpo_id: cpoId,
			command_type: 'CANCEL_RESERVATION',
			request_data: payload,
			status: 'PENDING',
			timeout_at: new Date(Date.now() + timeout),
			initiated_by: options.initiated_by || 'system',
			callback_url: options.callback_url
		});
		
		this._sendCommandToCPO(command.command_id, cpo, commandId, payload, 'CANCEL_RESERVATION')
			.catch(error => {
				console.error(`Failed to send CANCEL_RESERVATION command ${commandId}:`, error);
			});
		
		return command;
	}
	
	/**
	 * Internal method to send command to CPO
	 * 
	 * @private
	 * @param {number} internalCommandId - Internal command ID
	 * @param {Object} cpo - CPO object
	 * @param {string} commandId - OCPI command ID
	 * @param {Object} commandData - Command data
	 * @param {string} commandType - Command type
	 */
	static async _sendCommandToCPO(internalCommandId, cpo, commandId, commandData, commandType) {
		try {
			// Update status to SENT
			await Command.update(
				{ 
					status: 'SENT',
					sent_at: new Date()
				},
				{ where: { command_id: internalCommandId } }
			);
			
			// Send to CPO based on command type
			let response;
			switch (commandType) {
				case 'START_SESSION':
					response = await CPOClient.sendStartSession(cpo, commandId, commandData);
					break;
				case 'STOP_SESSION':
					response = await CPOClient.sendStopSession(cpo, commandId, commandData);
					break;
				case 'RESERVE_NOW':
					response = await CPOClient.sendReserveNow(cpo, commandId, commandData);
					break;
				case 'UNLOCK_CONNECTOR':
					response = await CPOClient.sendUnlockConnector(cpo, commandId, commandData);
					break;
				case 'CANCEL_RESERVATION':
					response = await CPOClient.sendCancelReservation(cpo, commandId, commandData);
					break;
				default:
					throw new Error(`Unknown command type: ${commandType}`);
			}
			
			// Update command with initial response
			if (response.success) {
				await Command.update(
					{
						status: 'ACCEPTED',
						response_message: response.message
					},
					{ where: { command_id: internalCommandId } }
				);
			} else {
				await Command.update(
					{
						status: 'REJECTED',
						response_message: response.message,
						response_data: response.error
					},
					{ where: { command_id: internalCommandId } }
				);
			}
			
		} catch (error) {
			console.error(`Error sending command to CPO:`, error);
			
			// Update command status to FAILED
			await Command.update(
				{
					status: 'FAILED',
					response_message: error.message
				},
				{ where: { command_id: internalCommandId } }
			);
			
			throw error;
		}
	}
	
	/**
	 * Handle async command result from CPO callback
	 * 
	 * @param {string} commandId - OCPI command ID
	 * @param {Object} resultData - Result data from CPO
	 * @returns {Object} Updated command
	 */
	static async handleCommandResult(commandId, resultData) {
		console.log('\n[COMMANDS] ========================================');
		console.log('[COMMANDS] Received command result callback');
		console.log('[COMMANDS] Command ID:', commandId);
		console.log('[COMMANDS] Result:', resultData.result);
		if (resultData.message) console.log('[COMMANDS] Message:', resultData.message);
		
		const command = await Command.findOne({
			where: { id: commandId }
		});
		
		if (!command) {
			console.log('[COMMANDS] ❌ Command not found');
			throw new Error(`Command not found: ${commandId}`);
		}
		
		// Map OCPI result to command status
		let status = 'COMPLETED';
		if (resultData.result === 'REJECTED' || resultData.result === 'FAILED') {
			status = 'FAILED';
		} else if (resultData.result === 'TIMEOUT') {
			status = 'TIMEOUT';
		}
		
		// Update command
		await command.update({
			status,
			result: resultData.result,
			response_message: resultData.message || 'Command completed',
			response_data: resultData,
			completed_at: new Date()
		});
		
		console.log('[COMMANDS] ✅ Command updated - Final status:', status);
		console.log('[COMMANDS] ========================================\n');
		
		// TODO: Call callback webhook if configured
		if (command.callback_url) {
			this._notifyCallback(command).catch(err => {
				console.error(`Failed to notify callback for command ${commandId}:`, err);
			});
		}
		
		return command;
	}
	
	/**
	 * Notify callback webhook
	 * 
	 * @private
	 * @param {Object} command - Command object
	 */
	static async _notifyCallback(command) {
		// TODO: Implement webhook notification
		console.log(`[CommandsService] Would notify callback: ${command.callback_url}`);
	}
	
	/**
	 * Check and timeout expired commands
	 * 
	 * @returns {number} Number of timed out commands
	 */
	static async checkTimeouts() {
		const { Op } = require('sequelize');
		
		const expiredCommands = await Command.findAll({
			where: {
				status: ['PENDING', 'SENT', 'ACCEPTED'],
				timeout_at: {
					[Op.lt]: new Date()
				}
			}
		});
		
		for (const command of expiredCommands) {
			await command.update({
				status: 'TIMEOUT',
				result: 'TIMEOUT',
				response_message: 'Command timed out',
				completed_at: new Date()
			});
		}
		
		return expiredCommands.length;
	}
	
	/**
	 * Format command response for API
	 * 
	 * @param {Object} command - Command object
	 * @returns {Object} Formatted response
	 */
	static formatCommandResponse(command) {
		return {
			id: command.id,
			command_type: command.command_type,
			status: command.status,
			result: command.result,
			request_data: command.request_data,
			response_message: command.response_message,
			response_data: command.response_data,
			created_at: command.created_at,
			sent_at: command.sent_at,
			completed_at: command.completed_at,
			timeout_at: command.timeout_at
		};
	}
}

module.exports = CommandsService;
