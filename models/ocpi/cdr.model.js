const { DataTypes } = require('sequelize');

/**
 * CDR (Charge Detail Record) Model
 * OCPI 2.2.1 CDR object - billing records for completed charging sessions
 * 
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_cdrs.asciidoc
 */
module.exports = (sequelize, Sequelize) => {
  const CDR = sequelize.define('CDR', {
    cdr_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: 'Hub internal CDR ID (auto-increment PK)'
    },
    
    cpo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'CPO',
        key: 'cpo_id'
      },
      onDelete: 'CASCADE',
      comment: 'Reference to CPO that owns this CDR'
    },
    
    // OCPI Identifiers
    id: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: Uniquely identifies the CDR within the CPO'
    },
    
    country_code: {
      type: DataTypes.STRING(2),
      allowNull: false,
      comment: 'OCPI: ISO 3166-1 alpha-2 country code of the CPO'
    },
    
    party_id: {
      type: DataTypes.STRING(3),
      allowNull: false,
      comment: 'OCPI: CPO ID of the party that owns this CDR'
    },
    
    // Location Reference (cdr_location in OCPI spec)
    cdr_location: {
      type: DataTypes.JSONB,
      allowNull: false,
      comment: 'OCPI: Location snapshot at time of charging (OCPI 2.2.1-d2)'
      /**
       * Structure (REQUIRED fields marked with *):
       * {
       *   id*: 'LOC-001',
       *   name: 'HCM Station',
       *   address*: '123 Main St',
       *   city*: 'Ho Chi Minh',
       *   postal_code: '700000',
       *   country*: 'VNM',
       *   coordinates*: {latitude: 10.762622, longitude: 106.660172},
       *   evse_uid*: 'EVSE-001',          // REQUIRED
       *   evse_id: 'VN*EVG*E001',          // Optional (eMA ID format)
       *   connector_id*: '1',              // REQUIRED
       *   connector_standard: 'IEC_62196_T2',
       *   connector_format: 'SOCKET',
       *   connector_power_type: 'AC_3_PHASE'
       * }
       */
    },
    
    meter_id: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'OCPI: Identification of the energy meter'
    },
    
    // Currency & Authorization
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      comment: 'OCPI: ISO 4217 currency code'
    },
    
    // Tariffs (snapshot at time of charging)
    tariffs: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: List of tariffs used during charging (Tariff[])'
    },
    
    // Charging Periods
    charging_periods: {
      type: DataTypes.JSONB,
      allowNull: false,
      comment: 'OCPI: List of charging periods (ChargingPeriod[])'
      /**
       * Structure:
       * [
       *   {
       *     start_date_time: '2026-01-28T10:00:00Z',
       *     dimensions: [
       *       {type: 'ENERGY', volume: 10.5},
       *       {type: 'TIME', volume: 3600}
       *     ],
       *     tariff_id: 'TARIFF-001'
       *   }
       * ]
       */
    },
    
    // Signed Data
    signed_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Signed meter data (for legal compliance)'
    },
    
    // Totals
    total_cost: {
      type: DataTypes.JSONB,
      allowNull: false,
      comment: 'OCPI: Total cost {excl_vat, incl_vat}'
    },
    
    total_fixed_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Fixed cost component {excl_vat, incl_vat}'
    },
    
    total_energy: {
      type: DataTypes.DECIMAL(10, 3),
      allowNull: false,
      comment: 'OCPI: Total energy consumed in kWh'
    },
    
    total_energy_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Energy cost component {excl_vat, incl_vat}'
    },
    
    total_time: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      comment: 'OCPI: Total charging time in hours'
    },
    
    total_time_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Time cost component {excl_vat, incl_vat}'
    },
    
    total_parking_time: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      comment: 'OCPI: Total parking time in hours'
    },
    
    total_parking_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Parking cost component {excl_vat, incl_vat}'
    },
    
    total_reservation_cost: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Reservation cost component {excl_vat, incl_vat}'
    },
    
    // Remark
    remark: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'OCPI: Optional remark/note'
    },
    
    // Invoice Reference
    invoice_reference_id: {
      type: DataTypes.STRING(39),
      allowNull: true,
      comment: 'OCPI: Invoice reference ID'
    },
    
    credit: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: 'OCPI: Credit CDR (refund/correction)'
    },
    
    credit_reference_id: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'OCPI: Reference to original CDR if this is a credit'
    },
    
    // Home Charging Compensation
    home_charging_compensation: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
      defaultValue: false,
      comment: 'OCPI: Home charging compensation flag'
    },
    
    // Session Timing
    start_date_time: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'OCPI: Start timestamp of the session (RFC 3339)'
    },
    
    end_date_time: {
      type: DataTypes.DATE,
      allowNull: false,
      comment: 'OCPI: End timestamp of the session (RFC 3339)'
    },
    
    // Session Reference
    session_id: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'OCPI: Reference to Session if available'
    },
    
    // CDR Token (who charged)
    cdr_token: {
      type: DataTypes.JSONB,
      allowNull: false,
      comment: 'OCPI: Token used for this charging session'
      /**
       * Structure:
       * {
       *   country_code: 'VN',
       *   party_id: 'MSP',
       *   uid: 'TOKEN-123',
       *   type: 'RFID',
       *   contract_id: 'CONTRACT-001'
       * }
       */
    },
    
    // Authorization
    auth_method: {
      type: DataTypes.STRING(32),
      allowNull: false,
      comment: 'OCPI: Method used for authorization (AUTH_REQUEST, COMMAND, WHITELIST)'
    },
    
    authorization_reference: {
      type: DataTypes.STRING(36),
      allowNull: true,
      comment: 'OCPI: Authorization reference from eMSP'
    },
    
    // CDR Location (snapshot)
    cdr_location: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'OCPI: Full location snapshot including EVSE and Connector details'
    },
    
    // Status
    status: {
      type: DataTypes.STRING(32),
      allowNull: false,
      defaultValue: 'NEW',
      comment: 'Hub internal status: NEW, SENT_TO_EMSP, BILLED, DISPUTED, ARCHIVED'
    },
    
    // OCPI Metadata
    last_updated: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'OCPI: Timestamp when CDR was last updated (RFC 3339)'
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
    tableName: 'CDR',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      {
        unique: true,
        fields: ['country_code', 'party_id', 'id'],
        name: 'cdrs_ocpi_id_unique'
      },
      {
        fields: ['cpo_id'],
        name: 'idx_cdrs_cpo'
      },
      {
        fields: ['status'],
        name: 'idx_cdrs_status'
      },
      {
        fields: ['country_code', 'party_id', 'id'],
        name: 'idx_cdrs_ocpi_id'
      },
      {
        fields: ['session_id'],
        name: 'idx_cdrs_session'
      },
      {
        fields: ['start_date_time'],
        name: 'idx_cdrs_start_time'
      },
      {
        fields: ['end_date_time'],
        name: 'idx_cdrs_end_time'
      },
      {
        fields: ['last_updated'],
        name: 'idx_cdrs_last_updated'
      }
    ]
  });

  /**
   * Model associations
   */
  CDR.associate = (models) => {
    // CDR belongs to CPO
    CDR.belongsTo(models.CPO, {
      foreignKey: 'cpo_id',
      as: 'cpo'
    });
  };

  return CDR;
};
