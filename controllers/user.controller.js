/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */


const db = require('../models');
const { User, CPO } = db;
const authService = require('../services/auth.service');
const { Op } = require('sequelize');

/**
 * User Controller
 * Handles user authentication and management
 */
class UserController {
    /**
     * Login
     * POST /api/v1/user/login
     */
    async login(req, res) {
        try {
            const { email, password } = req.body;
            
            if (!email || !password) {
                return res.status(400).json({
                    status_code: 2001,
                    status_message: 'Email and password are required',
                    timestamp: new Date().toISOString()
                });
            }
            
            console.log(`[USER ] 📥 Login request: ${email}`);
            
            const result = await authService.login(email, password);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Login successful',
                data: result,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Login failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Logout
     * POST /api/v1/user/logout
     */
    async logout(req, res) {
        try {
            console.log(`[USER ] 📥 Logout request: ${req.user.userId}`);
            
            await authService.logout(req.user.userId);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Logout successful',
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Logout failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Get current user profile
     * GET /api/v1/user/profile
     */
    async getProfile(req, res) {
        try {
            console.log(`[USER ] 📥 Get profile: ${req.user.userId}`);
            
            const user = await User.findByPk(req.user.userId, {
                include: [{
                    model: CPO,
                    as: 'cpo',
                    required: false,
                    attributes: ['cpo_id', 'party_id', 'country_code', 'business_name', 'status']
                }],
                attributes: {
                    exclude: ['password', 'token', 'forgotToken']
                }
            });
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: user,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Get profile failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Update current user profile
     * PUT /api/v1/user/profile
     */
    async updateProfile(req, res) {
        try {
            console.log(`[USER ] 📥 Update profile: ${req.user.userId}`);
            
            const { fullname, phone, avatar } = req.body;
            
            const user = await User.findByPk(req.user.userId);
            
            if (!user) {
                throw new Error('USER_NOT_FOUND');
            }
            
            const updates = {};
            if (fullname !== undefined) updates.fullname = fullname;
            if (phone !== undefined) updates.phone = phone;
            if (avatar !== undefined) updates.avatar = avatar;
            
            await user.update(updates);
            
            console.log(`[USER ] ✅ Profile updated: ${req.user.userId}`);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Profile updated successfully',
                data: {
                    userId: user.userId,
                    fullname: user.fullname,
                    email: user.email,
                    phone: user.phone,
                    avatar: user.avatar
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Update profile failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Change password
     * POST /api/v1/user/change-password
     */
    async changePassword(req, res) {
        try {
            const { current_password, new_password } = req.body;
            
            if (!current_password || !new_password) {
                return res.status(400).json({
                    status_code: 2001,
                    status_message: 'Current password and new password are required',
                    timestamp: new Date().toISOString()
                });
            }
            
            console.log(`[USER ] 📥 Change password: ${req.user.userId}`);
            
            const user = await User.findByPk(req.user.userId);
            
            // Verify current password
            const currentPasswordHash = authService.hashPassword(current_password);
            if (user.password !== currentPasswordHash) {
                return res.status(400).json({
                    status_code: 2002,
                    status_message: 'Current password is incorrect',
                    timestamp: new Date().toISOString()
                });
            }
            
            // Update password
            const newPasswordHash = authService.hashPassword(new_password);
            await user.update({
                password: newPasswordHash,
                token: null, // Invalidate current token
                expirationDate: null
            });
            
            console.log(`[USER ] ✅ Password changed: ${req.user.userId}`);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Password changed successfully. Please login again.',
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Change password failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * List users (Admin only)
     * GET /api/v1/user/list
     */
    async listUsers(req, res) {
        try {
            const { role, cpo_id, search, limit = 20, offset = 0 } = req.query;
            
            console.log(`[USER ] 📥 List users request by ${req.user.role}`);
            
            const whereClause = {};
            
            // HUB_ADMIN can see all users
            // CPO_ADMIN can only see users in their CPO
            if (req.user.role === 'CPO_ADMIN') {
                whereClause.cpo_id = req.user.cpo_id;
            }
            
            // Filter by role
            if (role) {
                whereClause.role = role;
            }
            
            // Filter by CPO (only for HUB_ADMIN)
            if (cpo_id && req.user.role === 'HUB_ADMIN') {
                whereClause.cpo_id = parseInt(cpo_id);
            }
            
            // Search
            if (search) {
                whereClause[Op.or] = [
                    { fullname: { [Op.iLike]: `%${search}%` } },
                    { email: { [Op.iLike]: `%${search}%` } },
                    { phone: { [Op.iLike]: `%${search}%` } }
                ];
            }
            
            const { count, rows } = await User.findAndCountAll({
                where: whereClause,
                include: [{
                    model: CPO,
                    as: 'cpo',
                    required: false,
                    attributes: ['cpo_id', 'party_id', 'country_code', 'business_name']
                }],
                attributes: {
                    exclude: ['password', 'token', 'forgotToken']
                },
                limit: parseInt(limit),
                offset: parseInt(offset),
                order: [['userId', 'DESC']]
            });
            
            console.log(`[USER ] ✅ Found ${count} users`);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'Success',
                data: rows,
                pagination: {
                    total: count,
                    limit: parseInt(limit),
                    offset: parseInt(offset),
                    has_more: (parseInt(offset) + parseInt(limit)) < count
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ List users failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Create user (Admin only)
     * POST /api/v1/user/create
     */
    async createUser(req, res) {
        try {
            const { fullname, email, phone, password, role, cpo_id } = req.body;
            
            console.log(`[USER ] 📥 Create user: ${email} (${role})`);
            
            // Validate role assignment
            if (req.user.role === 'CPO_ADMIN') {
                // CPO_ADMIN can only create users in their CPO
                if (cpo_id !== req.user.cpo_id) {
                    return res.status(403).json({
                        status_code: 4031,
                        status_message: 'You can only create users for your own CPO',
                        timestamp: new Date().toISOString()
                    });
                }
                
                // CPO_ADMIN cannot create HUB_ADMIN
                if (role === 'HUB_ADMIN') {
                    return res.status(403).json({
                        status_code: 4032,
                        status_message: 'Insufficient permissions to create HUB_ADMIN',
                        timestamp: new Date().toISOString()
                    });
                }
            }
            
            // Validate CPO exists
            if (cpo_id) {
                const cpo = await CPO.findByPk(cpo_id);
                if (!cpo) {
                    return res.status(404).json({
                        status_code: 2003,
                        status_message: 'CPO not found',
                        timestamp: new Date().toISOString()
                    });
                }
            }
            
            // Create user
            const passwordHash = authService.hashPassword(password);
            
            const user = await User.create({
                fullname,
                email,
                phone,
                password: passwordHash,
                role: role || 'CPO_USER',
                cpo_id: cpo_id || null,
                status: 'NORMAL'
            });
            
            console.log(`[USER ] ✅ User created: ${user.userId} (${email})`);
            
            return res.status(201).json({
                status_code: 1000,
                status_message: 'User created successfully',
                data: {
                    userId: user.userId,
                    fullname: user.fullname,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    cpo_id: user.cpo_id,
                    status: user.status
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Create user failed:`, error.message);
            
            if (error.name === 'SequelizeUniqueConstraintError') {
                return res.status(409).json({
                    status_code: 2004,
                    status_message: 'Email already exists',
                    timestamp: new Date().toISOString()
                });
            }
            
            return this._handleError(res, error);
        }
    }
    
    /**
     * Update user (Admin only)
     * PUT /api/v1/user/:user_id
     */
    async updateUser(req, res) {
        try {
            const userId = parseInt(req.params.user_id);
            const { fullname, phone, role, cpo_id, status } = req.body;
            
            console.log(`[USER ] 📥 Update user: ${userId}`);
            
            const user = await User.findByPk(userId);
            
            if (!user) {
                throw new Error('USER_NOT_FOUND');
            }
            
            // CPO_ADMIN can only update users in their CPO
            if (req.user.role === 'CPO_ADMIN' && user.cpo_id !== req.user.cpo_id) {
                return res.status(403).json({
                    status_code: 4031,
                    status_message: 'Access denied',
                    timestamp: new Date().toISOString()
                });
            }
            
            const updates = {};
            if (fullname !== undefined) updates.fullname = fullname;
            if (phone !== undefined) updates.phone = phone;
            if (status !== undefined) updates.status = status;
            
            // Only HUB_ADMIN can change role and cpo_id
            if (req.user.role === 'HUB_ADMIN') {
                if (role !== undefined) updates.role = role;
                if (cpo_id !== undefined) updates.cpo_id = cpo_id;
            }
            
            await user.update(updates);
            
            console.log(`[USER ] ✅ User updated: ${userId}`);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'User updated successfully',
                data: {
                    userId: user.userId,
                    fullname: user.fullname,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    cpo_id: user.cpo_id,
                    status: user.status
                },
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Update user failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Delete user (Admin only)
     * DELETE /api/v1/user/:user_id
     */
    async deleteUser(req, res) {
        try {
            const userId = parseInt(req.params.user_id);
            
            console.log(`[USER ] 📥 Delete user: ${userId}`);
            
            const user = await User.findByPk(userId);
            
            if (!user) {
                throw new Error('USER_NOT_FOUND');
            }
            
            // CPO_ADMIN can only delete users in their CPO
            if (req.user.role === 'CPO_ADMIN' && user.cpo_id !== req.user.cpo_id) {
                return res.status(403).json({
                    status_code: 4031,
                    status_message: 'Access denied',
                    timestamp: new Date().toISOString()
                });
            }
            
            // Cannot delete self
            if (user.userId === req.user.userId) {
                return res.status(400).json({
                    status_code: 2005,
                    status_message: 'Cannot delete your own account',
                    timestamp: new Date().toISOString()
                });
            }
            
            // Soft delete
            await user.update({ status: 'DELETED' });
            
            console.log(`[USER ] ✅ User deleted: ${userId}`);
            
            return res.status(200).json({
                status_code: 1000,
                status_message: 'User deleted successfully',
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error(`[USER ] ❌ Delete user failed:`, error.message);
            return this._handleError(res, error);
        }
    }
    
    /**
     * Handle errors
     * @private
     */
    _handleError(res, error) {
        const errorMap = {
            'INVALID_CREDENTIALS': {
                status: 401,
                code: 4010,
                message: 'Invalid email or password'
            },
            'CPO_NOT_ACTIVE': {
                status: 403,
                code: 4033,
                message: 'Your CPO account is not active'
            },
            'USER_NOT_FOUND': {
                status: 404,
                code: 2006,
                message: 'User not found'
            }
        };
        
        const errorInfo = errorMap[error.message] || {
            status: 500,
            code: 3000,
            message: 'Internal server error'
        };
        
        return res.status(errorInfo.status).json({
            status_code: errorInfo.code,
            status_message: errorInfo.message,
            timestamp: new Date().toISOString()
        });
    }
}

module.exports = new UserController();
