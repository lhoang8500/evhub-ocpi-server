/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const versionsController = require('../../controllers/ocpi/version.controller.js');

module.exports = app => {
    const router = require("express").Router();
    
    // GET /ocpi/version - List all supported versions
    router.get("/versions", versionsController.getVersions);
    
    // GET /ocpi/:version - Get version details and endpoints
    router.get("/:version", versionsController.getVersionDetails);
    
    app.use('/ocpi', router);
};
