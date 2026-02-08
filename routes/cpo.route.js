/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const express = require('express');
const router = express.Router();
const cpoController = require('../controllers/cpo.controller');
const { validateBody, validateQuery, validateParams } = require('../middlewares/validator');
const { authenticate, authorize, checkCPOAccess } = require('../middlewares/auth');
const cpoSchemas = require('../validators/cpo.schema');

/**
 * CPO Management Routes
 * Base path: /api/v1/cpo
 * 
 * These are internal admin endpoints for managing CPOs in the Hub
 * Authentication required for all routes
 */

/**
 * POST /api/v1/cpo/register
 * Register new CPO in the Hub system
 * 
 * Request body:
 * {
 *   "party_id": "ABC",
 *   "country_code": "VN",
 *   "business_name": "Example CPO Ltd",
 *   "website": "https://example.com",
 *   "base_url": "https://api.example.com/ocpi"
 * }
 * 
 * Response:
 * {
 *   "status_code": 1000,
 *   "data": {
 *     "cpo_id": 1,
 *     "party_id": "ABC",
 *     "country_code": "VN",
 *     "token_a": "A_xxxxx...",
 *     "registration_url": "https://hub.com/ocpi/2.2.1/credentials"
 *   }
 * }
 */
router.post('/register',
    authenticate,
    authorize('HUB_ADMIN'),
    validateBody(cpoSchemas.registerCPO),
    cpoController.registerCPO.bind(cpoController)
);

/**
 * GET /api/v1/cpo/list
 * List all CPOs with optional filters
 * 
 * Query params:
 * - status: PENDING | ACTIVE | SUSPENDED | DISABLED
 * - search: Search by business_name, party_id, country_code
 * - limit: Results per page (default: 20, max: 100)
 * - offset: Pagination offset (default: 0)
 * 
 * Response:
 * {
 *   "status_code": 1000,
 *   "data": [...],
 *   "pagination": {
 *     "total": 50,
 *     "limit": 20,
 *     "offset": 0,
 *     "has_more": true
 *   }
 * }
 */
router.get('/list',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    validateQuery(cpoSchemas.listCPOs),
    cpoController.listCPOs.bind(cpoController)
);

/**
 * GET /api/v1/cpo/:cpo_id
 * Get detailed information about a specific CPO
 * 
 * Response:
 * {
 *   "status_code": 1000,
 *   "data": {
 *     "cpo_id": 1,
 *     "party_id": "ABC",
 *     "country_code": "VN",
 *     "business_name": "Example CPO Ltd",
 *     "status": "ACTIVE",
 *     ...
 *   }
 * }
 */
router.get('/:cpo_id',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    checkCPOAccess(),
    cpoController.getCPO.bind(cpoController)
);

/**
 * PUT /api/v1/cpo/:cpo_id
 * Update CPO information
 * 
 * Request body (all fields optional):
 * {
 *   "business_name": "New Name",
 *   "website": "https://newsite.com",
 *   "logo_url": "https://example.com/logo.png",
 *   "base_url": "https://api.example.com/ocpi"
 * }
 */
router.put('/:cpo_id',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    checkCPOAccess(),
    validateBody(cpoSchemas.updateCPO),
    cpoController.updateCPO.bind(cpoController)
);

/**
 * DELETE /api/v1/cpo/:cpo_id
 * Disable CPO (soft delete)
 * 
 * This changes CPO status to DISABLED but doesn't remove data
 */
router.delete('/:cpo_id',
    authenticate,
    authorize('HUB_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    cpoController.deleteCPO.bind(cpoController)
);

/**
 * POST /api/v1/cpo/:cpo_id/activate
 * Activate a CPO (change status to ACTIVE)
 * 
 * Requirements:
 * - CPO must have completed credentials exchange (token_c must be set)
 */
router.post('/:cpo_id/activate',
    authenticate,
    authorize('HUB_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    cpoController.activateCPO.bind(cpoController)
);

/**
 * POST /api/v1/cpo/:cpo_id/suspend
 * Suspend a CPO (change status to SUSPENDED)
 * 
 * Suspended CPOs cannot use OCPI endpoints
 */
router.post('/:cpo_id/suspend',
    authenticate,
    authorize('HUB_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    cpoController.suspendCPO.bind(cpoController)
);

/**
 * GET /api/v1/cpo/:cpo_id/stats
 * Get statistics for a CPO
 * 
 * Response:
 * {
 *   "status_code": 1000,
 *   "data": {
 *     "cpo_info": {...},
 *     "infrastructure": {
 *       "locations": 10,
 *       "evses": 50,
 *       "avg_evses_per_location": 5
 *     },
 *     "sessions": {
 *       "total_all_time": 1000,
 *       "active": 5,
 *       "completed": 995,
 *       "last_30_days": 200,
 *       "total_energy_kwh": 5000
 *     },
 *     "revenue": {
 *       "total_cdrs": 995,
 *       "total_revenue": 50000000,
 *       "currency": "VND"
 *     }
 *   }
 * }
 */
router.get('/:cpo_id/stats',
    authenticate,
    authorize('HUB_ADMIN', 'CPO_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    checkCPOAccess(),
    cpoController.getCPOStats.bind(cpoController)
);

/**
 * POST /api/v1/cpo/:cpo_id/regenerate-token
 * Regenerate TOKEN_C for a CPO
 * 
 * Use case: Security incident, token compromise, or CPO request
 * 
 * Response:
 * {
 *   "status_code": 1000,
 *   "data": {
 *     "cpo_id": 1,
 *     "token_c": "C_new_token_here",
 *     "note": "CPO must update their configuration with the new token"
 *   }
 * }
 */
router.post('/:cpo_id/regenerate-token',
    authenticate,
    authorize('HUB_ADMIN'),
    validateParams(cpoSchemas.cpoIdParam),
    cpoController.regenerateToken.bind(cpoController)
);

module.exports = router;
