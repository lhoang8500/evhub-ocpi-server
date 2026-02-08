
/**
 * Request Validation Middleware
 * Uses Joi schemas to validate request body, query params, and URL params
 */

/**
 * Create validation middleware for a given Joi schema
 * @param {Object} schema - Joi validation schema
 * @param {string} source - Where to validate: 'body', 'query', or 'params'
 * @returns {Function} Express middleware function
 */
function validate(schema, source = 'body') {
    return (req, res, next) => {
        const data = req[source];
        
        const { error, value } = schema.validate(data, {
            abortEarly: false, // Return all errors, not just the first one
            stripUnknown: true // Remove unknown keys
        });
        
        if (error) {
            const errors = error.details.map(detail => ({
                field: detail.path.join('.'),
                message: detail.message
            }));
            
            console.log(`[VALID] ❌ Validation failed for ${source}:`, errors);
            
            return res.status(400).json({
                status_code: 2001,
                status_message: 'Validation error',
                errors: errors,
                timestamp: new Date().toISOString()
            });
        }
        
        // Replace request data with validated & sanitized value
        req[source] = value;
        next();
    };
}

/**
 * Convenience functions for common validation scenarios
 */
const validateBody = (schema) => validate(schema, 'body');
const validateQuery = (schema) => validate(schema, 'query');
const validateParams = (schema) => validate(schema, 'params');

module.exports = {
    validate,
    validateBody,
    validateQuery,
    validateParams
};
