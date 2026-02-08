const { DataTypes } = require('sequelize');


/**
 * Tariff Model
 * OCPI 2.2.1 Tariff object - defines pricing for charging
 * 
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_tariffs.asciidoc
 */
module.exports = (sequelize, Sequelize) => {
    const Tariff = sequelize.define('Tariff', {
    tariff_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        comment: 'Hub internal tariff ID (auto-increment PK)'
    },
    
    cpo_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'CPO',
            key: 'cpo_id'
        },
        onDelete: 'CASCADE',
        comment: 'Reference to CPO that owns this tariff'
    },
    
    // OCPI Identifiers
    id: {
        type: DataTypes.STRING(36),
        allowNull: false,
        comment: 'OCPI: Uniquely identifies the tariff within the CPO (case-insensitive)'
    },
    
    country_code: {
        type: DataTypes.STRING(2),
        allowNull: false,
        comment: 'OCPI: ISO 3166-1 alpha-2 country code of the CPO'
    },
    
    party_id: {
        type: DataTypes.STRING(3),
        allowNull: false,
        comment: 'OCPI: CPO ID of the party that owns this tariff (case-sensitive)'
    },
    
    // Tariff Information
    currency: {
        type: DataTypes.STRING(3),
        allowNull: false,
        comment: 'OCPI: ISO 4217 currency code (e.g., VND, USD, EUR)'
    },
    
    type: {
        type: DataTypes.STRING(16),
        allowNull: true,
        comment: 'OCPI: TariffType - ADHOC, PROFILE (optional)'
    },
    
    // Descriptions
    tariff_alt_text: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'OCPI: List of multi-language alternative tariff texts (DisplayText[])'
    },
    
    tariff_alt_url: {
        type: DataTypes.STRING(512),
        allowNull: true,
        comment: 'OCPI: URL to a web page with tariff details'
    },
    
    // Price Limits
    min_price: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'OCPI: Minimum price {excl_vat, incl_vat} for charging session'
    },
    
    max_price: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'OCPI: Maximum price {excl_vat, incl_vat} for charging session'
    },
    
    // Energy Mix
    energy_mix: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'OCPI: Details on the energy supplied with this tariff'
    },
    
    // OCPI Metadata
    last_updated: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        comment: 'OCPI: Timestamp when this tariff was last updated (RFC 3339)'
    },
    
    // Timestamps
    created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'created_at'
    },
    
    updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: 'updated_at'
    }
    }, {
    tableName: 'Tariff',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        {
        unique: true,
        fields: ['country_code', 'party_id', 'id'],
        name: 'tariffs_ocpi_id_unique'
        },
        {
        fields: ['cpo_id'],
        name: 'idx_tariffs_cpo'
        },
        {
        fields: ['country_code', 'party_id', 'id'],
        name: 'idx_tariffs_ocpi_id'
        }
    ]
    });

    /**
     * Model associations
     */
    Tariff.associate = (models) => {
    // Tariff belongs to CPO
    Tariff.belongsTo(models.CPO, {
        foreignKey: 'cpo_id',
        as: 'cpo'
    });
    
    // Tariff has many TariffElements
    Tariff.hasMany(models.TariffElement, {
        foreignKey: 'tariff_id',
        as: 'elements',
        onDelete: 'CASCADE'
    });
    };
    return Tariff;
}

