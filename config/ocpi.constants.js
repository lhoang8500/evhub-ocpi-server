
/**
 * OCPI 2.2.1 Constants
 * Based on OCPI specification version 2.2.1
 */

module.exports = {
    // OCPI Version
    OCPI_VERSION: '2.2.1',
    
    // Hub Information
    HUB: {
        COUNTRY_CODE: process.env.OCPI_COUNTRY_CODE || 'VN',
        PARTY_ID: process.env.OCPI_PARTY_ID || 'EVHUB',
        ROLE: 'HUB'
    },

    // OCPI Status Codes
    STATUS_CODE: {
        SUCCESS: 1000,
        
        // Client errors (2xxx)
        INVALID_PARAMETERS: 2000,
        NOT_ENOUGH_INFORMATION: 2001,
        UNKNOWN_LOCATION: 2002,
        UNKNOWN_TOKEN: 2003,
        UNKNOWN_SESSION: 2004,
        CLIENT_INVALID_PARAMETERS: 2005,
        
        // Server errors (3xxx)
        GENERIC_SERVER_ERROR: 3000,
        UNABLE_TO_USE_CLIENT_API: 3001,
        UNSUPPORTED_VERSION: 3002,
        NO_MATCHING_ENDPOINTS: 3003
    },

    // OCPI Modules
    MODULE: {
        CREDENTIALS: 'credentials',
        LOCATIONS: 'locations',
        TARIFFS: 'tariffs',
        SESSIONS: 'sessions',
        CDRS: 'cdrs',
        COMMANDS: 'commands',
        TOKENS: 'tokens',
        CHARGING_PROFILES: 'chargingprofiles',
        HUB_CLIENT_INFO: 'hubclientinfo'
    },

    // Interface Roles
    INTERFACE_ROLE: {
        SENDER: 'SENDER',
        RECEIVER: 'RECEIVER'
    },

    // EVSE Status
    EVSE_STATUS: {
        AVAILABLE: 'AVAILABLE',
        BLOCKED: 'BLOCKED',
        CHARGING: 'CHARGING',
        INOPERATIVE: 'INOPERATIVE',
        OUTOFORDER: 'OUTOFORDER',
        PLANNED: 'PLANNED',
        REMOVED: 'REMOVED',
        RESERVED: 'RESERVED',
        UNKNOWN: 'UNKNOWN'
    },

    // Session Status
    SESSION_STATUS: {
        ACTIVE: 'ACTIVE',
        COMPLETED: 'COMPLETED',
        INVALID: 'INVALID',
        PENDING: 'PENDING'
    },

    // CDR Status
    CDR_STATUS: {
        PENDING: 'PENDING',
        SENT: 'SENT',
        ACKNOWLEDGED: 'ACKNOWLEDGED'
    },

    // Command Types
    COMMAND_TYPE: {
        CANCEL_RESERVATION: 'CANCEL_RESERVATION',
        RESERVE_NOW: 'RESERVE_NOW',
        START_SESSION: 'START_SESSION',
        STOP_SESSION: 'STOP_SESSION',
        UNLOCK_CONNECTOR: 'UNLOCK_CONNECTOR'
    },

    // Command Result Types
    COMMAND_RESULT: {
        ACCEPTED: 'ACCEPTED',
        CANCELED_RESERVATION: 'CANCELED_RESERVATION',
        EVSE_OCCUPIED: 'EVSE_OCCUPIED',
        EVSE_INOPERATIVE: 'EVSE_INOPERATIVE',
        FAILED: 'FAILED',
        NOT_SUPPORTED: 'NOT_SUPPORTED',
        REJECTED: 'REJECTED',
        TIMEOUT: 'TIMEOUT',
        UNKNOWN_RESERVATION: 'UNKNOWN_RESERVATION'
    },

    // Command Status
    COMMAND_STATUS: {
        PENDING: 'PENDING',
        ACCEPTED: 'ACCEPTED',
        REJECTED: 'REJECTED',
        TIMEOUT: 'TIMEOUT',
        COMPLETED: 'COMPLETED'
    },

    // Connector Standard
    CONNECTOR_STANDARD: {
        CHADEMO: 'CHADEMO',
        DOMESTIC_A: 'DOMESTIC_A',
        DOMESTIC_B: 'DOMESTIC_B',
        DOMESTIC_C: 'DOMESTIC_C',
        DOMESTIC_D: 'DOMESTIC_D',
        DOMESTIC_E: 'DOMESTIC_E',
        DOMESTIC_F: 'DOMESTIC_F',
        DOMESTIC_G: 'DOMESTIC_G',
        DOMESTIC_H: 'DOMESTIC_H',
        DOMESTIC_I: 'DOMESTIC_I',
        DOMESTIC_J: 'DOMESTIC_J',
        DOMESTIC_K: 'DOMESTIC_K',
        DOMESTIC_L: 'DOMESTIC_L',
        IEC_60309_2_single_16: 'IEC_60309_2_single_16',
        IEC_60309_2_three_16: 'IEC_60309_2_three_16',
        IEC_60309_2_three_32: 'IEC_60309_2_three_32',
        IEC_60309_2_three_64: 'IEC_60309_2_three_64',
        IEC_62196_T1: 'IEC_62196_T1',
        IEC_62196_T1_COMBO: 'IEC_62196_T1_COMBO',
        IEC_62196_T2: 'IEC_62196_T2',
        IEC_62196_T2_COMBO: 'IEC_62196_T2_COMBO',
        IEC_62196_T3A: 'IEC_62196_T3A',
        IEC_62196_T3C: 'IEC_62196_T3C',
        PANTOGRAPH_BOTTOM_UP: 'PANTOGRAPH_BOTTOM_UP',
        PANTOGRAPH_TOP_DOWN: 'PANTOGRAPH_TOP_DOWN',
        TESLA_R: 'TESLA_R',
        TESLA_S: 'TESLA_S',
        GBT_AC: 'GBT_AC',
        GBT_DC: 'GBT_DC'
    },

    // Connector Format
    CONNECTOR_FORMAT: {
        SOCKET: 'SOCKET',
        CABLE: 'CABLE'
    },

    // Power Type
    POWER_TYPE: {
        AC_1_PHASE: 'AC_1_PHASE',
        AC_3_PHASE: 'AC_3_PHASE',
        DC: 'DC'
    },

    // Token Type
    TOKEN_TYPE: {
        AD_HOC_USER: 'AD_HOC_USER',
        APP_USER: 'APP_USER',
        OTHER: 'OTHER',
        RFID: 'RFID'
    },

    // Whitelist Type
    WHITELIST: {
        ALWAYS: 'ALWAYS',
        ALLOWED: 'ALLOWED',
        ALLOWED_OFFLINE: 'ALLOWED_OFFLINE',
        NEVER: 'NEVER'
    },

    // Auth Method
    AUTH_METHOD: {
        AUTH_REQUEST: 'AUTH_REQUEST',
        COMMAND: 'COMMAND',
        WHITELIST: 'WHITELIST'
    },

    // Tariff Dimension Type
    TARIFF_DIMENSION: {
        ENERGY: 'ENERGY',
        FLAT: 'FLAT',
        PARKING_TIME: 'PARKING_TIME',
        TIME: 'TIME'
    },

    // CPO Status
    CPO_STATUS: {
        PENDING: 'PENDING',
        ACTIVE: 'ACTIVE',
        SUSPENDED: 'SUSPENDED',
        DISABLED: 'DISABLED'
    },

    // CPO Connection Status
    CPO_CONNECTION_STATUS: {
        CONNECTED: 'CONNECTED',
        DISCONNECTED: 'DISCONNECTED',
        ERROR: 'ERROR'
    },

    // Role
    ROLE: {
        CPO: 'CPO',
        EMSP: 'EMSP',
        HUB: 'HUB',
        NAP: 'NAP',
        NSP: 'NSP',
        OTHER: 'OTHER'
    },

    // HTTP Headers
    HEADERS: {
        AUTHORIZATION: 'authorization',
        CORRELATION_ID: 'x-correlation-id',
        
        // OCPI Routing Headers
        FROM_COUNTRY_CODE: 'ocpi-from-country-code',
        FROM_PARTY_ID: 'ocpi-from-party-id',
        TO_COUNTRY_CODE: 'ocpi-to-country-code',
        TO_PARTY_ID: 'ocpi-to-party-id'
    },

    // Timeouts
    TIMEOUT: {
        COMMAND_DEFAULT: 30, // seconds
        HTTP_REQUEST: 30000, // milliseconds
        RETRY_DELAY: 1000 // milliseconds
    },

    // Pagination
    PAGINATION: {
        DEFAULT_LIMIT: 25,
        MAX_LIMIT: 100
    },

    // Rate Limiting
    RATE_LIMIT: {
        WINDOW_MS: 60000, // 1 minute
        MAX_REQUESTS: 2000  // per window
    }
};
