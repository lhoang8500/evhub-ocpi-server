
/**
 * OCPI Version Details and Endpoints Configuration
 */

const getBaseUrl = () => {
    return process.env.HUB_BASE_URL || 'http://localhost:8080';
};

module.exports.getBaseUrl = getBaseUrl;

/**
 * Get OCPI version endpoints configuration
 * @param {string} version - OCPI version (e.g., '2.2.1')
 * @returns {object} Endpoint configuration
 */
module.exports.getVersionEndpoints = (version = '2.2.1') => {
    const baseUrl = getBaseUrl();
    
    if (version === '2.2.1') {
        return {
            version: '2.2.1',
            endpoints: [
                // Credentials (bidirectional)
                {
                    identifier: 'credentials',
                    role: 'SENDER',
                    url: `${baseUrl}/ocpi/2.2.1/credentials`
                },
                {
                    identifier: 'credentials',
                    role: 'RECEIVER',
                    url: `${baseUrl}/ocpi/2.2.1/credentials`
                },
                
                // Sender Interfaces (CPO → Hub)
                {
                    identifier: 'locations',
                    role: 'RECEIVER',
                    url: `${baseUrl}/ocpi/sender/2.2.1/locations`
                },
                {
                    identifier: 'tariffs',
                    role: 'RECEIVER',
                    url: `${baseUrl}/ocpi/sender/2.2.1/tariffs`
                },
                {
                    identifier: 'sessions',
                    role: 'RECEIVER',
                    url: `${baseUrl}/ocpi/sender/2.2.1/sessions`
                },
                {
                    identifier: 'cdrs',
                    role: 'RECEIVER',
                    url: `${baseUrl}/ocpi/sender/2.2.1/cdrs`
                },
                
                // Receiver Interfaces (Hub → CPO)
                {
                    identifier: 'commands',
                    role: 'SENDER',
                    url: `${baseUrl}/ocpi/receiver/2.2.1/commands`
                },
                {
                    identifier: 'tokens',
                    role: 'SENDER',
                    url: `${baseUrl}/ocpi/receiver/2.2.1/tokens`
                }
            ]
        };
    }
    
    return null;
};

/**
 * Get supported OCPI versions
 * @returns {array} List of supported versions
 */
module.exports.getSupportedVersions = () => {
    const baseUrl = getBaseUrl();
    
    return [
        {
            version: '2.2.1',
            url: `${baseUrl}/ocpi/2.2.1`
        }
    ];
};
