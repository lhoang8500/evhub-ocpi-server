/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const credentialsController = require('../../controllers/ocpi/credential.controller');
const { verifyOCPIToken, verifyRegistrationToken } = require('../../middlewares/ocpi/ocpi.auth');
const rateLimiter = require('../../middlewares/ocpi/rate.limiter');

module.exports = app => {
    const router = require("express").Router();
    
    /**
     * POST /ocpi/2.2.1/credentials
     * Register new CPO (initial credentials exchange)
     * Uses TOKEN_A from CPO registration
     */
    router.post("/", rateLimiter, verifyRegistrationToken, credentialsController.registerCredential);
    
    /**
     * GET /ocpi/2.2.1/credentials
     * Get Hub credentials for authenticated CPO
     * Requires active TOKEN_B
     */
    router.get("/", rateLimiter, verifyOCPIToken, credentialsController.getCredential);
    
    /**
     * PUT /ocpi/2.2.1/credentials
     * Update credentials (token rotation, URL change, etc.)
     * Requires active TOKEN_B
     */
    router.put("/", rateLimiter, verifyOCPIToken, credentialsController.updateCredential);
    
    /**
     * DELETE /ocpi/2.2.1/credentials
     * Unregister CPO from Hub
     * Requires active TOKEN_B
     */
    router.delete("/", rateLimiter, verifyOCPIToken, credentialsController.deleteCredentials);
    
    app.use('/ocpi/2.2.1/credentials', router);
};

