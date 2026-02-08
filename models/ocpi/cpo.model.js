
const { DataTypes } = require("sequelize");

module.exports = (sequelize, Sequelize) => {
    const CPO = sequelize.define("CPO", {
        cpo_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },
        
        // OCPI Identifiers (Case Insensitive)
        party_id: {
            type: DataTypes.STRING(3),
            allowNull: false,
            comment: 'OCPI party ID (e.g., ABC, CPO)'
        },
        country_code: {
            type: DataTypes.STRING(2),
            allowNull: false,
            comment: 'ISO 3166-1 alpha-2 country code'
        },
        
        // Business Information
        business_name: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        website: {
            type: DataTypes.STRING(512)
        },
        logo_url: {
            type: DataTypes.STRING(512)
        },
        logo_thumbnail: {
            type: DataTypes.STRING(512)
        },
        
        // Connection Information
        base_url: {
            type: DataTypes.STRING(512),
            allowNull: true,
            comment: "CPO's OCPI base URL"
        },
        
        // Tokens (encrypted)
        token_a: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'TOKEN_A - Registration token (Hub generated, one-time use)'
        },
        cpo_token: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'CPO_TOKEN - Token CPO generated for Hub to call CPO (encrypted)'
        },
        token_c: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'TOKEN_C - Operational token Hub generated for CPO (encrypted)'
        },
        
        // Status
        status: {
            type: DataTypes.STRING(32),
            defaultValue: 'PENDING',
            comment: 'PENDING, ACTIVE, SUSPENDED, DISABLED'
        },
        connection_status: {
            type: DataTypes.STRING(32),
            defaultValue: 'DISCONNECTED',
            comment: 'CONNECTED, DISCONNECTED, ERROR'
        },
        last_heartbeat: {
            type: DataTypes.DATE,
            comment: 'Last successful API call timestamp'
        },
        
        // Credentials Info
        credentials_version: {
            type: DataTypes.STRING(16),
            defaultValue: '2.2.1'
        },
        credentials_last_updated: {
            type: DataTypes.DATE
        },
        
        // Metadata
        created_at: {
            type: DataTypes.DATE,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },
        updated_at: {
            type: DataTypes.DATE,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },
        created_by: {
            type: DataTypes.INTEGER.UNSIGNED,
            comment: 'User ID who created this CPO'
        }
    }, {
        freezeTableName: true,
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['party_id', 'country_code']
            },
            {
                fields: ['status']
            },
            {
                fields: ['connection_status']
            }
        ]
    });
    
    return CPO;
};
