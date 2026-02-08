
const { DataTypes } = require("sequelize");

/**
 * Connector Model
 * Physical connector on an EVSE
 * 
 * OCPI 2.2.1 Connector Object
 * Represents a single physical connector that can charge one EV at a time
 */
module.exports = (sequelize, Sequelize) => {
    const Connector = sequelize.define("Connector", {
        // Hub Internal ID (Primary Key for database relations)
        connector_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true,
            comment: 'Hub internal ID - used for foreign keys and database relations'
        },
        
        evse_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Hub internal ID reference to EVSE table'
        },
        
        location_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Hub internal ID reference to Location (denormalized for query performance)'
        },
        
        cpo_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: false,
            comment: 'Hub internal ID reference to CPO (denormalized for query performance)'
        },
        
        // OCPI Identifier (unique within EVSE scope, case insensitive per OCPI spec)
        id: {
            type: DataTypes.STRING(255),
            allowNull: false,
            comment: 'OCPI: Connector ID within EVSE (e.g. "1", "2", "A", case insensitive) - NOT the database PK'
        },
        
        // Connector Specification
        standard: {
            type: DataTypes.STRING(32),
            allowNull: false,
            comment: 'CHADEMO, DOMESTIC_A, IEC_62196_T1, IEC_62196_T2, etc.'
        },
        format: {
            type: DataTypes.STRING(32),
            allowNull: false,
            comment: 'SOCKET, CABLE'
        },
        power_type: {
            type: DataTypes.STRING(32),
            allowNull: false,
            comment: 'AC_1_PHASE, AC_3_PHASE, DC'
        },
        
        // Electrical Characteristics
        max_voltage: {
            type: DataTypes.INTEGER,
            allowNull: false,
            comment: 'Maximum voltage (V)'
        },
        max_amperage: {
            type: DataTypes.INTEGER,
            allowNull: false,
            comment: 'Maximum amperage (A)'
        },
        max_electric_power: {
            type: DataTypes.INTEGER,
            comment: 'Maximum electric power (W)'
        },
        
        // Tariff Association
        tariff_ids: {
            type: DataTypes.JSONB,
            comment: 'Array of tariff IDs applicable to this connector'
        },
        
        // Terms and Conditions
        terms_and_conditions: {
            type: DataTypes.STRING(512),
            comment: 'URL to terms and conditions'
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
                fields: ['evse_id', 'id']
            },
            {
                fields: ['location_id']
            },
            {
                fields: ['cpo_id']
            },
            {
                fields: ['standard']
            },
            {
                fields: ['power_type']
            },
            {
                fields: ['last_updated']
            }
        ]
    });
    
    Connector.associate = (models) => {
        // Connector belongs to EVSE
        Connector.belongsTo(models.EVSE, {
            foreignKey: 'evse_id',
            targetKey: 'evse_id',
            as: 'evse',
            onDelete: 'CASCADE'
        });
        
        // Connector belongs to Location (denormalized for queries)
        Connector.belongsTo(models.Location, {
            foreignKey: 'location_id',
            targetKey: 'location_id',
            as: 'location',
            onDelete: 'CASCADE'
        });
        
        // Connector belongs to CPO (denormalized)
        Connector.belongsTo(models.CPO, {
            foreignKey: 'cpo_id',
            targetKey: 'cpo_id',
            as: 'cpo',
            onDelete: 'CASCADE'
        });
    };
    
    return Connector;
};
