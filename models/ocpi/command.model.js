const { DataTypes } = require('sequelize');

/**
 * Command Model
 * OCPI 2.2.1 Commands Module
 * 
 * Tracks commands sent from Hub to CPO
 * Commands: START_SESSION, STOP_SESSION, RESERVE_NOW, UNLOCK_CONNECTOR, CANCEL_RESERVATION
 * 
 * Spec: https://github.com/ocpi/ocpi/blob/2.2.1/mod_commands.asciidoc
 */
module.exports = (sequelize, Sequelize) => {
  const Command = sequelize.define('Command', {
    command_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: 'Hub internal command ID (auto-increment PK)'
    },
    
    cpo_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'CPO',
        key: 'cpo_id'
      },
      onDelete: 'CASCADE',
      comment: 'CPO that receives this command'
    },
    
    // OCPI Command Identifiers
    id: {
      type: DataTypes.STRING(36),
      allowNull: false,
      comment: 'OCPI: Unique command ID (UUID)'
    },
    
    command_type: {
      type: DataTypes.ENUM(
        'START_SESSION',
        'STOP_SESSION',
        'RESERVE_NOW',
        'UNLOCK_CONNECTOR',
        'CANCEL_RESERVATION'
      ),
      allowNull: false
    },
    
    // Command Request Data (JSONB)
    request_data: {
      type: DataTypes.JSONB,
      allowNull: false,
      comment: 'OCPI: Command request payload'
      /**
       * START_SESSION: {token, location_id, evse_uid, connector_id, authorization_reference}
       * STOP_SESSION: {session_id}
       * RESERVE_NOW: {token, expiry_date, reservation_id, location_id, evse_uid}
       * UNLOCK_CONNECTOR: {location_id, evse_uid, connector_id}
       * CANCEL_RESERVATION: {reservation_id}
       */
    },
    
    // Command Status
    status: {
      type: DataTypes.ENUM(
        'PENDING',      // Command created, not sent yet
        'SENT',         // Command sent to CPO, waiting for response
        'ACCEPTED',     // CPO accepted, processing
        'REJECTED',     // CPO rejected command
        'COMPLETED',    // Command completed successfully
        'FAILED',       // Command failed
        'TIMEOUT'       // Command timed out
      ),
      allowNull: false,
      defaultValue: 'PENDING'
    },
    
    // Command Result (from CPO async callback)
    result: {
      type: DataTypes.ENUM(
        'ACCEPTED',
        'CANCELED_RESERVATION',
        'EVSE_OCCUPIED',
        'EVSE_INOPERATIVE',
        'FAILED',
        'NOT_SUPPORTED',
        'REJECTED',
        'TIMEOUT',
        'UNKNOWN_RESERVATION'
      ),
      allowNull: true
    },
    
    // Response message from CPO
    response_message: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Response message from CPO (success/error details)'
    },
    
    // Response data from CPO (JSONB)
    response_data: {
      type: DataTypes.JSONB,
      allowNull: true,
      comment: 'Full response data from CPO async callback'
    },
    
    // Retry tracking
    retry_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Number of retry attempts'
    },
    
    max_retries: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 3,
      comment: 'Maximum retry attempts'
    },
    
    // Timing
    sent_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When command was sent to CPO'
    },
    
    completed_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When command completed (success or failure)'
    },
    
    timeout_at: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When command will timeout'
    },
    
    // Metadata
    initiated_by: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Who/what initiated the command (user, system, api_key)'
    },
    
    callback_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Webhook URL to notify when command completes (optional)'
    },
    
    // OCPI Timestamps
    last_updated: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: 'OCPI: Last update timestamp'
    },
    
    // Record tracking
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'Command',
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    
    indexes: [
      // OCPI ID lookup
      {
        unique: true,
        fields: ['id'],
        name: 'idx_commands_id'
      },
      // CPO commands lookup
      {
        fields: ['cpo_id', 'status'],
        name: 'idx_commands_cpo_status'
      },
      // Command type lookup
      {
        fields: ['command_type', 'status'],
        name: 'idx_commands_type_status'
      },
      // Timeout monitoring
      {
        fields: ['status', 'timeout_at'],
        name: 'idx_commands_timeout'
      },
      // Recent commands
      {
        fields: ['created_at'],
        name: 'idx_commands_created'
      },
      // Session commands (for START/STOP_SESSION)
      {
        fields: ['command_type', 'cpo_id', 'created_at'],
        name: 'idx_commands_type_cpo_created'
      }
    ],
    
    hooks: {
      beforeUpdate: (command) => {
        command.last_updated = new Date();
      }
    }
  });
  
  // Associations
  Command.associate = (models) => {
    Command.belongsTo(models.CPO, {
      foreignKey: 'cpo_id',
      as: 'cpo'
    });
  };
  
  return Command;
};
