/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const db = require('../../models');
const tokenGenerator = require('../../utils/token.generator');
const ocpiUtils = require('../../utils/ocpi.utils');
const OCPI_CONSTANTS = require('../../config/ocpi.constants');
const axios = require('axios');

const { CPO, Credential } = db;

/**
 * OCPI Credentials Service
 * Handles credentials exchange, token management, and CPO registration
 * 
 * OCPI 2.2.1 Credentials Module
 */
class CredentialService {
    /**
     * Register new CPO (POST /credentials)
     * Handles initial TOKEN_A → TOKEN_C exchange
     * 
     * Flow:
     * 1. CPO calls Hub with TOKEN_A (token_a from offline registration)
     * 2. CPO sends their CPO_TOKEN in request body
     * 3. Hub generates TOKEN_C (operational token)
     * 4. Hub responds with credentials containing TOKEN_C
     * 5. CPO stores TOKEN_C for future calls
     * 6. TOKEN_A is invalidated after use
     * 
     * @param {object} cpoData - CPO credentials data {url, token (CPO_TOKEN), roles}
     * @param {object} authenticatedCPO - CPO from TOKEN_A authentication
     * @returns {object} Hub credentials with TOKEN_C
     */
    static async registerCredential(cpoData, authenticatedCPO) {
        const { url, token: cpoTokenRaw, roles } = cpoData;
        
        console.log('\n[CREDENTIALS] ========================================');
        console.log('[CREDENTIALS] POST /credentials - Registration Request');
        console.log('[CREDENTIALS] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
        console.log('[CREDENTIALS] CPO URL:', url);
        console.log('[CREDENTIALS] Roles:', roles.map(r => r.role).join(', '));
        
        // Validate required fields
        if (!url || !cpoTokenRaw || !roles || !Array.isArray(roles)) {
            console.log('[CREDENTIALS] ❌ Validation failed: Missing required fields');
            throw new Error('Invalid credentials data: url, token, and roles are required');
        }
        
        // Validate URL
        if (!ocpiUtils.isValidUrl(url)) {
            throw new Error('Invalid URL format');
        }
        
        // Validate roles
        const validRoles = ['CPO', 'EMSP', 'HUB', 'NAP', 'NSP', 'OTHER', 'SCSP'];
        for (const roleObj of roles) {
            if (!roleObj.role || !validRoles.includes(roleObj.role)) {
                throw new Error(`Invalid role: ${roleObj.role}`);
            }
            if (!roleObj.country_code || !roleObj.party_id) {
                throw new Error('Role must include country_code and party_id');
            }
        }
        
        // Extract primary role (first CPO role)
        const cpoRole = roles.find(r => r.role === 'CPO');
        if (!cpoRole) {
            throw new Error('At least one CPO role is required');
        }
        
        // Verify role matches authenticated CPO
        if (!ocpiUtils.compareCiString(cpoRole.country_code, authenticatedCPO.country_code) ||
            !ocpiUtils.compareCiString(cpoRole.party_id, authenticatedCPO.party_id)) {
            throw new Error('Role credentials do not match authenticated CPO identity');
        }
        
        // Generate TOKEN_C (operational token for CPO to use)
        const tokenC = tokenGenerator.generateToken();
        
        // Store tokens directly (no encryption for debugging)
        // const encryptionKey = this.getEncryptionKey();
        // const encryptedCpoToken = tokenGenerator.encryptToken(cpoTokenRaw, encryptionKey);
        // const encryptedTokenC = tokenGenerator.encryptToken(tokenC, encryptionKey);
        
        // Update CPO with new credentials
        await authenticatedCPO.update({
            base_url: url,
            cpo_token: cpoTokenRaw,    // CPO's token for Hub→CPO calls (plain text)
            token_c: tokenC,         // Hub's token for CPO→Hub calls (plain text)
            token_a: null,                    // Invalidate TOKEN_A after use
            status: 'ACTIVE',
            credentials_version: '2.2.1',
            credentials_last_updated: new Date(),
            business_name: cpoRole.business_details?.name || authenticatedCPO.business_name
        });
        
        // Get Hub credential for response
        const hubCredential = this.getHubCredential(tokenC);
        
        // Save credential history (both CPO and Hub credentials)
        await Credential.create({
            cpo_id: authenticatedCPO.cpo_id,
            cpo_url: url,
            cpo_token: cpoTokenRaw,
            cpo_roles: roles,
            hub_url: hubCredential.url,
            hub_token: tokenC,
            hub_roles: hubCredential.roles,
            version: '2.2.1',
            action: 'REGISTER',
            is_active: true
        });
        
        // Verify CPO endpoint is accessible
        try {
            await this.verifyCPOEndpoint(url, cpoTokenRaw);
            console.log('[CREDENTIALS] ✅ CPO endpoint verified successfully');
        } catch (error) {
            console.error('[CREDENTIALS] ⚠️  Warning: Could not verify CPO endpoint:', error.message);
            // Don't fail registration, just log warning
        }
        
        console.log('[CREDENTIALS] ✅ Registration completed successfully');
        console.log('[CREDENTIALS] TOKEN_C generated for CPO:', tokenC.substring(0, 20) + '...');
        console.log('[CREDENTIALS] ========================================\n');
        
        // Return Hub credential (TOKEN_C for CPO to use)
        return hubCredential;
    }
    
    /**
     * Get current credentials (GET /credentials)
     * Returns Hub's credentials for the authenticated CPO
     * 
     * @param {object} authenticatedCPO - Authenticated CPO
     * @returns {object} Hub credentials
     */
    static async getCredential(authenticatedCPO) {
        console.log('\n[CREDENTIALS] GET /credentials');
        console.log('[CREDENTIALS] CPO:', authenticatedCPO.party_id, `(${authenticatedCPO.country_code})`);
        
        // Return token_c directly (no decryption needed)
        // const encryptionKey = this.getEncryptionKey();
        // const decryptedTokenC = tokenGenerator.decryptToken(authenticatedCPO.token_c, encryptionKey);
        
        const credential = this.getHubCredential(authenticatedCPO.token_c);
        console.log('[CREDENTIALS] ✅ Credentials returned');
        
        return credential;
    }
    
    /**
     * Update credentials (PUT /credentials)
     * Updates existing CPO credentials and rotates TOKEN_C
     * 
     * @param {object} cpoData - Updated credentials
     * @param {object} authenticatedCPO - Authenticated CPO
     * @returns {object} Updated Hub credentials with new TOKEN_C
     */
    static async updateCredential(cpoData, authenticatedCPO) {
        const { url, token: cpoTokenRaw, roles } = cpoData;
        
        // Validate required fields
        if (!url || !cpoTokenRaw || !roles) {
            throw new Error('Invalid credentials data: url, token, and roles are required');
        }
        
        // Validate roles
        const cpoRole = roles.find(r => r.role === 'CPO');
        if (!cpoRole) {
            throw new Error('At least one CPO role is required');
        }
        
        // Verify role matches authenticated CPO
        if (!ocpiUtils.compareCiString(cpoRole.country_code, authenticatedCPO.country_code) ||
            !ocpiUtils.compareCiString(cpoRole.party_id, authenticatedCPO.party_id)) {
            throw new Error('Role credentials do not match authenticated CPO identity');
        }
        
        // Generate new TOKEN_C (rotate operational token)
        const newTokenC = tokenGenerator.generateToken();
        
        // Store tokens directly (no encryption for debugging)
        // const encryptionKey = this.getEncryptionKey();
        // const encryptedCpoToken = tokenGenerator.encryptToken(cpoTokenRaw, encryptionKey);
        // const encryptedTokenC = tokenGenerator.encryptToken(newTokenC, encryptionKey);
        
        // Deactivate old credentials
        await Credential.update(
            { is_active: false },
            { where: { cpo_id: authenticatedCPO.cpo_id, is_active: true } }
        );
        
        // Update CPO
        await authenticatedCPO.update({
            base_url: url,
            cpo_token: cpoTokenRaw,
            token_c: newTokenC,
            credentials_version: '2.2.1',
            credentials_last_updated: new Date(),
            business_name: cpoRole.business_details?.name || authenticatedCPO.business_name
        });
        
        // Get Hub credentials for response
        const hubCredential = this.getHubCredential(newTokenC);
        
        // Save new credentials history
        await Credential.create({
            cpo_id: authenticatedCPO.cpo_id,
            cpo_url: url,
            cpo_token: cpoTokenRaw,
            cpo_roles: roles,
            hub_url: hubCredential.url,
            hub_token: newTokenC,
            hub_roles: hubCredential.roles,
            version: '2.2.1',
            action: 'UPDATE',
            is_active: true
        });
        
        // Return new Hub credential with rotated TOKEN_C
        return hubCredential;
    }
    
    /**
     * Delete credentials (DELETE /credentials)
     * Removes CPO from Hub, invalidates all tokens
     * 
     * @param {object} authenticatedCPO - Authenticated CPO
     */
    static async deleteCredential(authenticatedCPO) {
        // Deactivate all credentials
        await Credential.update(
            { is_active: false },
            { where: { cpo_id: authenticatedCPO.cpo_id } }
        );
        
        // Update CPO status to DISABLED and clear tokens
        await authenticatedCPO.update({
            status: 'DISABLED',
            connection_status: 'DISCONNECTED',
            token_a: null,
            token_c: null,
            cpo_token: null
        });
    }
    
    /**
     * Get encryption key from environment (ensure 32 bytes)
     * @returns {string} 32-byte encryption key
     */
    static getEncryptionKey() {
        const key = process.env.ENCRYPTION_KEY || '';
        // Pad or truncate to 32 bytes
        return Buffer.from(key).toString('utf8').padEnd(32, '0').slice(0, 32);
    }
    
    /**
     * Verify CPO endpoint is accessible
     * @param {string} url - CPO endpoint URL (which has the following format https://<cpo_base_url>/ocpi/versions)
     * @param {string} token - Token to use for authentication
     */
    static async verifyCPOEndpoint(url, token) {
        
        const encodedToken = tokenGenerator.encodeToken(token);
        
        const response = await axios.get(url, {
            headers: {
                'Authorization': `Token ${encodedToken}`
            },
            timeout: 5000
        });
        
        if (response.data.status_code !== OCPI_CONSTANTS.STATUS_CODE.SUCCESS) {
            throw new Error('CPO endpoint returned non-success status');
        }
        
        return true;
    }
    
    /**
     * Build Hub credentials response
     * @param {string} token - Unencrypted token to return
     * @returns {object} Hub credential
     */
    static getHubCredential(token) {
        const hubUrl = process.env.HUB_BASE_URL || 'http://localhost:3000';
        const hubCountryCode = OCPI_CONSTANTS.HUB.COUNTRY_CODE;
        const hubPartyId = OCPI_CONSTANTS.HUB.PARTY_ID;
        const hubBusinessName = OCPI_CONSTANTS.HUB.BUSINESS_NAME;
        
        return {
            url: `${hubUrl}/ocpi/2.2.1`,
            token: token,
            roles: [
                {
                    role: 'HUB',
                    business_details: {
                        name: hubBusinessName
                    },
                    party_id: hubPartyId,
                    country_code: hubCountryCode
                }
            ]
        };
    }
}

module.exports = CredentialService;
