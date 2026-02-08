/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const db = require('../../models');
const ocpiUtils = require('../../utils/ocpi.utils');
const { Op } = require('sequelize');

const { Location, EVSE, Connector, CPO } = db;

/**
 * OCPI Locations Service
 * Handles location, EVSE, and connector data management
 * 
 * OCPI 2.2.1 Locations Module (Sender Interface)
 */
class LocationsService {
    /**
     * Get all locations for authenticated CPO with pagination
     * @param {object} authenticatedCPO - Authenticated CPO
     * @param {object} options - {offset, limit, date_from, date_to}
     * @returns {object} {data: Location[], pagination}
     */
    static async getLocations(authenticatedCPO, options = {}) {
        const {
            offset = 0,
            limit = 100,
            date_from,
            date_to
        } = options;
        
        console.log('\n[LOCATIONS] ========================================');
        console.log('[LOCATIONS] GET /locations - List Request');
        console.log('[LOCATIONS] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
        console.log('[LOCATIONS] Pagination: offset=%d, limit=%d', offset, limit);
        if (date_from) console.log('[LOCATIONS] Filter: date_from=%s', date_from);
        if (date_to) console.log('[LOCATIONS] Filter: date_to=%s', date_to);
        
        const where = {
            cpo_id: authenticatedCPO.cpo_id
        };
        
        // Filter by last_updated
        if (date_from || date_to) {
            where.last_updated = {};
            if (date_from) {
                where.last_updated[Op.gte] = new Date(date_from);
            }
            if (date_to) {
                where.last_updated[Op.lte] = new Date(date_to);
            }
        }
        
        const { count, rows } = await Location.findAndCountAll({
            where,
            include: [
                {
                    model: EVSE,
                    as: 'evses',
                    include: [
                        {
                            model: Connector,
                            as: 'connectors'
                        }
                    ]
                }
            ],
            offset: parseInt(offset),
            limit: parseInt(limit),
            order: [['last_updated', 'DESC']],
            logging: false
        });
        
        console.log('[LOCATIONS] ✅ Found %d locations (total: %d)', rows.length, count);
        const totalEvses = rows.reduce((sum, loc) => sum + (loc.evses?.length || 0), 0);
        console.log('[LOCATIONS] Total EVSEs:', totalEvses);
        console.log('[LOCATIONS] ========================================\n');
        
        return {
            data: rows.map(loc => this.formatLocationResponse(loc)),
            pagination: {
                total: count,
                offset: parseInt(offset),
                limit: parseInt(limit)
            }
        };
    }
    
    /**
     * Get single location by ID
     * @param {object} authenticatedCPO
     * @param {string} locationId - OCPI location ID
     * @returns {object} Location with EVSEs and Connectors
     */
    static async getLocation(authenticatedCPO, locationId) {
        console.log('\n[LOCATIONS] GET /locations/%s', locationId);
        console.log('[LOCATIONS] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
        
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            },
            include: [
                {
                    model: EVSE,
                    as: 'evses',
                    include: [
                        {
                            model: Connector,
                            as: 'connectors'
                        }
                    ]
                }
            ],
            logging: false
        });
        
        if (!location) {
            console.log('[LOCATIONS] ❌ Location not found');
            throw new Error('Location not found');
        }
        
        console.log('[LOCATIONS] ✅ Location found - EVSEs:', location.evses?.length || 0);
        
        return this.formatLocationResponse(location);
    }
    
    /**
     * Create or update full location (PUT)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {object} locationData
     * @returns {object} Created/updated location
     */
    static async putLocation(authenticatedCPO, locationId, locationData) {
        // Validate required fields
        this.validateLocationData(locationData);
        
        // Find or create location
        let location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        const locationPayload = {
            cpo_id: authenticatedCPO.cpo_id,
            country_code: authenticatedCPO.country_code,
            party_id: authenticatedCPO.party_id,
            id: locationId,
            publish: locationData.publish !== undefined ? locationData.publish : true,
            name: locationData.name,
            address: locationData.address,
            city: locationData.city,
            postal_code: locationData.postal_code,
            state: locationData.state,
            country: locationData.country,
            coordinates: locationData.coordinates,
            related_locations: locationData.related_locations,
            parking_type: locationData.parking_type,
            operator: locationData.operator,
            suboperator: locationData.suboperator,
            owner: locationData.owner,
            facilities: locationData.facilities,
            time_zone: locationData.time_zone,
            opening_times: locationData.opening_times,
            charging_when_closed: locationData.charging_when_closed,
            images: locationData.images,
            energy_mix: locationData.energy_mix,
            directions: locationData.directions,
            last_updated: locationData.last_updated || new Date()
        };
        
        if (location) {
            // Update existing
            await location.update(locationPayload);
        } else {
            // Create new
            location = await Location.create(locationPayload);
        }
        
        // Handle EVSEs
        if (locationData.evses && Array.isArray(locationData.evses)) {
            await this.syncEVSEs(location, locationData.evses, authenticatedCPO);
        }
        
        // Reload with associations
        await location.reload({
            include: [
                {
                    model: EVSE,
                    as: 'evses',
                    include: [
                        {
                            model: Connector,
                            as: 'connectors'
                        }
                    ]
                }
            ]
        });
        
        return this.formatLocationResponse(location);
    }
    
    /**
     * Partially update location (PATCH)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {object} patchData
     * @returns {object} Updated location
     */
    static async patchLocation(authenticatedCPO, locationId, patchData) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        // Update only provided fields
        const updateData = {};
        const allowedFields = [
            'publish', 'name', 'address', 'city', 'postal_code', 'state', 'country',
            'coordinates', 'related_locations', 'parking_type', 'operator', 'suboperator',
            'owner', 'facilities', 'time_zone', 'opening_times', 'charging_when_closed',
            'images', 'energy_mix', 'directions'
        ];
        
        allowedFields.forEach(field => {
            if (patchData[field] !== undefined) {
                updateData[field] = patchData[field];
            }
        });
        
        updateData.last_updated = new Date();
        
        await location.update(updateData);
        
        // Reload with associations
        await location.reload({
            include: [
                {
                    model: EVSE,
                    as: 'evses',
                    include: [
                        {
                            model: Connector,
                            as: 'connectors'
                        }
                    ]
                }
            ]
        });
        
        return this.formatLocationResponse(location);
    }
    
    /**
     * Get single EVSE
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @returns {object} EVSE with connectors
     */
    static async getEVSE(authenticatedCPO, locationId, evseUid) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        const evse = await EVSE.findOne({
            where: {
                location_id: location.location_id,
                uid: evseUid
            },
            include: [
                {
                    model: Connector,
                    as: 'connectors'
                }
            ]
        });
        
        if (!evse) {
            throw new Error('EVSE not found');
        }
        
        return this.formatEVSEResponse(evse);
    }
    
    /**
     * Create or update EVSE (PUT)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @param {object} evseData
     * @returns {object} EVSE
     */
    static async putEVSE(authenticatedCPO, locationId, evseUid, evseData) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        // Check if EVSE with this UID already exists in this CPO
        let evse = await EVSE.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                uid: evseUid
            }
        });
        
        // If EVSE exists but belongs to a different location, reject
        if (evse && evse.location_id !== location.location_id) {
            throw new Error(
                `EVSE UID '${evseUid}' already exists in another location. ` +
                `EVSE UID must be unique across all locations within CPO ${authenticatedCPO.country_code}/${authenticatedCPO.party_id}. ` +
                `To move an EVSE, first DELETE it from the old location, then PUT to the new location.`
            );
        }
        
        const evsePayload = {
            location_id: location.location_id,
            cpo_id: authenticatedCPO.cpo_id,
            uid: evseUid,
            evse_id_cpo: evseData.evse_id,
            status: evseData.status || 'UNKNOWN',
            status_schedule: evseData.status_schedule,
            capabilities: evseData.capabilities,
            physical_reference: evseData.physical_reference,
            floor_level: evseData.floor_level,
            coordinates: evseData.coordinates,
            directions: evseData.directions,
            parking_restrictions: evseData.parking_restrictions,
            images: evseData.images,
            last_updated: evseData.last_updated || new Date()
        };
        
        if (evse) {
            // Update existing EVSE
            await evse.update(evsePayload);
        } else {
            // Create new EVSE
            evse = await EVSE.create(evsePayload);
        }
        
        // Handle connectors
        if (evseData.connectors && Array.isArray(evseData.connectors)) {
            await this.syncConnectors(evse, location, evseData.connectors, authenticatedCPO);
        }
        
        // Reload with connectors
        await evse.reload({
            include: [
                {
                    model: Connector,
                    as: 'connectors'
                }
            ]
        });
        
        return this.formatEVSEResponse(evse);
    }
    
    /**
     * Partially update EVSE (PATCH)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @param {object} patchData
     * @returns {object} Updated EVSE
     */
    static async patchEVSE(authenticatedCPO, locationId, evseUid, patchData) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        const evse = await EVSE.findOne({
            where: {
                location_id: location.location_id,
                uid: evseUid
            },
            include: [
                {
                    model: Connector,
                    as: 'connectors'
                }
            ]
        });
        
        if (!evse) {
            throw new Error('EVSE not found');
        }
        
        // Handle REMOVED status: Delete EVSE and all its connectors
        if (patchData.status === 'REMOVED') {
            console.log('[LOCATIONS] EVSE status REMOVED - Deleting EVSE and connectors...');
            console.log('[LOCATIONS] EVSE UID:', evseUid, 'Location:', locationId);
            console.log('[LOCATIONS] Connectors to delete:', evse.connectors?.length || 0);
            
            // Delete all connectors first (due to foreign key constraint)
            if (evse.connectors && evse.connectors.length > 0) {
                await Connector.destroy({
                    where: {
                        evse_id: evse.evse_id
                    }
                });
                console.log('[LOCATIONS] ✅ Deleted', evse.connectors.length, 'connectors');
            }
            
            // Then delete the EVSE
            await evse.destroy();
            console.log('[LOCATIONS] ✅ EVSE deleted from database');
            
            return null; // Return null to indicate deletion
        }
        
        // Normal PATCH update
        const updateData = {};
        const allowedFields = [
            'evse_id_cpo', 'status', 'status_schedule', 'capabilities',
            'physical_reference', 'floor_level', 'coordinates', 'directions',
            'parking_restrictions', 'images'
        ];
        
        allowedFields.forEach(field => {
            const dataField = field === 'evse_id_cpo' ? 'evse_id' : field;
            if (patchData[dataField] !== undefined) {
                updateData[field] = patchData[dataField];
            }
        });
        
        updateData.last_updated = new Date();
        
        await evse.update(updateData);
        
        await evse.reload({
            include: [
                {
                    model: Connector,
                    as: 'connectors'
                }
            ]
        });
        
        console.log('[LOCATIONS] ✅ EVSE updated - Status:', evse.status);
        
        return this.formatEVSEResponse(evse);
    }
    
    /**
     * Get single connector
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @param {string} connectorId
     * @returns {object} Connector
     */
    static async getConnector(authenticatedCPO, locationId, evseUid, connectorId) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        const evse = await EVSE.findOne({
            where: {
                location_id: location.location_id,
                uid: evseUid
            }
        });
        
        if (!evse) {
            throw new Error('EVSE not found');
        }
        
        const connector = await Connector.findOne({
            where: {
                evse_id: evse.evse_id,
                id: connectorId
            }
        });
        
        if (!connector) {
            throw new Error('Connector not found');
        }
        
        return this.formatConnectorResponse(connector);
    }
    
    /**
     * Create or update connector (PUT)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @param {string} connectorId
     * @param {object} connectorData
     * @returns {object} Connector
     */
    static async putConnector(authenticatedCPO, locationId, evseUid, connectorId, connectorData) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        const evse = await EVSE.findOne({
            where: {
                location_id: location.location_id,
                uid: evseUid
            }
        });
        
        if (!evse) {
            throw new Error('EVSE not found');
        }
        
        let connector = await Connector.findOne({
            where: {
                evse_id: evse.evse_id,
                id: connectorId
            }
        });
        
        const connectorPayload = {
            evse_id: evse.evse_id,
            location_id: location.location_id,
            cpo_id: authenticatedCPO.cpo_id,
            id: connectorId,
            standard: connectorData.standard,
            format: connectorData.format,
            power_type: connectorData.power_type,
            max_voltage: connectorData.max_voltage,
            max_amperage: connectorData.max_amperage,
            max_electric_power: connectorData.max_electric_power,
            tariff_ids: connectorData.tariff_ids,
            terms_and_conditions: connectorData.terms_and_conditions,
            last_updated: connectorData.last_updated || new Date()
        };
        
        if (connector) {
            await connector.update(connectorPayload);
        } else {
            connector = await Connector.create(connectorPayload);
        }
        
        return this.formatConnectorResponse(connector);
    }
    
    /**
     * Partially update connector (PATCH)
     * @param {object} authenticatedCPO
     * @param {string} locationId
     * @param {string} evseUid
     * @param {string} connectorId
     * @param {object} patchData
     * @returns {object} Updated connector
     */
    static async patchConnector(authenticatedCPO, locationId, evseUid, connectorId, patchData) {
        const location = await Location.findOne({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                country_code: authenticatedCPO.country_code,
                party_id: authenticatedCPO.party_id,
                id: locationId
            }
        });
        
        if (!location) {
            throw new Error('Location not found');
        }
        
        const evse = await EVSE.findOne({
            where: {
                location_id: location.location_id,
                uid: evseUid
            }
        });
        
        if (!evse) {
            throw new Error('EVSE not found');
        }
        
        const connector = await Connector.findOne({
            where: {
                evse_id: evse.evse_id,
                id: connectorId
            }
        });
        
        if (!connector) {
            throw new Error('Connector not found');
        }
        
        // Handle REMOVED status: Delete connector
        // Note: OCPI 2.2.1 doesn't define status field for Connector
        // But we handle it for consistency with EVSE behavior
        if (patchData.status === 'REMOVED') {
            console.log('[LOCATIONS] Connector status REMOVED - Deleting connector...');
            console.log('[LOCATIONS] Connector ID:', connectorId, 'EVSE:', evseUid, 'Location:', locationId);
            
            await connector.destroy();
            console.log('[LOCATIONS] ✅ Connector deleted from database');
            
            return null; // Return null to indicate deletion
        }
        
        // Normal PATCH update
        const updateData = {};
        const allowedFields = [
            'standard', 'format', 'power_type', 'max_voltage', 'max_amperage',
            'max_electric_power', 'tariff_ids', 'terms_and_conditions'
        ];
        
        allowedFields.forEach(field => {
            if (patchData[field] !== undefined) {
                updateData[field] = patchData[field];
            }
        });
        
        updateData.last_updated = new Date();
        
        await connector.update(updateData);
        
        console.log('[LOCATIONS] ✅ Connector updated - ID:', connectorId);
        
        return this.formatConnectorResponse(connector);
    }
    
    // Helper methods
    
    /**
     * Sync EVSEs for a location (replace all)
     * This method is called when PUT location includes nested evses array
     * @private
     */
    static async syncEVSEs(location, evsesData, authenticatedCPO) {
        const evseUids = evsesData.map(e => e.uid);
        
        // Validate: Check if any EVSE UID in the request already exists in OTHER locations
        const conflictingEvses = await EVSE.findAll({
            where: {
                cpo_id: authenticatedCPO.cpo_id,
                uid: {
                    [Op.in]: evseUids
                },
                location_id: {
                    [Op.ne]: location.location_id
                }
            }
        });
        
        if (conflictingEvses.length > 0) {
            const conflictUids = conflictingEvses.map(e => e.uid).join(', ');
            throw new Error(
                `EVSE UID conflict: The following EVSE UIDs already exist in other locations: ${conflictUids}. ` +
                `EVSE UIDs must be unique across all locations within CPO ${authenticatedCPO.country_code}/${authenticatedCPO.party_id}.`
            );
        }
        
        // Delete EVSEs belonging to THIS location that are not in the new list
        await EVSE.destroy({
            where: {
                location_id: location.location_id,
                uid: {
                    [Op.notIn]: evseUids
                }
            }
        });
        
        // Create or update each EVSE (putEVSE will handle individual validation)
        for (const evseData of evsesData) {
            await this.putEVSE(authenticatedCPO, location.id, evseData.uid, evseData);
        }
    }
    
    /**
     * Sync connectors for an EVSE (replace all)
     * @private
     */
    static async syncConnectors(evse, location, connectorsData, authenticatedCPO) {
        const connectorIds = connectorsData.map(c => c.id);
        
        // Delete connectors not in the list
        await Connector.destroy({
            where: {
                evse_id: evse.evse_id,
                id: {
                    [Op.notIn]: connectorIds
                }
            }
        });
        
        // Create or update each connector
        for (const connectorData of connectorsData) {
            let connector = await Connector.findOne({
                where: {
                    evse_id: evse.evse_id,
                    id: connectorData.id
                }
            });
            
            const connectorPayload = {
                evse_id: evse.evse_id,
                location_id: location.location_id,
                cpo_id: authenticatedCPO.cpo_id,
                id: connectorData.id,
                standard: connectorData.standard,
                format: connectorData.format,
                power_type: connectorData.power_type,
                max_voltage: connectorData.max_voltage,
                max_amperage: connectorData.max_amperage,
                max_electric_power: connectorData.max_electric_power,
                tariff_ids: connectorData.tariff_ids,
                terms_and_conditions: connectorData.terms_and_conditions,
                last_updated: connectorData.last_updated || new Date()
            };
            
            if (connector) {
                await connector.update(connectorPayload);
            } else {
                await Connector.create(connectorPayload);
            }
        }
    }
    
    /**
     * Validate location data
     * @private
     */
    static validateLocationData(data) {
        const required = ['address', 'city', 'country', 'coordinates'];
        for (const field of required) {
            if (!data[field]) {
                throw new Error(`Missing required field: ${field}`);
            }
        }
        
        // Validate coordinates
        if (!data.coordinates.latitude || !data.coordinates.longitude) {
            throw new Error('Coordinates must have latitude and longitude');
        }
    }
    
    /**
     * Format location for OCPI response
     * @private
     */
    static formatLocationResponse(location) {
        const data = location.toJSON();
        
        return {
            country_code: data.country_code,
            party_id: data.party_id,
            id: data.id,
            publish: data.publish,
            name: data.name,
            address: data.address,
            city: data.city,
            postal_code: data.postal_code,
            state: data.state,
            country: data.country,
            coordinates: data.coordinates,
            related_locations: data.related_locations,
            parking_type: data.parking_type,
            evses: data.evses ? data.evses.map(e => this.formatEVSEResponse(e)) : [],
            operator: data.operator,
            suboperator: data.suboperator,
            owner: data.owner,
            facilities: data.facilities,
            time_zone: data.time_zone,
            opening_times: data.opening_times,
            charging_when_closed: data.charging_when_closed,
            images: data.images,
            energy_mix: data.energy_mix,
            directions: data.directions,
            last_updated: data.last_updated
        };
    }
    
    /**
     * Format EVSE for OCPI response
     * @private
     */
    static formatEVSEResponse(evse) {
        const data = typeof evse.toJSON === 'function' ? evse.toJSON() : evse;
        
        return {
            uid: data.uid,
            // evse_id is optional in OCPI 2.2.1
            // Map from evse_id_cpo (CPO's evse_id) to OCPI response
            evse_id: data.evse_id_cpo || null,
            status: data.status,
            status_schedule: data.status_schedule,
            capabilities: data.capabilities,
            connectors: data.connectors ? data.connectors.map(c => this.formatConnectorResponse(c)) : [],
            physical_reference: data.physical_reference,
            floor_level: data.floor_level,
            coordinates: data.coordinates,
            directions: data.directions,
            parking_restrictions: data.parking_restrictions,
            images: data.images,
            last_updated: data.last_updated
        };
    }
    
    /**
     * Format connector for OCPI response
     * @private
     */
    static formatConnectorResponse(connector) {
        const data = typeof connector.toJSON === 'function' ? connector.toJSON() : connector;
        
        return {
            id: data.id,
            standard: data.standard,
            format: data.format,
            power_type: data.power_type,
            max_voltage: data.max_voltage,
            max_amperage: data.max_amperage,
            max_electric_power: data.max_electric_power,
            tariff_ids: data.tariff_ids,
            terms_and_conditions: data.terms_and_conditions,
            last_updated: data.last_updated
        };
    }
}

module.exports = LocationsService;
