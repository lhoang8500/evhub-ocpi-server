
const { DataTypes } = require("sequelize");

/**
 * Location Model
 * Stores OCPI Location data
 * 
 * OCPI 2.2.1 Location Object
 * Represents a charging location with one or more EVSEs
 */
module.exports = (sequelize, Sequelize) => {
    const Location = sequelize.define("Location", {
        // Hub Internal ID (Primary Key for database relations)
        location_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            comment: 'Hub internal ID - used for foreign keys and database relations'
        },
        
        cpo_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Reference to CPO owner (Hub internal ID)'
        },
        
        // OCPI Identifiers (unique within CPO scope, case insensitive per OCPI spec)
        country_code: {
            type: DataTypes.STRING(2),
            allowNull: false,
            comment: 'OCPI: ISO 3166-1 alpha-2 country code'
        },
        party_id: {
            type: DataTypes.STRING(3),
            allowNull: false,
            comment: 'OCPI: CPO party ID (3 chars)'
        },
        id: {
            type: DataTypes.STRING(255),
            allowNull: false,
            comment: 'OCPI: Location ID (unique per CPO, case insensitive) - NOT the database PK'
        },
        
        // Publishing
        publish: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
            comment: 'Whether location can be published to eMSPs'
        },
        
        // Basic Information
        name: {
            type: DataTypes.STRING(255),
            comment: 'Display name of the location'
        },
        address: {
            type: DataTypes.STRING(512),
            allowNull: false,
            comment: 'Street/block name and house number'
        },
        city: {
            type: DataTypes.STRING(512),
            allowNull: false,
            comment: 'City or town'
        },
        postal_code: {
            type: DataTypes.STRING(255),
            comment: 'Postal code'
        },
        state: {
            type: DataTypes.STRING(255),
            comment: 'State or province'
        },
        country: {
            type: DataTypes.STRING(3),
            allowNull: false,
            comment: 'ISO 3166-1 alpha-3 country code'
        },
        
        // Coordinates
        coordinates: {
            type: DataTypes.JSONB,
            allowNull: false,
            comment: 'GeoLocation {latitude, longitude}'
        },
        
        // Related Locations
        related_locations: {
            type: DataTypes.JSONB,
            comment: 'AdditionalGeoLocation[] - parking entrances, etc.'
        },
        
        // Parking
        parking_type: {
            type: DataTypes.STRING(32),
            comment: 'ALONG_MOTORWAY, PARKING_GARAGE, PARKING_LOT, ON_DRIVEWAY, UNDERGROUND_GARAGE, ON_STREET'
        },
        
        // Operator
        operator: {
            type: DataTypes.JSONB,
            comment: 'BusinessDetails of the operator'
        },
        suboperator: {
            type: DataTypes.JSONB,
            comment: 'BusinessDetails of the suboperator'
        },
        owner: {
            type: DataTypes.JSONB,
            comment: 'BusinessDetails of the owner'
        },
        
        // Facilities
        facilities: {
            type: DataTypes.JSONB,
            comment: 'Facility[] - HOTEL, RESTAURANT, CAFE, MALL, etc.'
        },
        
        // Time Zone
        time_zone: {
            type: DataTypes.STRING(255),
            comment: 'IANA timezone (e.g. Asia/Ho_Chi_Minh)'
        },
        
        // Opening Times
        opening_times: {
            type: DataTypes.JSONB,
            comment: 'Hours {twentyfourseven, regular_hours, exceptional_openings, exceptional_closings}'
        },
        
        // Charging When Closed
        charging_when_closed: {
            type: DataTypes.BOOLEAN,
            comment: 'Whether charging is possible when location is closed'
        },
        
        // Images
        images: {
            type: DataTypes.JSONB,
            comment: 'Image[] - {url, category, type, thumbnail, width, height}'
        },
        
        // Energy Mix
        energy_mix: {
            type: DataTypes.JSONB,
            comment: 'EnergyMix - {is_green_energy, energy_sources, environ_impact, supplier_name, energy_product_name}'
        },
        
        // Directions
        directions: {
            type: DataTypes.JSONB,
            comment: 'DisplayText[] - {language, text}'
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
                unique: true,
                fields: ['country_code', 'party_id', 'id']
            },
            {
                fields: ['cpo_id']
            },
            {
                fields: ['publish']
            },
            {
                fields: ['last_updated']
            },
            {
                name: 'idx_location_coordinates',
                fields: [sequelize.literal('((coordinates->>\'latitude\')::numeric)')],
                using: 'btree'
            },
            {
                name: 'idx_location_coordinates_long',
                fields: [sequelize.literal('((coordinates->>\'longitude\')::numeric)')],
                using: 'btree'
            }
        ]
    });
    
    Location.associate = (models) => {
        // Location belongs to CPO
        Location.belongsTo(models.CPO, {
            foreignKey: 'cpo_id',
            targetKey: 'cpo_id',
            as: 'cpo',
            onDelete: 'CASCADE'
        });
        
        // Location has many EVSEs
        Location.hasMany(models.EVSE, {
            foreignKey: 'location_id',
            sourceKey: 'location_id',
            as: 'evses',
            onDelete: 'CASCADE'
        });
    };
    
    return Location;
};
