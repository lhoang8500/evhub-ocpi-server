const axios = require('axios');
const { CPO } = require('../../models');

/**
 * CPO HTTP Client
 * 
 * Handles HTTP requests to CPO endpoints with:
 * - Authentication (CREDENTIALS_TOKEN_A)
 * - Retry logic
 * - Timeout handling
 * - Error handling
 */
class CPOClient {
  
  /**
   * Get CPO by ID and ensure it's active
   * 
   * @param {number} cpoId - CPO ID
   * @returns {Object} CPO object
   * @throws {Error} If CPO not found or inactive
   */
  static async getCPO(cpoId) {
    const cpo = await CPO.findByPk(cpoId);
    
    if (!cpo) {
      throw new Error(`CPO not found: ${cpoId}`);
    }
    
    if (cpo.status !== 'ACTIVE') {
      throw new Error(`CPO is not active: ${cpo.party_id} (status: ${cpo.status})`);
    }
    
    if (!cpo.cpo_token) {
      throw new Error(`CPO ${cpo.party_id} has no CREDENTIALS_CPO_TOKEN`);
    }
    
    if (!cpo.base_url) {
      throw new Error(`CPO ${cpo.party_id} has no base_url`);
    }
    
    return cpo;
  }
  
  /**
   * Make HTTP request to CPO endpoint
   * 
   * @param {Object} cpo - CPO object
   * @param {string} method - HTTP method (GET, POST, PUT, PATCH, DELETE)
   * @param {string} path - Endpoint path (e.g., '/commands/START_SESSION/cmd-123')
   * @param {Object} data - Request body (optional)
   * @param {Object} options - Additional options
   * @returns {Object} Response data
   * @throws {Error} If request fails
   */
  static async request(cpo, method, path, data = null, options = {}) {
    const {
      timeout = 30000,        // 30 seconds default timeout
      retries = 0,            // No retries by default (use RetryService instead)
      headers = {}
    } = options;
    
    // Build full URL
    const baseUrl = cpo.base_url.replace(/\/$/, ''); // Remove trailing slash
    const url = `${baseUrl}${path}`;
    
    // Prepare headers, cần base64 encode cpo_token
    const requestHeaders = {
      'Authorization': `Token ${Buffer.from(cpo.cpo_token).toString('base64')}`,
      'Content-Type': 'application/json',
      'X-Request-ID': `hub-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      'X-Correlation-ID': options.correlationId || `corr-${Date.now()}`,
      ...headers
    };
    
    // Axios config
    const config = {
      method: method.toLowerCase(),
      url,
      headers: requestHeaders,
      timeout,
      validateStatus: (status) => status >= 200 && status < 600 // Don't throw on any status
    };
    
    if (data && ['post', 'put', 'patch'].includes(method.toLowerCase())) {
      config.data = data;
    }
    
    // Log request
    console.log(`[CPOClient] ${method} ${url}`);
    if (data) {
      console.log(`[CPOClient] Request body:`, JSON.stringify(data, null, 2));
    }
    
    try {
      const response = await axios(config);
      
      // Log response
      console.log(`[CPOClient] Response status: ${response.status}`);
      console.log(`[CPOClient] Response body:`, JSON.stringify(response.data, null, 2));
      
      // Check OCPI status
      if (response.data && response.data.status_code) {
        const statusCode = response.data.status_code;
        
        // OCPI success codes: 1000
        if (statusCode === 1000) {
          return {
            success: true,
            status: response.status,
            ocpiStatus: statusCode,
            data: response.data.data || response.data,
            message: response.data.status_message || 'Success'
          };
        }
        
        // OCPI error codes: 2xxx, 3xxx, 4xxx, 5xxx
        return {
          success: false,
          status: response.status,
          ocpiStatus: statusCode,
          data: response.data.data,
          message: response.data.status_message || 'CPO returned error',
          error: response.data
        };
      }
      
      // No OCPI format - treat as success if HTTP 2xx
      if (response.status >= 200 && response.status < 300) {
        return {
          success: true,
          status: response.status,
          data: response.data,
          message: 'Success'
        };
      }
      
      // HTTP error
      return {
        success: false,
        status: response.status,
        data: response.data,
        message: `HTTP ${response.status}: ${response.statusText}`,
        error: response.data
      };
      
    } catch (error) {
      // Network error, timeout, etc.
      console.error(`[CPOClient] Request failed:`, error.message);
      
      if (error.code === 'ECONNABORTED') {
        throw new Error(`Request to CPO timed out after ${timeout}ms`);
      }
      
      if (error.code === 'ECONNREFUSED') {
        throw new Error(`Connection refused by CPO: ${url}`);
      }
      
      if (error.code === 'ENOTFOUND') {
        throw new Error(`CPO host not found: ${url}`);
      }
      
      throw new Error(`Request to CPO failed: ${error.message}`);
    }
  }
  
  /**
   * Send START_SESSION command to CPO
   * 
   * @param {Object} cpo - CPO object
   * @param {string} commandId - Unique command ID
   * @param {Object} requestData - Command request data
   * @returns {Object} Response
   */
  static async sendStartSession(cpo, commandId, requestData) {
    return this.request(
      cpo,
      'POST',
      `/commands/START_SESSION`, // Start session has no command ID in path, but in response_url of body
      requestData,
      {
        timeout: 60000, // 60 seconds for START_SESSION
        correlationId: `start-session-${commandId}`
      }
    );
  }
  
  /**
   * Send STOP_SESSION command to CPO
   * 
   * @param {Object} cpo - CPO object
   * @param {string} commandId - Unique command ID
   * @param {Object} requestData - Command request data (session_id)
   * @returns {Object} Response
   */
  static async sendStopSession(cpo, commandId, requestData) {
    return this.request(
      cpo,
      'POST',
      `/commands/STOP_SESSION`, // Stop session has no command ID in path, but in body
      requestData,
      {
        timeout: 60000, // 60 seconds for STOP_SESSION
        correlationId: `stop-session-${commandId}`
      }
    );
  }
  
  /**
   * Send RESERVE_NOW command to CPO
   * 
   * @param {Object} cpo - CPO object
   * @param {string} commandId - Unique command ID
   * @param {Object} requestData - Reservation data
   * @returns {Object} Response
   */
  static async sendReserveNow(cpo, commandId, requestData) {
    return this.request(
      cpo,
      'POST',
      `/commands/RESERVE_NOW`, // Reserve now has no command ID in path, but in body
      requestData,
      {
        timeout: 30000,
        correlationId: `reserve-now-${commandId}`
      }
    );
  }
  
  /**
   * Send UNLOCK_CONNECTOR command to CPO
   * 
   * @param {Object} cpo - CPO object
   * @param {string} commandId - Unique command ID
   * @param {Object} requestData - Unlock data
   * @returns {Object} Response
   */
  static async sendUnlockConnector(cpo, commandId, requestData) {
    return this.request(
      cpo,
      'POST',
      `/commands/UNLOCK_CONNECTOR`, // Unlock connector has no command ID in path, but in body
      requestData,
      {
        timeout: 30000,
        correlationId: `unlock-connector-${commandId}`
      }
    );
  }
  
  /**
   * Send CANCEL_RESERVATION command to CPO
   * 
   * @param {Object} cpo - CPO object
   * @param {string} commandId - Unique command ID
   * @param {Object} requestData - Cancellation data
   * @returns {Object} Response
   */
  static async sendCancelReservation(cpo, commandId, requestData) {
    return this.request(
      cpo,
      'POST',
      `/commands/CANCEL_RESERVATION`, // Cancel reservation has no command ID in path, but in body
      requestData,
      {
        timeout: 30000,
        correlationId: `cancel-reservation-${commandId}`
      }
    );
  }
}

module.exports = CPOClient;
