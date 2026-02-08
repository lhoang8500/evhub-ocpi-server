
const authService = require('../services/auth.service');

/**
 * Authentication Middleware
 * Verifies user token from request headers
 */
async function authenticate(req, res, next) {
    try {
        // Get token from Authorization header or query param
        let token = req.headers.authorization;
        
        if (!token) {
            token = req.query.token;
        }
        
        if (!token) {
            console.log(`[AUTH ] ❌ No token provided`);
            return res.status(401).json({
                status_code: 4001,
                status_message: 'Authentication required',
                timestamp: new Date().toISOString()
            });
        }
        
        // Remove "Bearer " prefix if present
        if (token.startsWith('Bearer ')) {
            token = token.substring(7);
        }
        
        // Verify token
        const user = await authService.verifyToken(token);
        
        // Attach user to request
        req.user = user;
        
        next();
        
    } catch (error) {
        console.error(`[AUTH ] ❌ Authentication failed:`, error.message);
        
        const errorMap = {
            'INVALID_TOKEN': {
                status: 401,
                code: 4002,
                message: 'Invalid authentication token'
            },
            'TOKEN_EXPIRED': {
                status: 401,
                code: 4003,
                message: 'Authentication token expired'
            }
        };
        
        const errorInfo = errorMap[error.message] || {
            status: 401,
            code: 4000,
            message: 'Authentication failed'
        };
        
        return res.status(errorInfo.status).json({
            status_code: errorInfo.code,
            status_message: errorInfo.message,
            timestamp: new Date().toISOString()
        });
    }
}

/**
 * Authorization Middleware
 * Checks if user has required role
 * @param {string[]} allowedRoles - Array of allowed roles
 */
function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            console.log(`[AUTH ] ❌ Authorization failed: No user in request`);
            return res.status(401).json({
                status_code: 4001,
                status_message: 'Authentication required',
                timestamp: new Date().toISOString()
            });
        }
        
        if (!allowedRoles.includes(req.user.role)) {
            console.log(`[AUTH ] ❌ Authorization failed: User role ${req.user.role} not in ${allowedRoles}`);
            return res.status(403).json({
                status_code: 4030,
                status_message: 'Insufficient permissions',
                timestamp: new Date().toISOString()
            });
        }
        
        next();
    };
}

/**
 * CPO Access Control Middleware
 * Ensures CPO users can only access their own CPO data
 * @param {string} paramName - Name of CPO ID parameter in request (default: 'cpo_id')
 */
function checkCPOAccess(paramName = 'cpo_id') {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                status_code: 4001,
                status_message: 'Authentication required',
                timestamp: new Date().toISOString()
            });
        }
        
        // HUB_ADMIN can access all CPOs
        if (req.user.role === 'HUB_ADMIN') {
            return next();
        }
        
        // CPO users can only access their own CPO
        const requestedCpoId = parseInt(req.params[paramName] || req.body[paramName] || req.query[paramName]);
        
        if (req.user.cpo_id !== requestedCpoId) {
            console.log(`[AUTH ] ❌ CPO access denied: User CPO ${req.user.cpo_id} trying to access CPO ${requestedCpoId}`);
            return res.status(403).json({
                status_code: 4031,
                status_message: 'Access denied: You can only access your own CPO data',
                timestamp: new Date().toISOString()
            });
        }
        
        next();
    };
}

/**
 * Optional authentication
 * Attaches user if token is valid, but doesn't reject if no token
 */
async function optionalAuth(req, res, next) {
    try {
        let token = req.headers.authorization || req.query.token;
        
        if (!token) {
            return next();
        }
        
        if (token.startsWith('Bearer ')) {
            token = token.substring(7);
        }
        
        const user = await authService.verifyToken(token);
        req.user = user;
        
        next();
        
    } catch (error) {
        // Silently fail for optional auth
        next();
    }
}

module.exports = {
    authenticate,
    authorize,
    checkCPOAccess,
    optionalAuth
};
