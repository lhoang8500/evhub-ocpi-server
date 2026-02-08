/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const Sequelize = require("sequelize");
const pg = require("pg");

pg.types.setTypeParser(20, (val) => parseInt(val, 10));
const sequelize = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS, {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    dialect: process.env.DB_DIALECT,
    operatorsAliases: 0,
    dialectOptions: {
        charset: 'utf8mb4',        
        maxPreparedStatements: 100,
    },
    pool: {
        max: 32,
        min: 8,
        acquire: process.env.DB_POOL_ACQUIRE,
        idle: process.env.DB_POOL_IDLE
    },
    timezone: '+07:00',
    logging: false
});

const db = {};
db.Sequelize = Sequelize;
db.sequelize = sequelize;

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.User             = require("./user.model.js")(sequelize, Sequelize);

// OCPI Models
/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.CPO              = require("./ocpi/cpo.model.js")(sequelize, Sequelize);

// Setup User -> CPO association
db.User.belongsTo(db.CPO, {
    foreignKey: 'cpo_id',
    targetKey: 'cpo_id',
    as: 'cpo',
    onDelete: 'SET NULL'
});

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Credential      = require("./ocpi/credential.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Location        = require("./ocpi/location.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.EVSE            = require("./ocpi/evse.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Connector       = require("./ocpi/connector.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Tariff          = require("./ocpi/tariff.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.TariffElement   = require("./ocpi/tariff.element.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Session         = require("./ocpi/session.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.CDR             = require("./ocpi/cdr.model.js")(sequelize, Sequelize);

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */
db.Command         = require("./ocpi/command.model.js")(sequelize, Sequelize);

// Define remain models and associations
// Setup model associations


db.Credential.belongsTo(db.CPO, {
    foreignKey: 'cpo_id',
    targetKey: 'cpo_id',
    as: 'cpo',
    onDelete: 'CASCADE'
});

// Setup all associations defined in models
Object.keys(db).forEach(modelName => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

/**
 * @type {Sequelize.ModelStatic<Sequelize.Model>}
 */

db.sequelize.sync({
    alter:true,  // Proceed with caution
    logging:false
}).then(() => {
    console.log("[DATA] Connected to the database successfully.");
})

module.exports = db;
