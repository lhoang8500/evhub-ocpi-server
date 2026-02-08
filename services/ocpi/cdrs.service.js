/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const { Op } = require('sequelize');
const { CDR, CPO, Location, EVSE } = require('../../models');
const { parseOCPIPagination, buildOCPIPaginationHeaders } = require('../../utils/ocpi.utils');

/**
 * CDRs Service
 * Business logic for OCPI 2.2.1 CDRs Module (Sender Interface)
 * 
 * Handles Charge Detail Record operations from CPO
 */
class CDRsService {
  
  /**
   * Get paginated list of CDRs from a CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {Object} query - Query parameters (offset, limit, date_from, date_to)
   * @returns {Object} { cdrs: [], pagination: {} }
   */
  static async getCDRs(cpo, query = {}) {
    const { offset, limit } = parseOCPIPagination(query);
    
    console.log('\n[CDRS] ========================================');
    console.log('[CDRS] GET /cdrs - List Request');
    console.log('[CDRS] CPO:', cpo.party_id, `(${cpo.country_code})`);
    console.log('[CDRS] Pagination: offset=%d, limit=%d', offset, limit);
    if (query.date_from) console.log('[CDRS] Filter: date_from=%s', query.date_from);
    if (query.date_to) console.log('[CDRS] Filter: date_to=%s', query.date_to);
    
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
    
    // Fetch CDRs
    const { rows: cdrs, count } = await CDR.findAndCountAll({
      where,
      offset,
      limit,
      order: [['start_date_time', 'DESC']]
    });
    
    // Format response
    const formattedCDRs = cdrs.map(cdr => this.formatCDRResponse(cdr));
    
    console.log('[CDRS] ✅ Found %d CDRs (total: %d)', cdrs.length, count);
    const totalKwh = cdrs.reduce((sum, cdr) => sum + (cdr.total_energy || 0), 0);
    console.log('[CDRS] Total energy: %.2f kWh', totalKwh);
    console.log('[CDRS] ========================================\n');
    
    // Build pagination info
    const pagination = buildOCPIPaginationHeaders(offset, limit, count);
    
    return {
      cdrs: formattedCDRs,
      pagination
    };
  }
  
  /**
   * Get single CDR by OCPI identifiers
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} cdrId - CDR ID from URL
   * @returns {Object|null} Formatted CDR object or null
   */
  static async getCDR(cpo, countryCode, partyId, cdrId) {
    console.log('\n[CDRS] GET /cdrs/%s/%s/%s', countryCode, partyId, cdrId);
    console.log('[CDRS] CPO:', cpo.party_id, `(${cpo.country_code})`);
    
    const cdr = await CDR.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: cdrId
      }
    });
    
    if (!cdr) {
      console.log('[CDRS] ❌ CDR not found');
      return null;
    }
    
    console.log('[CDRS] ✅ CDR found - Energy: %.2f kWh, Cost: %.2f %s', 
      cdr.total_energy || 0, cdr.total_cost || 0, cdr.currency);
    
    return this.formatCDRResponse(cdr);
  }
  
  /**
   * Validate that location and EVSE in cdr_location belong to the authenticated CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {Object} cdrLocation - cdr_location object from request
   * @throws {Error} If location or EVSE doesn't belong to CPO
   */
  static async validateLocationOwnership(cpo, cdrLocation) {
    console.log('[CDRS] Validating location ownership...');
    console.log('[CDRS] Location ID:', cdrLocation.id, 'EVSE:', cdrLocation.evse_uid, 'Connector:', cdrLocation.connector_id);
    
    // Validate location belongs to CPO
    const location = await Location.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        id: cdrLocation.id
      }
    });
    
    if (!location) {
      throw new Error(`Location ${cdrLocation.id} not found or does not belong to CPO ${cpo.party_id}`);
    }
    
    // Validate EVSE belongs to this location and CPO
    const evse = await EVSE.findOne({
      where: {
        location_id: location.location_id,
        uid: cdrLocation.evse_uid
      }
    });
    
    if (!evse) {
      throw new Error(`EVSE ${cdrLocation.evse_uid} not found in location ${cdrLocation.id} or does not belong to CPO ${cpo.party_id}`);
    }
    
    // Validate connector exists on this EVSE
    if (evse.connectors && Array.isArray(evse.connectors)) {
      const connector = evse.connectors.find(c => c.id === cdrLocation.connector_id);
      if (!connector) {
        throw new Error(`Connector ${cdrLocation.connector_id} not found on EVSE ${cdrLocation.evse_uid}`);
      }
    }
    
    console.log('[CDRS] ✅ Location ownership validated');
    
    return true;
  }
  
  /**
   * Create a new CDR (POST)
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {Object} cdrData - CDR data from request body
   * @returns {Object} Created CDR
   * @throws {Error} If CDR already exists or validation fails
   */
  static async postCDR(cpo, cdrData) {
    // Check if CDR already exists (CDRs are immutable - no PUT/PATCH)
    const existingCDR = await CDR.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: cdrData.country_code.toUpperCase(),
        party_id: cdrData.party_id,
        id: cdrData.id
      }
    });
    
    if (existingCDR) {
      throw new Error(`CDR already exists: ${cdrData.id}`);
    }
    
    // Validate totals (basic validation)
    this.validateCDRTotals(cdrData);
    
    // Validate location and EVSE ownership (security check)
    await this.validateLocationOwnership(cpo, cdrData.cdr_location);
    
    // Prepare CDR data
    const cdrPayload = {
      cpo_id: cpo.cpo_id,
      id: cdrData.id,
      country_code: cdrData.country_code.toUpperCase(),
      party_id: cdrData.party_id,
      
      // Location (cdr_location contains evse_uid, connector_id, etc.)
      cdr_location: cdrData.cdr_location || cdrData.location,
      meter_id: cdrData.meter_id || null,
      
      // Currency & Tariffs
      currency: cdrData.currency,
      tariffs: cdrData.tariffs || null,
      
      // Charging Periods
      charging_periods: cdrData.charging_periods,
      
      // Signed Data
      signed_data: cdrData.signed_data || null,
      
      // Totals
      total_cost: cdrData.total_cost,
      total_fixed_cost: cdrData.total_fixed_cost || null,
      total_energy: cdrData.total_energy,
      total_energy_cost: cdrData.total_energy_cost || null,
      total_time: cdrData.total_time,
      total_time_cost: cdrData.total_time_cost || null,
      total_parking_time: cdrData.total_parking_time || null,
      total_parking_cost: cdrData.total_parking_cost || null,
      total_reservation_cost: cdrData.total_reservation_cost || null,
      
      // Remark & Invoice
      remark: cdrData.remark || null,
      invoice_reference_id: cdrData.invoice_reference_id || null,
      credit: cdrData.credit || false,
      credit_reference_id: cdrData.credit_reference_id || null,
      home_charging_compensation: cdrData.home_charging_compensation || false,
      
      // Session Timing
      start_date_time: new Date(cdrData.start_date_time),
      end_date_time: new Date(cdrData.end_date_time),
      
      // Session Reference
      session_id: cdrData.session_id || null,
      
      // Token & Authorization
      cdr_token: cdrData.cdr_token,
      auth_method: cdrData.auth_method,
      authorization_reference: cdrData.authorization_reference || null,
      
      // Status
      status: 'NEW',
      
      // OCPI Metadata
      last_updated: cdrData.last_updated ? new Date(cdrData.last_updated) : new Date()
    };
    
    // Create CDR
    const cdr = await CDR.create(cdrPayload);
    
    return this.formatCDRResponse(cdr);
  }
  
  /**
   * Validate CDR totals for consistency
   * 
   * @param {Object} cdrData - CDR data to validate
   * @throws {Error} If validation fails
   */
  static validateCDRTotals(cdrData) {
    // Ensure total_energy is positive
    if (cdrData.total_energy < 0) {
      throw new Error('total_energy must be positive');
    }
    
    // Ensure total_time is positive
    if (cdrData.total_time < 0) {
      throw new Error('total_time must be positive');
    }
    
    // Ensure total_cost is present
    if (cdrData.total_cost == null) {
      throw new Error('total_cost is required');
    }
    
    // Validate total_cost structure
    if (typeof cdrData.total_cost !== 'object' || 
        (cdrData.total_cost.excl_vat == null && cdrData.total_cost.incl_vat == null)) {
      throw new Error('total_cost must have excl_vat or incl_vat');
    }
    
    // Validate start < end
    const start = new Date(cdrData.start_date_time);
    const end = new Date(cdrData.end_date_time);
    
    if (start >= end) {
      throw new Error('start_date_time must be before end_date_time');
    }
    
    // Validate charging_periods exist
    if (!cdrData.charging_periods || cdrData.charging_periods.length === 0) {
      throw new Error('charging_periods must contain at least one period');
    }
  }
  
  /**
   * Format CDR for OCPI response
   * 
   * @param {Object} cdr - Sequelize CDR instance
   * @returns {Object} OCPI-formatted CDR
   */
  static formatCDRResponse(cdr) {
    const data = cdr.toJSON ? cdr.toJSON() : cdr;
    
    return {
      country_code: data.country_code,
      party_id: data.party_id,
      id: data.id,
      
      start_date_time: data.start_date_time.toISOString(),
      end_date_time: data.end_date_time.toISOString(),
      
      session_id: data.session_id,
      
      cdr_token: data.cdr_token,
      auth_method: data.auth_method,
      ...(data.authorization_reference && { authorization_reference: data.authorization_reference }),
      
      cdr_location: data.cdr_location || data.location,
      ...(data.meter_id && { meter_id: data.meter_id }),
      
      currency: data.currency,
      ...(data.tariffs && { tariffs: data.tariffs }),
      
      charging_periods: data.charging_periods,
      
      ...(data.signed_data && { signed_data: data.signed_data }),
      
      total_cost: data.total_cost,
      ...(data.total_fixed_cost && { total_fixed_cost: data.total_fixed_cost }),
      total_energy: parseFloat(data.total_energy),
      ...(data.total_energy_cost && { total_energy_cost: data.total_energy_cost }),
      total_time: parseFloat(data.total_time),
      ...(data.total_time_cost && { total_time_cost: data.total_time_cost }),
      ...(data.total_parking_time && { total_parking_time: parseFloat(data.total_parking_time) }),
      ...(data.total_parking_cost && { total_parking_cost: data.total_parking_cost }),
      ...(data.total_reservation_cost && { total_reservation_cost: data.total_reservation_cost }),
      
      ...(data.remark && { remark: data.remark }),
      ...(data.invoice_reference_id && { invoice_reference_id: data.invoice_reference_id }),
      ...(data.credit && { credit: data.credit }),
      ...(data.credit_reference_id && { credit_reference_id: data.credit_reference_id }),
      ...(data.home_charging_compensation && { home_charging_compensation: data.home_charging_compensation }),
      
      last_updated: data.last_updated.toISOString()
    };
  }
}

module.exports = CDRsService;
