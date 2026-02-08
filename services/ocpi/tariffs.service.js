/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const { Op } = require('sequelize');
// const Tariff = require('../../models/ocpi/tariff.model');
// const TariffElement = require('../../models/ocpi/tariff.element.model');
// const CPO = require('../../models/ocpi/cpo.model');
const { Tariff, TariffElement, CPO } = require('../../models');
const { parseOCPIPagination, buildOCPIPaginationHeaders } = require('../../utils/ocpi.utils');

/**
 * Tariffs Service
 * Business logic for OCPI 2.2.1 Tariffs Module (Sender Interface)
 * 
 * Handles tariff CRUD operations from CPO
 */
class TariffsService {
  
  /**
   * Get paginated list of tariffs from a CPO
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {Object} query - Query parameters (offset, limit, date_from, date_to)
   * @returns {Object} { tariffs: [], pagination: {} }
   */
  static async getTariffs(cpo, query = {}) {
    const { offset, limit } = parseOCPIPagination(query);
    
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
    
    // Fetch tariffs with elements
    const { rows: tariffs, count } = await Tariff.findAndCountAll({
      where,
      include: [{
        model: TariffElement,
        as: 'elements',
        attributes: ['element_id', 'price_components', 'restrictions']
      }],
      offset,
      limit,
      order: [['last_updated', 'DESC']]
    });
    
    // Format response
    const formattedTariffs = tariffs.map(tariff => this.formatTariffResponse(tariff));
    
    // Build pagination info
    const pagination = buildOCPIPaginationHeaders(offset, limit, count);
    
    return {
      tariffs: formattedTariffs,
      pagination
    };
  }
  
  /**
   * Get single tariff by OCPI identifiers
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} tariffId - Tariff ID from URL
   * @returns {Object|null} Formatted tariff object or null
   */
  static async getTariff(cpo, countryCode, partyId, tariffId) {
    const tariff = await Tariff.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: tariffId
      },
      include: [{
        model: TariffElement,
        as: 'elements',
        attributes: ['element_id', 'price_components', 'restrictions']
      }]
    });
    
    if (!tariff) {
      return null;
    }
    
    return this.formatTariffResponse(tariff);
  }
  
  /**
   * Create or replace a tariff (PUT)
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} tariffId - Tariff ID from URL
   * @param {Object} tariffData - Tariff data from request body
   * @returns {Object} { tariff, isNew }
   */
  static async putTariff(cpo, countryCode, partyId, tariffId, tariffData) {
    // Validate that URL params match body params
    if (tariffData.country_code && tariffData.country_code.toUpperCase() !== countryCode.toUpperCase()) {
      throw new Error('Country code in URL does not match body');
    }
    
    if (tariffData.party_id && tariffData.party_id !== partyId) {
      throw new Error('Party ID in URL does not match body');
    }
    
    if (tariffData.id && tariffData.id !== tariffId) {
      throw new Error('Tariff ID in URL does not match body');
    }
    
    // Check if tariff already exists
    let tariff = await Tariff.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: tariffId
      }
    });
    
    const isNew = !tariff;
    
    // Prepare tariff data
    const tariffPayload = {
      cpo_id: cpo.cpo_id,
      id: tariffId,
      country_code: countryCode.toUpperCase(),
      party_id: partyId,
      currency: tariffData.currency,
      type: tariffData.type || null,
      tariff_alt_text: tariffData.tariff_alt_text || null,
      tariff_alt_url: tariffData.tariff_alt_url || null,
      min_price: tariffData.min_price || null,
      max_price: tariffData.max_price || null,
      energy_mix: tariffData.energy_mix || null,
      last_updated: tariffData.last_updated ? new Date(tariffData.last_updated) : new Date()
    };
    
    if (isNew) {
      // Create new tariff
      tariff = await Tariff.create(tariffPayload);
    } else {
      // Update existing tariff
      await tariff.update(tariffPayload);
      
      // Delete old elements
      await TariffElement.destroy({
        where: { tariff_id: tariff.tariff_id }
      });
    }
    
    // Create tariff elements
    if (tariffData.elements && Array.isArray(tariffData.elements)) {
      const elements = tariffData.elements.map(elem => ({
        tariff_id: tariff.tariff_id,
        price_components: elem.price_components,
        restrictions: elem.restrictions || null
      }));
      
      await TariffElement.bulkCreate(elements);
    }
    
    // Reload tariff with elements
    await tariff.reload({
      include: [{
        model: TariffElement,
        as: 'elements'
      }]
    });
    
    return {
      tariff: this.formatTariffResponse(tariff),
      isNew
    };
  }
  
  /**
   * Partially update a tariff (PATCH)
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} tariffId - Tariff ID from URL
   * @param {Object} patchData - Partial tariff data
   * @returns {Object|null} Updated tariff or null if not found
   */
  static async patchTariff(cpo, countryCode, partyId, tariffId, patchData) {
    const tariff = await Tariff.findOne({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: tariffId
      }
    });
    
    if (!tariff) {
      return null;
    }
    
    // Allowed fields for PATCH
    const allowedFields = [
      'currency',
      'type',
      'tariff_alt_text',
      'tariff_alt_url',
      'min_price',
      'max_price',
      'energy_mix',
      'last_updated'
    ];
    
    const updateData = {};
    
    for (const field of allowedFields) {
      if (patchData.hasOwnProperty(field)) {
        if (field === 'last_updated') {
          updateData[field] = new Date(patchData[field]);
        } else {
          updateData[field] = patchData[field];
        }
      }
    }
    
    // Update last_updated if not explicitly provided
    if (!updateData.last_updated) {
      updateData.last_updated = new Date();
    }
    
    await tariff.update(updateData);
    
    // Handle elements if provided
    if (patchData.elements) {
      // Delete old elements
      await TariffElement.destroy({
        where: { tariff_id: tariff.tariff_id }
      });
      
      // Create new elements
      const elements = patchData.elements.map(elem => ({
        tariff_id: tariff.tariff_id,
        price_components: elem.price_components,
        restrictions: elem.restrictions || null
      }));
      
      await TariffElement.bulkCreate(elements);
    }
    
    // Reload with elements
    await tariff.reload({
      include: [{
        model: TariffElement,
        as: 'elements'
      }]
    });
    
    return this.formatTariffResponse(tariff);
  }
  
  /**
   * Delete a tariff
   * 
   * @param {Object} cpo - Authenticated CPO object
   * @param {string} countryCode - Country code from URL
   * @param {string} partyId - Party ID from URL
   * @param {string} tariffId - Tariff ID from URL
   * @returns {boolean} True if deleted, false if not found
   */
  static async deleteTariff(cpo, countryCode, partyId, tariffId) {
    const result = await Tariff.destroy({
      where: {
        cpo_id: cpo.cpo_id,
        country_code: countryCode.toUpperCase(),
        party_id: partyId,
        id: tariffId
      }
    });
    
    return result > 0;
  }
  
  /**
   * Format tariff for OCPI response
   * 
   * @param {Object} tariff - Sequelize Tariff instance
   * @returns {Object} OCPI-formatted tariff
   */
  static formatTariffResponse(tariff) {
    const data = tariff.toJSON ? tariff.toJSON() : tariff;
    
    // Format elements
    const elements = (data.elements || []).map(elem => ({
      price_components: elem.price_components,
      ...(elem.restrictions && { restrictions: elem.restrictions })
    }));
    
    return {
      country_code: data.country_code,
      party_id: data.party_id,
      id: data.id,
      currency: data.currency,
      ...(data.type && { type: data.type }),
      ...(data.tariff_alt_text && { tariff_alt_text: data.tariff_alt_text }),
      ...(data.tariff_alt_url && { tariff_alt_url: data.tariff_alt_url }),
      ...(data.min_price && { min_price: data.min_price }),
      ...(data.max_price && { max_price: data.max_price }),
      elements,
      ...(data.energy_mix && { energy_mix: data.energy_mix }),
      last_updated: data.last_updated.toISOString()
    };
  }
}

module.exports = TariffsService;
