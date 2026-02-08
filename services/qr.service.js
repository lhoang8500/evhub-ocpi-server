
const db = require('../models');
const { Location, EVSE, Connector, CPO } = db;

/**
 * QR Resolution Service
 * Parse QR code string to extract OCPI identifiers
 */
class QRService {
    /**
     * Resolve QR code to OCPI identifiers
     * @param {string} qrCode - QR code string to resolve
     * @returns {Promise<Object>} - OCPI identifiers (country_code, party_id, location_id, evse_uid, connector_id)
     */
    async resolveQR(qrCode) {
        console.log(`[QR   ] 🔍 Resolving QR code: ${qrCode}`);
        
        // Try different parsing strategies
        let parsed = null;
        
        // Strategy 1: EVBox format (EVBOX-LOC123-EVSE456-CONN1)
        parsed = this._parseEVBoxFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as EVBox format`);
            return await this._validateAndEnrich(parsed);
        }
        
        // Strategy 2: ChargePoint format (CP:loc_001:evse_002:conn_1)
        parsed = this._parseChargePointFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as ChargePoint format`);
            return await this._validateAndEnrich(parsed);
        }
        
        // Strategy 3: ABB format (ABB_LOCATION01_EVSE001_CONNECTOR1)
        parsed = this._parseABBFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as ABB format`);
            return await this._validateAndEnrich(parsed);
        }
        
        // Strategy 4: URL format with query params
        parsed = this._parseURLFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as URL format`);
            return await this._validateAndEnrich(parsed);
        }
        
        // Strategy 5: JSON format
        parsed = this._parseJSONFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as JSON format`);
            return await this._validateAndEnrich(parsed);
        }
        
        // Strategy 6: Simple delimiter format (LOC123|EVSE456|CONN1)
        parsed = this._parseDelimiterFormat(qrCode);
        if (parsed) {
            console.log(`[QR   ] ✅ Parsed as delimiter format`);
            return await this._validateAndEnrich(parsed);
        }
        
        console.log(`[QR   ] ❌ Unable to parse QR code format`);
        throw new Error('QR_CODE_FORMAT_NOT_RECOGNIZED');
    }
    
    /**
     * Parse EVBox format: EVBOX-LOC123-EVSE456-CONN1
     */
    _parseEVBoxFormat(qrCode) {
        const match = qrCode.match(/^EVBOX-([^-]+)-([^-]+)-([^-]+)$/i);
        if (!match) return null;
        
        return {
            location_id: match[1],
            evse_uid: match[2],
            connector_id: match[3]
        };
    }
    
    /**
     * Parse ChargePoint format: CP:loc_001:evse_002:conn_1
     */
    _parseChargePointFormat(qrCode) {
        const match = qrCode.match(/^CP:([^:]+):([^:]+):([^:]+)$/i);
        if (!match) return null;
        
        return {
            location_id: match[1],
            evse_uid: match[2],
            connector_id: match[3]
        };
    }
    
    /**
     * Parse ABB format: ABB_LOCATION01_EVSE001_CONNECTOR1
     */
    _parseABBFormat(qrCode) {
        const match = qrCode.match(/^ABB_([^_]+)_([^_]+)_([^_]+)$/i);
        if (!match) return null;
        
        return {
            location_id: match[1],
            evse_uid: match[2],
            connector_id: match[3]
        };
    }
    
    /**
     * Parse URL format: https://example.com/charging?loc=L1&evse=E1&conn=C1
     */
    _parseURLFormat(qrCode) {
        try {
            const url = new URL(qrCode);
            const params = url.searchParams;
            
            const location_id = params.get('loc') || params.get('location') || params.get('location_id');
            const evse_uid = params.get('evse') || params.get('evse_uid');
            const connector_id = params.get('conn') || params.get('connector') || params.get('connector_id');
            
            if (!location_id) return null;
            
            return {
                location_id,
                evse_uid: evse_uid || null,
                connector_id: connector_id || null
            };
        } catch (e) {
            return null;
        }
    }
    
    /**
     * Parse JSON format: {"location_id":"LOC1","evse_uid":"EVSE1","connector_id":"CONN1"}
     */
    _parseJSONFormat(qrCode) {
        try {
            const parsed = JSON.parse(qrCode);
            
            if (!parsed.location_id) return null;
            
            return {
                location_id: parsed.location_id,
                evse_uid: parsed.evse_uid || null,
                connector_id: parsed.connector_id || null
            };
        } catch (e) {
            return null;
        }
    }
    
    /**
     * Parse delimiter format: LOC123|EVSE456|CONN1 or LOC123:EVSE456:CONN1
     */
    _parseDelimiterFormat(qrCode) {
        // Try pipe delimiter
        let parts = qrCode.split('|');
        if (parts.length < 2) {
            // Try colon delimiter
            parts = qrCode.split(':');
        }
        
        if (parts.length < 2) return null;
        
        return {
            location_id: parts[0] || null,
            evse_uid: parts[1] || null,
            connector_id: parts[2] || null
        };
    }
    
    /**
     * Validate parsed identifiers and enrich with country_code, party_id from database
     */
    async _validateAndEnrich(parsed) {
        const { location_id, evse_uid, connector_id } = parsed;
        
        if (!location_id) {
            throw new Error('LOCATION_ID_REQUIRED');
        }
        
        // Find location in database to get country_code, party_id
        const location = await Location.findOne({
            where: { location_id },
            include: [{
                model: CPO,
                as: 'cpo',
                attributes: ['cpo_id', 'country_code', 'party_id', 'business_name']
            }]
        });
        
        if (!location) {
            console.log(`[QR   ] ❌ Location not found: ${location_id}`);
            throw new Error('LOCATION_NOT_FOUND');
        }
        
        const result = {
            country_code: location.cpo.country_code,
            party_id: location.cpo.party_id,
            location_id: location.location_id,
            evse_uid: evse_uid || null,
            connector_id: connector_id || null,
            cpo_id: location.cpo.cpo_id,
            cpo_name: location.cpo.business_name,
            location_name: location.name,
            location_address: location.address
        };
        
        // If EVSE specified, validate it exists
        if (evse_uid) {
            const evse = await EVSE.findOne({
                where: {
                    location_id: location.id, // FK to location table
                    evse_uid: evse_uid
                }
            });
            
            if (!evse) {
                console.log(`[QR   ] ❌ EVSE not found: ${evse_uid} at location ${location_id}`);
                throw new Error('EVSE_NOT_FOUND');
            }
            
            result.evse_id = evse.evse_id;
            result.evse_status = evse.status;
            
            // If connector specified, validate it exists
            if (connector_id) {
                const connector = await Connector.findOne({
                    where: {
                        evse_id: evse.evse_id, // FK to evse table
                        connector_id: connector_id
                    }
                });
                
                if (!connector) {
                    console.log(`[QR   ] ❌ Connector not found: ${connector_id} at EVSE ${evse_uid}`);
                    throw new Error('CONNECTOR_NOT_FOUND');
                }
                
                result.connector_pk = connector.id;
                result.connector_standard = connector.standard;
                result.connector_format = connector.format;
                result.connector_power_type = connector.power_type;
                result.max_voltage = connector.max_voltage;
                result.max_amperage = connector.max_amperage;
                result.max_electric_power = connector.max_electric_power;
            }
        }
        
        console.log(`[QR   ] ✅ QR resolved successfully:`, {
            country_code: result.country_code,
            party_id: result.party_id,
            location_id: result.location_id,
            evse_uid: result.evse_uid,
            connector_id: result.connector_id
        });
        
        return result;
    }
}

module.exports = new QRService();
