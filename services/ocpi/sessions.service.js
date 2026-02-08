/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const { Op } = require('sequelize');
const { Session, CPO, Location, EVSE, Connector } = require('../../models');
const { parseOCPIPagination, buildOCPIPaginationHeaders } = require('../../utils/ocpi.utils');

/**
 * Sessions Service
 * Business logic for OCPI 2.2.1 Sessions Module (Sender Interface)
 * 
 * Handles charging session CRUD operations from CPO
 */
class SessionsService {
  
  /**
   * Validate that location, EVSE, and connector exist and belong to the CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} locationId - Location ID to validate
   * @param {string} evseUid - EVSE UID to validate
   * @param {string} connectorId - Connector ID to validate
   * @throws {Error} If validation fails
   */
  static async validateLocationReferences(cpo, locationId, evseUid, connectorId) {
    // Check if Location exists and belongs to CPO
    const location = await Location.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        id: locationId
      }
    });
    
    if (!location) {
      throw new Error(`Location not found or does not belong to this CPO: ${locationId}`);
    }
    
    // Check if EVSE exists in this Location
    const evse = await EVSE.findOne({
      where: {
        location_id: location.location_id,
        uid: evseUid
      }
    });
    
    if (!evse) {
      throw new Error(`EVSE not found in location ${locationId}: ${evseUid}`);
    }
    
    // Check if Connector exists in this EVSE
    const connector = await Connector.findOne({
      where: {
        evse_id: evse.evse_id,
        id: connectorId
      }
    });
    
    if (!connector) {
      throw new Error(`Connector not found in EVSE ${evseUid}: ${connectorId}`);
    }
    
    return { location, evse, connector };
  }
  
  /**
   * Get paginated list of sessions from a CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {Object} query - Query parameters (offset, limit, date_from, date_to)
   * @returns {Object} { sessions: [], pagination: {} }
   */
  static async getSessions(cpo, query = {}) {
    const { offset, limit } = parseOCPIPagination(query);
    
    console.log('\n[SESSIONS] ========================================');
    console.log('[SESSIONS] GET /sessions - List Request');
    console.log('[SESSIONS] CPO:', cpo.party_id, `(${cpo.country_code})`);
    console.log('[SESSIONS] Pagination: offset=%d, limit=%d', offset, limit);
    if (query.date_from) console.log('[SESSIONS] Filter: date_from=%s', query.date_from);
    if (query.date_to) console.log('[SESSIONS] Filter: date_to=%s', query.date_to);
    
    // Build filter conditions
    const where = {
      cpo_id: cpo.cpo_id
    };
    
    // Filter by date range if provided
    if (query.date_from) {
      where.last_updated = {
        [Op.gte]: new Date(query.date_from)
      };
    }
    
    if (query.date_to) {
      where.last_updated = {
        ...where.last_updated,
        [Op.lte]: new Date(query.date_to)
      };
    }
    
    // Fetch sessions
    const { rows: sessions, count } = await Session.findAndCountAll({
      where,
      offset,
      limit,
      order: [['start_date_time', 'DESC']]
    });
    
    // Format response
    const formattedSessions = sessions.map(session => this.formatSessionResponse(session));
    
    console.log('[SESSIONS] ✅ Found %d sessions (total: %d)', sessions.length, count);
    console.log('[SESSIONS] ========================================\n');
    
    // Build pagination info
    const pagination = buildOCPIPaginationHeaders(offset, limit, count);
    
    return {
      sessions: formattedSessions,
      pagination
    };
  }
  
  /**
   * Get single session by OCPI identifiers
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} sessionId - Session ID from URL
   * @returns {Object|null} Formatted session object or null
   */
  static async getSession(cpo, countryCode, partyId, sessionId) {
    console.log('\n[SESSIONS] GET /sessions/%s/%s/%s', countryCode, partyId, sessionId);
    console.log('[SESSIONS] CPO:', cpo.party_id, `(${cpo.country_code})`);
    
    const session = await Session.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: sessionId
      }
    });
    
    if (!session) {
      console.log('[SESSIONS] ❌ Session not found');
      return null;
    }
    
    console.log('[SESSIONS] ✅ Session found - Status:', session.status, 'kWh:', session.kwh);
    
    return this.formatSessionResponse(session);
  }
  
  /**
   * Create or replace a session (PUT)
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} sessionId - Session ID from URL
   * @param {Object} sessionData - Session data from request body
   * @returns {Object} { session, isNew }
   */
  static async putSession(cpo, countryCode, partyId, sessionId, sessionData) {
    console.log('\n[SESSIONS] ========================================');
    console.log('[SESSIONS] PUT /sessions/%s/%s/%s', countryCode, partyId, sessionId);
    console.log('[SESSIONS] CPO:', cpo.party_id, `(${cpo.country_code})`);
    console.log('[SESSIONS] Location:', sessionData.location_id);
    console.log('[SESSIONS] EVSE:', sessionData.evse_uid);
    console.log('[SESSIONS] Connector:', sessionData.connector_id);
    console.log('[SESSIONS] Status:', sessionData.status);
    console.log('[SESSIONS] kWh:', sessionData.kwh);
    
    // Validate that URL params match body params
    if (sessionData.country_code && sessionData.country_code.toUpperCase() !== countryCode.toUpperCase()) {
      throw new Error('Country code in URL does not match body');
    }
    
    if (sessionData.party_id && sessionData.party_id !== partyId) {
      throw new Error('Party ID in URL does not match body');
    }
    
    if (sessionData.id && sessionData.id !== sessionId) {
      throw new Error('Session ID in URL does not match body');
    }
    
    // Validate location, EVSE, and connector references
    await this.validateLocationReferences(
      cpo,
      sessionData.location_id,
      sessionData.evse_uid,
      sessionData.connector_id
    );
    
    // Check if session already exists
    let session = await Session.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: sessionId
      }
    });
    
    const isNew = !session;
    
    // Prepare session data
    const sessionPayload = {
      cpo_id: cpo.cpo_id,
      id: sessionId,
      country_code: countryCode.toUpperCase(),
      party_id: partyId,
      location_id: sessionData.location_id,
      evse_uid: sessionData.evse_uid,
      connector_id: sessionData.connector_id,
      auth_method: sessionData.auth_method,
      start_date_time: new Date(sessionData.start_date_time),
      end_date_time: sessionData.end_date_time ? new Date(sessionData.end_date_time) : null,
      kwh: sessionData.kwh || 0,
      cdr_token: sessionData.cdr_token || null,
      currency: sessionData.currency,
      charging_periods: sessionData.charging_periods || null,
      total_cost: sessionData.total_cost || null,
      status: sessionData.status || 'PENDING',
      last_updated: sessionData.last_updated ? new Date(sessionData.last_updated) : new Date()
    };
    
    if (isNew) {
      // Create new session
      session = await Session.create(sessionPayload);
    } else {
      // Update existing session
      await session.update(sessionPayload);
    }
        console.log('[SESSIONS] ✅ Session %s - ID: %s', isNew ? 'created' : 'updated', sessionId);
    console.log('[SESSIONS] ========================================\n');
        return {
      session: this.formatSessionResponse(session),
      isNew
    };
  }
  
  /**
   * Partially update a session (PATCH)
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} sessionId - Session ID from URL
   * @param {Object} patchData - Partial session data
   * @returns {Object|null} Updated session or null if not found
   */
  static async patchSession(cpo, countryCode, partyId, sessionId, patchData) {
    const session = await Session.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: sessionId
      }
    });
    
    if (!session) {
      return null;
    }
    
    // Allowed fields for PATCH
    const allowedFields = [
      'kwh',
      'end_date_time',
      'charging_periods',
      'total_cost',
      'status',
      'last_updated'
    ];
    
    const updateData = {};
    
    for (const field of allowedFields) {
      if (patchData.hasOwnProperty(field)) {
        if (field === 'end_date_time' || field === 'last_updated') {
          updateData[field] = patchData[field] ? new Date(patchData[field]) : null;
        } else {
          updateData[field] = patchData[field];
        }
      }
    }
    
    // Update last_updated if not explicitly provided
    if (!updateData.last_updated) {
      updateData.last_updated = new Date();
    }
    
    await session.update(updateData);
    
    return this.formatSessionResponse(session);
  }
  
  /**
   * Format session for OCPI response
   * 
   * @param {Object} session - Sequelize Session instance
   * @returns {Object} OCPI-formatted session
   */
  static formatSessionResponse(session) {
    const data = session.toJSON ? session.toJSON() : session;
    
    return {
      country_code: data.country_code,
      party_id: data.party_id,
      id: data.id,
      start_date_time: data.start_date_time.toISOString(),
      ...(data.end_date_time && { end_date_time: data.end_date_time.toISOString() }),
      kwh: parseFloat(data.kwh),
      cdr_token: data.cdr_token,
      auth_method: data.auth_method,
      location_id: data.location_id,
      evse_uid: data.evse_uid,
      connector_id: data.connector_id,
      currency: data.currency,
      ...(data.charging_periods && { charging_periods: data.charging_periods }),
      ...(data.total_cost && { total_cost: data.total_cost }),
      status: data.status,
      last_updated: data.last_updated.toISOString()
    };
  }
}

module.exports = SessionsService;
