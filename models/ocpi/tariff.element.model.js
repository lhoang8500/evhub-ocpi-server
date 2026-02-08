const { DataTypes } = require('sequelize');


/**
 * TariffElement Model
 * OCPI 2.2.1 TariffElement object - defines pricing components and restrictions
 * 
 * Each tariff consists of one or more TariffElements, providing pricing info.
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_tariffs.asciidoc#141-tariffelement-class
 */

module.exports = (sequelize, Sequelize) => {
    const TariffElement = sequelize.define('TariffElement', {
    element_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        comment: 'Hub internal element ID (auto-increment PK)'
    },
    
    tariff_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
        model: 'Tariff',
        key: 'tariff_id'
        },
        onDelete: 'CASCADE',
        comment: 'Reference to parent Tariff'
    },
    
    // Price Components
    price_components: {
        type: DataTypes.JSONB,
        allowNull: false,
        comment: 'OCPI: List of price components (PriceComponent[]) - defines how charging is priced'
        /**
         * Structure:
         * [
         *   {
         *     type: 'ENERGY' | 'FLAT' | 'PARKING_TIME' | 'TIME',
         *     price: number,
         *     vat: number,
         *     step_size: integer
         *   }
         * ]
         * 
         * - type: Dimension to price (energy kWh, time seconds, etc.)
         * - price: Price per unit (excl. VAT) or total amount (for FLAT)
         * - vat: VAT percentage (optional)
         * - step_size: Minimum unit to bill (e.g., 1 kWh, 300 seconds)
         */
    },
    
    // Restrictions
    restrictions: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'OCPI: TariffRestrictions object - defines when this element applies'
        /**
         * Structure:
         * {
         *   start_time: 'HH:MM',          // Start time of day (UTC)
         *   end_time: 'HH:MM',            // End time of day (UTC)
         *   start_date: 'YYYY-MM-DD',     // Start date
         *   end_date: 'YYYY-MM-DD',       // End date
         *   min_kwh: number,              // Minimum consumed energy (kWh)
         *   max_kwh: number,              // Maximum consumed energy (kWh)
         *   min_current: number,          // Minimum current (A)
         *   max_current: number,          // Maximum current (A)
         *   min_power: number,            // Minimum power (kW)
         *   max_power: number,            // Maximum power (kW)
         *   min_duration: integer,        // Minimum session duration (seconds)
         *   max_duration: integer,        // Maximum session duration (seconds)
         *   day_of_week: ['MONDAY', ...], // Days of week this element applies
         *   reservation: 'RESERVATION' | 'RESERVATION_EXPIRES'
         * }
         */
    },
    
    // Timestamps
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'created_at'
    }
    }, {
    tableName: 'TariffElement',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: false, // TariffElements don't have updatedAt
    indexes: [
        {
        fields: ['tariff_id'],
        name: 'idx_tariff_elements_tariff'
        }
    ]
    });

    /**
     * Model associations
     */
    TariffElement.associate = (models) => {
    // TariffElement belongs to Tariff
    TariffElement.belongsTo(models.Tariff, {
        foreignKey: 'tariff_id',
        as: 'tariff'
    });
    };
    return TariffElement;
}

