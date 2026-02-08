
const db = require('../models');
const { User, CPO } = db;
const crypto = require('crypto');

/**
 * Authentication Service
 * Handles user authentication and token management
 */
class AuthService {
    /**
     * Authenticate user and generate token
     * @param {string} email - User email
     * @param {string} password - User password
     * @returns {Promise<Object>} - User with token
     */
    async login(email, password) {
        console.log(`[AUTH ] 🔐 Login attempt: ${email}`);
        
        // Hash password
        const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
        
        // Find user
        const user = await User.findOne({
            where: {
                email: email,
                password: passwordHash,
                status: 'NORMAL'
            },
            include: [{
                model: CPO,
                as: 'cpo',
                required: false,
                attributes: ['cpo_id', 'party_id', 'country_code', 'business_name', 'status']
            }],
            attributes: {
                exclude: ['password', 'forgotToken']
            }
        });
        
        if (!user) {
            console.log(`[AUTH ] ❌ Login failed: Invalid credentials`);
            throw new Error('INVALID_CREDENTIALS');
        }
        
        // Check if CPO user's CPO is active
        if (user.role !== 'HUB_ADMIN' && user.cpo_id) {
            if (!user.cpo || user.cpo.status !== 'ACTIVE') {
                console.log(`[AUTH ] ❌ Login failed: CPO not active`);
                throw new Error('CPO_NOT_ACTIVE');
            }
        }
        
        // Generate or refresh token
        const token = this._generateToken();
        const expirationDate = new Date();
        expirationDate.setTime(expirationDate.getTime() + 30 * 24 * 3600 * 1000); // 30 days
        
        await user.update({
            token: token,
            expirationDate: expirationDate,
            lastActive: new Date()
        });
        
        console.log(`[AUTH ] ✅ Login successful: ${email} (${user.role})`);
        
        return {
            userId: user.userId,
            fullname: user.fullname,
            email: user.email,
            phone: user.phone,
            role: user.role,
            cpo_id: user.cpo_id,
            cpo: user.cpo ? {
                cpo_id: user.cpo.cpo_id,
                party_id: user.cpo.party_id,
                country_code: user.cpo.country_code,
                business_name: user.cpo.business_name
            } : null,
            avatar: user.avatar,
            token: token,
            expirationDate: expirationDate
        };
    }
    
    /**
     * Verify user token
     * @param {string} token - Authentication token
     * @returns {Promise<Object>} - User data
     */
    async verifyToken(token) {
        const user = await User.findOne({
            where: {
                token: token,
                status: 'NORMAL'
            },
            include: [{
                model: CPO,
                as: 'cpo',
                required: false,
                attributes: ['cpo_id', 'party_id', 'country_code', 'business_name', 'status']
            }],
            attributes: {
                exclude: ['password', 'forgotToken']
            }
        });
        
        if (!user) {
            throw new Error('INVALID_TOKEN');
        }
        
        // Check token expiration
        if (user.expirationDate && new Date(user.expirationDate) < new Date()) {
            throw new Error('TOKEN_EXPIRED');
        }
        
        // Update last active
        await user.update({ lastActive: new Date() });
        
        return {
            userId: user.userId,
            fullname: user.fullname,
            email: user.email,
            phone: user.phone,
            role: user.role,
            cpo_id: user.cpo_id,
            cpo: user.cpo
        };
    }
    
    /**
     * Logout user (invalidate token)
     * @param {number} userId - User ID
     */
    async logout(userId) {
        console.log(`[AUTH ] 👋 Logout user: ${userId}`);
        
        await User.update(
            { token: null, expirationDate: null },
            { where: { userId } }
        );
        
        console.log(`[AUTH ] ✅ Logout successful`);
    }
    
    /**
     * Generate random token
     * @private
     */
    _generateToken() {
        return crypto.randomBytes(32).toString('hex');
    }
    
    /**
     * Hash password
     * @param {string} password - Plain password
     * @returns {string} - Hashed password
     */
    hashPassword(password) {
        return crypto.createHash('sha256').update(password).digest('hex');
    }
}

module.exports = new AuthService();
