
const { DataTypes } = require("sequelize");

/**
 * EVSE Model
 * Electric Vehicle Supply Equipment
 * 
 * OCPI 2.2.1 EVSE Object
 * Represents a charging point with one or more connectors
 */
module.exports = (sequelize, Sequelize) => {
    const EVSE = sequelize.define("EVSE", {
        // Hub Internal ID (Primary Key for database relations)
        evse_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            comment: 'Hub internal ID - used for foreign keys and database relations'
        },
        
        location_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Hub internal ID reference to Location table'
        },
        
        cpo_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Hub internal ID reference to CPO (denormalized for performance)'
        },
        
        // OCPI Identifiers
        // IMPORTANT: uid must be unique within CPO scope (not just within Location)
        uid: {
            type: DataTypes.STRING(255),
            allowNull: false,
            comment: 'OCPI: EVSE UID - MUST be unique per CPO (country_code + party_id), case insensitive'
        },
        evse_id_cpo: {
            type: DataTypes.STRING(48),
            comment: 'OCPI: evse_id field from CPO - Optional compliant ID according to ISO-IEC-15118 (e.g., VN*CPO*E001)'
        },
        
        // Status
        status: {
            type: DataTypes.STRING(32),
            allowNull: false,
            defaultValue: 'UNKNOWN',
            comment: 'AVAILABLE, BLOCKED, CHARGING, INOPERATIVE, OUTOFORDER, PLANNED, REMOVED, RESERVED, UNKNOWN'
        },
        
        // Status Schedule (future status changes)
        status_schedule: {
            type: DataTypes.JSONB,
            comment: 'StatusSchedule[] - {period_begin, period_end, status}'
        },
        
        // Capabilities
        capabilities: {
            type: DataTypes.JSONB,
            comment: 'Capability[] - CHARGING_PROFILE_CAPABLE, CREDIT_CARD_PAYABLE, REMOTE_START_STOP_CAPABLE, etc.'
        },
        
        // Physical Reference
        physical_reference: {
            type: DataTypes.STRING(128),
            comment: 'Physical number/reference on the EVSE'
        },
        
        // Floor Level
        floor_level: {
            type: DataTypes.STRING(4),
            comment: 'Level/floor where EVSE is located, e.g. -2, -1, 0, 1, 2'
        },
        
        // Coordinates (optional override)
        coordinates: {
            type: DataTypes.JSONB,
            comment: 'GeoLocation {latitude, longitude} - if different from Location'
        },
        
        // Directions
        directions: {
            type: DataTypes.JSONB,
            comment: 'DisplayText[] - {language, text}'
        },
        
        // Parking Restrictions
        parking_restrictions: {
            type: DataTypes.JSONB,
            comment: 'ParkingRestriction[] - EV_ONLY, PLUGGED, DISABLED, CUSTOMERS, MOTORCYCLES'
        },
        
        // Images
        images: {
            type: DataTypes.JSONB,
            comment: 'Image[] - {url, category, type, thumbnail, width, height}'
        },
        
        // OCPI Metadata
        last_updated: {
            type: DataTypes.DATE,
            allowNull: false,
            comment: 'Last modification timestamp (OCPI)'
        },
        
        // Timestamps
        created_at: {
            type: DataTypes.DATE,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        },
        updated_at: {
            type: DataTypes.DATE,
            defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
        }
    }, {
        freezeTableName: true,
        timestamps: false,
        indexes: [
            {
                // EVSE UID must be unique per CPO (not per location)
                // This ensures evse_uid cannot be reused across different locations
                unique: true,
                fields: ['cpo_id', 'uid'],
                name: 'evse_uid_unique_per_cpo'
            },
            {
                // Location index for foreign key
                fields: ['location_id']
            },
            {
                fields: ['cpo_id']
            },
            {
                fields: ['status']
            },
            {
                fields: ['last_updated']
            }
        ]
    });
    
    EVSE.associate = (models) => {
        // EVSE belongs to Location
        EVSE.belongsTo(models.Location, {
            foreignKey: 'location_id',
            targetKey: 'location_id',
            as: 'location',
            onDelete: 'CASCADE'
        });
        
        // EVSE belongs to CPO
        EVSE.belongsTo(models.CPO, {
            foreignKey: 'cpo_id',
            targetKey: 'cpo_id',
            as: 'cpo',
            onDelete: 'CASCADE'
        });
        
        // EVSE has many Connectors
        EVSE.hasMany(models.Connector, {
            foreignKey: 'evse_id',
            sourceKey: 'evse_id',
            as: 'connectors',
            onDelete: 'CASCADE'
        });
    };
    
    return EVSE;
};
