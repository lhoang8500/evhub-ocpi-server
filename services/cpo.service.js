
const db = require('../models');
const { CPO, Location, EVSE, Session, CDR } = db;
const crypto = require('crypto');
const { Op } = require('sequelize');

/**
 * CPO Management Service
 * Handles CPO registration, CRUD operations, status management, and statistics
 */
class CPOService {
    /**
     * Register new CPO in the system
     * @param {Object} cpoData - CPO registration data
     * @returns {Promise<Object>} - Created CPO with tokens
     */
    async registerCPO(cpoData) {
        console.log(`[CPO  ] 📝 Registering new CPO: ${cpoData.business_name}`);
        
        const { party_id, country_code, business_name, website, base_url, created_by } = cpoData;
        
        // Check if CPO already exists
        const existing = await CPO.findOne({
            where: {
                party_id: party_id.toUpperCase(),
                country_code: country_code.toUpperCase()
            }
        });
        
        if (existing) {
            console.log(`[CPO  ] ❌ CPO already exists: ${party_id}/${country_code}`);
            throw new Error('CPO_ALREADY_EXISTS');
        }
        
        // Generate TOKEN_A (for initial registration)
        const tokenA = this._generateToken('A');
        
        // Create CPO
        const cpo = await CPO.create({
            party_id: party_id.toUpperCase(),
            country_code: country_code.toUpperCase(),
            business_name,
            website,
            base_url,
            token_a: tokenA,
            status: 'PENDING',
            connection_status: 'DISCONNECTED',
            created_by
        });
        
        console.log(`[CPO  ] ✅ CPO registered successfully: ${cpo.cpo_id} (${party_id}/${country_code})`);
        
        return {
            cpo_id: cpo.cpo_id,
            party_id: cpo.party_id,
            country_code: cpo.country_code,
            business_name: cpo.business_name,
            website: cpo.website,
            base_url: cpo.base_url,
            status: cpo.status,
            connection_status: cpo.connection_status,
            token_a: tokenA, // Return plain TOKEN_A for CPO to use in registration
            registration_url: `${process.env.HUB_BASE_URL}/ocpi/2.2.1/credentials`,
            created_at: cpo.created_at
        };
    }
    
    /**
     * List all CPOs with optional filters
     * @param {Object} filters - Filter criteria (status, search)
     * @param {Object} pagination - Pagination params (limit, offset)
     * @param {Object} user - Current user (for CPO_ADMIN filtering)
     * @returns {Promise<Object>} - List of CPOs with total count
     */
    async listCPOs(filters = {}, pagination = {}, user = null) {
        console.log(`[CPO  ] 📋 Listing CPOs with filters:`, filters);
        
        const { status, search } = filters;
        const { limit = 20, offset = 0 } = pagination;
        
        const whereClause = {};
        
        // CPO_ADMIN can only see their own CPO
        if (user && user.role === 'CPO_ADMIN' && user.cpo_id) {
            whereClause.cpo_id = user.cpo_id;
        }
        
        // Filter by status
        if (status) {
            whereClause.status = status;
        }
        
        // Search by business_name, party_id, or country_code
        if (search) {
            whereClause[Op.or] = [
                { business_name: { [Op.iLike]: `%${search}%` } },
                { party_id: { [Op.iLike]: `%${search}%` } },
                { country_code: { [Op.iLike]: `%${search}%` } }
            ];
        }
        
        const { count, rows } = await CPO.findAndCountAll({
            where: whereClause,
            attributes: [
                'cpo_id', 'party_id', 'country_code', 'business_name',
                'website', 'logo_url', 'base_url', 'status', 
                'connection_status', 'last_heartbeat', 'created_at', 'updated_at'
            ],
            limit,
            offset,
            order: [['created_at', 'DESC']]
        });
        
        console.log(`[CPO  ] ✅ Found ${count} CPOs (showing ${rows.length})`);
        
        return {
            total: count,
            limit,
            offset,
            data: rows
        };
    }
    
    /**
     * Get CPO details by ID
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - CPO details
     */
    async getCPOById(cpoId) {
        console.log(`[CPO  ] 🔍 Getting CPO details: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId, {
            attributes: [
                'cpo_id', 'party_id', 'country_code', 'business_name',
                'website', 'logo_url', 'logo_thumbnail', 'base_url',
                'status', 'connection_status', 'last_heartbeat',
                'credentials_version', 'credentials_last_updated',
                'created_at', 'updated_at', 'created_by'
            ]
        });
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        console.log(`[CPO  ] ✅ CPO found: ${cpo.party_id}/${cpo.country_code}`);
        
        return cpo;
    }
    
    /**
     * Update CPO information
     * @param {number} cpoId - CPO ID
     * @param {Object} updateData - Data to update
     * @returns {Promise<Object>} - Updated CPO
     */
    async updateCPO(cpoId, updateData) {
        console.log(`[CPO  ] 📝 Updating CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        // Only allow updating certain fields
        const allowedFields = [
            'business_name', 'website', 'logo_url', 'logo_thumbnail', 'base_url'
        ];
        
        const updates = {};
        allowedFields.forEach(field => {
            if (updateData[field] !== undefined) {
                updates[field] = updateData[field];
            }
        });
        
        await cpo.update(updates);
        
        console.log(`[CPO  ] ✅ CPO updated: ${cpo.party_id}/${cpo.country_code}`);
        
        return this.getCPOById(cpoId);
    }
    
    /**
     * Delete/Disable CPO
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - Result message
     */
    async deleteCPO(cpoId) {
        console.log(`[CPO  ] 🗑️ Deleting CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        // Soft delete - just change status to DISABLED
        await cpo.update({
            status: 'DISABLED',
            connection_status: 'DISCONNECTED'
        });
        
        console.log(`[CPO  ] ✅ CPO disabled: ${cpo.party_id}/${cpo.country_code}`);
        
        return {
            message: 'CPO disabled successfully',
            cpo_id: cpoId
        };
    }
    
    /**
     * Activate CPO
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - Updated CPO
     */
    async activateCPO(cpoId) {
        console.log(`[CPO  ] ✅ Activating CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        // Check if CPO has completed credentials exchange
        if (!cpo.token_c) {
            console.log(`[CPO  ] ❌ Cannot activate: TOKEN_C not set (credentials not exchanged)`);
            throw new Error('CREDENTIALS_NOT_EXCHANGED');
        }
        
        await cpo.update({
            status: 'ACTIVE'
        });
        
        console.log(`[CPO  ] ✅ CPO activated: ${cpo.party_id}/${cpo.country_code}`);
        
        return this.getCPOById(cpoId);
    }
    
    /**
     * Suspend CPO
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - Updated CPO
     */
    async suspendCPO(cpoId) {
        console.log(`[CPO  ] ⏸️ Suspending CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        await cpo.update({
            status: 'SUSPENDED',
            connection_status: 'DISCONNECTED'
        });
        
        console.log(`[CPO  ] ✅ CPO suspended: ${cpo.party_id}/${cpo.country_code}`);
        
        return this.getCPOById(cpoId);
    }
    
    /**
     * Get CPO statistics
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - Statistics
     */
    async getCPOStats(cpoId) {
        console.log(`[CPO  ] 📊 Getting stats for CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        // Count locations
        const locationCount = await Location.count({
            where: { cpo_id: cpoId }
        });
        
        // Count EVSEs
        const evseCount = await EVSE.count({
            include: [{
                model: Location,
                as: 'location',
                where: { cpo_id: cpoId },
                attributes: []
            }]
        });
        
        // Count sessions (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const sessionStats = await Session.findAll({
            where: { cpo_id: cpoId },
            attributes: [
                [db.sequelize.fn('COUNT', db.sequelize.col('session_id')), 'total_sessions'],
                [db.sequelize.fn('COUNT', db.sequelize.literal("CASE WHEN status = 'ACTIVE' THEN 1 END")), 'active_sessions'],
                [db.sequelize.fn('COUNT', db.sequelize.literal("CASE WHEN status = 'COMPLETED' THEN 1 END")), 'completed_sessions'],
                [db.sequelize.fn('SUM', db.sequelize.col('kwh')), 'total_energy_kwh'],
                [db.sequelize.fn('COUNT', db.sequelize.literal(`CASE WHEN start_date_time >= '${thirtyDaysAgo.toISOString()}' THEN 1 END`)), 'sessions_last_30_days']
            ],
            raw: true
        });
        
        // Count CDRs (revenue)
        const cdrStats = await CDR.findAll({
            where: { cpo_id: cpoId },
            attributes: [
                [db.sequelize.fn('COUNT', db.sequelize.col('cdr_id')), 'total_cdrs'],
                [db.sequelize.fn('SUM', db.sequelize.col('total_cost')), 'total_revenue']
            ],
            raw: true
        });
        
        const stats = {
            cpo_info: {
                cpo_id: cpo.cpo_id,
                party_id: cpo.party_id,
                country_code: cpo.country_code,
                business_name: cpo.business_name,
                status: cpo.status,
                connection_status: cpo.connection_status,
                last_heartbeat: cpo.last_heartbeat
            },
            infrastructure: {
                locations: locationCount,
                evses: evseCount,
                avg_evses_per_location: locationCount > 0 ? (evseCount / locationCount).toFixed(2) : 0
            },
            sessions: {
                total_all_time: parseInt(sessionStats[0]?.total_sessions) || 0,
                active: parseInt(sessionStats[0]?.active_sessions) || 0,
                completed: parseInt(sessionStats[0]?.completed_sessions) || 0,
                last_30_days: parseInt(sessionStats[0]?.sessions_last_30_days) || 0,
                total_energy_kwh: parseFloat(sessionStats[0]?.total_energy_kwh) || 0
            },
            revenue: {
                total_cdrs: parseInt(cdrStats[0]?.total_cdrs) || 0,
                total_revenue: parseFloat(cdrStats[0]?.total_revenue) || 0,
                currency: 'VND' // TODO: Get from CPO settings
            }
        };
        
        console.log(`[CPO  ] ✅ Stats retrieved for CPO ${cpoId}:`, {
            locations: stats.infrastructure.locations,
            evses: stats.infrastructure.evses,
            sessions: stats.sessions.total_all_time
        });
        
        return stats;
    }
    
    /**
     * Regenerate TOKEN_C for CPO
     * @param {number} cpoId - CPO ID
     * @returns {Promise<Object>} - New token
     */
    async regenerateToken(cpoId) {
        console.log(`[CPO  ] 🔄 Regenerating TOKEN_C for CPO: ${cpoId}`);
        
        const cpo = await CPO.findByPk(cpoId);
        
        if (!cpo) {
            console.log(`[CPO  ] ❌ CPO not found: ${cpoId}`);
            throw new Error('CPO_NOT_FOUND');
        }
        
        // Generate new TOKEN_C
        const newTokenC = this._generateToken('C');
        
        await cpo.update({
            token_c: newTokenC,
            credentials_last_updated: new Date()
        });
        
        console.log(`[CPO  ] ✅ TOKEN_C regenerated for CPO: ${cpo.party_id}/${cpo.country_code}`);
        
        return {
            message: 'TOKEN_C regenerated successfully',
            cpo_id: cpoId,
            party_id: cpo.party_id,
            country_code: cpo.country_code,
            token_c: newTokenC,
            note: 'CPO must update their configuration with the new token'
        };
    }
    
    /**
     * Generate secure token
     * @param {string} type - Token type (A or C)
     * @returns {string} - Generated token
     * @private
     */
    _generateToken(type) {
        const randomBytes = crypto.randomBytes(32);
        const token = randomBytes.toString('base64');
        return `${type}_${token}`;
    }
}

module.exports = new CPOService();
