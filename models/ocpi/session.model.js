const { DataTypes } = require('sequelize');

/**
 * Session Model
 * OCPI 2.2.1 Session object - tracks charging sessions
 * 
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_sessions.asciidoc
 */
module.exports = (sequelize, Sequelize) => {
  const Session = sequelize.define('Session', {
    session_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: 'Hub internal session ID (auto-increment PK)'
    },
    
    cpo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'CPO',
        key: 'cpo_id'
      },
      onDelete: 'CASCADE',
      comment: 'Reference to CPO that owns this session'
    },
    
    // OCPI Identifiers
    id: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: Uniquely identifies the session within the CPO'
    },
    
    country_code: {
      type: DataTypes.STRING(2),
      allowNull: false,
      comment: 'OCPI: ISO 3166-1 alpha-2 country code of the CPO'
    },
    
    party_id: {
      type: DataTypes.STRING(3),
      allowNull: false,
      comment: 'OCPI: CPO ID of the party that owns this session'
    },
    
    // Location Reference
    location_id: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: Location.id where charging takes place'
    },
    
    evse_uid: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: EVSE.uid of the EVSE being used'
    },
    
    connector_id: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: Connector.id of the connector being used'
    },
    
    // Authorization
    auth_method: {
      type: DataTypes.STRING(32),
      allowNull: false,
      comment: 'OCPI: Method used for authorization (AUTH_REQUEST, COMMAND, WHITELIST)'
    },
    
    // Session Timing
    start_date_time: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'OCPI: Start timestamp of the session (RFC 3339)'
    },
    
    end_date_time: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'OCPI: End timestamp of the session (RFC 3339, null if active)'
    },
    
    // Energy & Cost
    kwh: {
      type: DataTypes.DECIMAL(10, 3),
      allowNull: false,
      defaultValue: 0,
      comment: 'OCPI: Total energy consumed in kWh'
    },
    
    cdr_token: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Token used for this charging session'
    },
    
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      comment: 'OCPI: ISO 4217 currency code'
    },
    
    // Charging Periods
    charging_periods: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: List of charging periods (ChargingPeriod[])'
      /**
       * Structure:
       * [
       *   {
       *     start_date_time: '2026-01-27T10:00:00Z',
       *     dimensions: [
       *       {type: 'ENERGY', volume: 10.5},
       *       {type: 'TIME', volume: 3600}
       *     ],
       *     tariff_id: 'TARIFF-001'
       *   }
       * ]
       */
    },
    
    // Total Cost
    total_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Total cost {excl_vat, incl_vat}'
    },
    
    // Status
    status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'PENDING',
      comment: 'OCPI: Session status (ACTIVE, COMPLETED, INVALID, PENDING)'
    },
    
    // OCPI Metadata
    last_updated: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'OCPI: Timestamp when session was last updated (RFC 3339)'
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
    tableName: 'Session',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['country_code', 'party_id', 'id'],
        name: 'sessions_ocpi_id_unique'
      },
      {
        fields: ['cpo_id'],
        name: 'idx_sessions_cpo'
      },
      {
        fields: ['status'],
        name: 'idx_sessions_status'
      },
      {
        fields: ['country_code', 'party_id', 'id'],
        name: 'idx_sessions_ocpi_id'
      },
      {
        fields: ['location_id', 'evse_uid'],
        name: 'idx_sessions_location'
      },
      {
        fields: ['start_date_time'],
        name: 'idx_sessions_start_time'
      }
    ]
  });

  /**
   * Model associations
   */
  Session.associate = (models) => {
    // Session belongs to CPO
    Session.belongsTo(models.CPO, {
      foreignKey: 'cpo_id',
      as: 'cpo'
    });
  };

  return Session;
};
