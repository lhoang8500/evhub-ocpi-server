const cpoService = require('../services/cpo.service');

/**
 * CPO Management Controller
 * Handles admin operations for CPO management
 */
class CPOController {
    /**
     * Register new CPO
     * POST /api/v1/cpo/register
     */
    async registerCPO(req, res) {
        try {
            console.log(`[CPO  ] 📥 Register CPO request:`, {
                party_id: req.body.party_id,
                country_code: req.body.country_code,
                business_name: req.body.business_name
            });
            
            const cpoData = {
                ...req.body,
                created_by: req.user?.user_id || null // Assume auth middleware sets req.user
            };
            
            const result = await cpoService.registerCPO(cpoData);
            
            return res.status(201).json({
                status_code: 1000,
                status_message: 'CPO registered successfully',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Register CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * List all CPOs
     * GET /api/v1/cpo/list
     */
    async listCPOs(req, res) {
        try {
            const { status, search, limit, offset } = req.query;
            
            console.log(`[CPO  ] 📥 List CPOs request:`, { status, search, limit, offset });
            
            const filters = { status, search };
            const pagination = { 
                limit: parseInt(limit) || 20, 
                offset: parseInt(offset) || 0 
            };
            
            const result = await cpoService.listCPOs(filters, pagination, req.user);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: result.data,
                pagination: {
                    total: result.total,
                    limit: result.limit,
                    offset: result.offset,
                    has_more: (result.offset + result.limit) < result.total
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ List CPOs failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Get CPO details
     * GET /api/v1/cpo/:cpo_id
     */
    async getCPO(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Get CPO request: ${cpoId}`);
            
            const result = await cpoService.getCPOById(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Get CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Update CPO
     * PUT /api/v1/cpo/:cpo_id
     */
    async updateCPO(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Update CPO request: ${cpoId}`, req.body);
            
            const result = await cpoService.updateCPO(cpoId, req.body);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'CPO updated successfully',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Update CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Delete/Disable CPO
     * DELETE /api/v1/cpo/:cpo_id
     */
    async deleteCPO(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Delete CPO request: ${cpoId}`);
            
            const result = await cpoService.deleteCPO(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: result.message,
                data: { cpo_id: result.cpo_id },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Delete CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Activate CPO
     * POST /api/v1/cpo/:cpo_id/activate
     */
    async activateCPO(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Activate CPO request: ${cpoId}`);
            
            const result = await cpoService.activateCPO(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'CPO activated successfully',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Activate CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Suspend CPO
     * POST /api/v1/cpo/:cpo_id/suspend
     */
    async suspendCPO(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Suspend CPO request: ${cpoId}`);
            
            const result = await cpoService.suspendCPO(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'CPO suspended successfully',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Suspend CPO failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Get CPO statistics
     * GET /api/v1/cpo/:cpo_id/stats
     */
    async getCPOStats(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Get CPO stats request: ${cpoId}`);
            
            const result = await cpoService.getCPOStats(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Get CPO stats failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Regenerate TOKEN_C
     * POST /api/v1/cpo/:cpo_id/regenerate-token
     */
    async regenerateToken(req, res) {
        try {
            const cpoId = parseInt(req.params.cpo_id);
            
            console.log(`[CPO  ] 📥 Regenerate token request: ${cpoId}`);
            
            const result = await cpoService.regenerateToken(cpoId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: result.message,
                data: {
                    cpo_id: result.cpo_id,
                    party_id: result.party_id,
                    country_code: result.country_code,
                    token_c: result.token_c,
                    note: result.note
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[CPO  ] ❌ Regenerate token failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Handle errors and return appropriate HTTP response
     * @private
     */
    _handleError(res, error) {
        const errorMap = {
            'CPO_ALREADY_EXISTS': {
                status: 409,
                code: 2001,
                message: 'CPO with this party_id and country_code already exists'
            },
            'CPO_NOT_FOUND': {
                status: 404,
                code: 2002,
                message: 'CPO not found'
            },
            'CREDENTIALS_NOT_EXCHANGED': {
                status: 400,
                code: 2003,
                message: 'Cannot activate CPO: credentials not exchanged yet'
            }
        };
        
        const errorInfo = errorMap[error.message] || {
            status: 500,
            code: 3000,
            message: 'Internal server error'
        };
        
        return res.status(errorInfo.status).json({
            status_code: errorInfo.code,
            status_message: errorInfo.message,
            timestamp: new Date().toISOString()
        });
    }
}

module.exports = new CPOController();
