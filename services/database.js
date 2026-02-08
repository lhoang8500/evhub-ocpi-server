/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const dotenv = require('dotenv')
dotenv.config()

const { 
    v1: uuidv1,
    v4: uuidv4,
  } = require('uuid');
const db = require('../models')
const err_str = require("../config/errorStr")
const Crypto = require('crypto');
const dayjs = require("dayjs");
const { Model, where } = require('sequelize');
const { utimes, stat } = require('fs');
const { User } = db
const Op = db.Sequelize.Op
const utils = require("../utils/utils");

// Contain all database raw query functions for a specific DBMS, such as PostgreSQL, MySQL, etc.
module.exports.getDailyNewUser = async (startDate, endDate) => {
    let sql = `SELECT DATE_FORMAT(createdAt, '%Y-%m-%d') as date, COUNT(userId) as count FROM Users WHERE createdAt BETWEEN '${startDate}' AND '${endDate}' GROUP BY DATE_FORMAT(createdAt, '%Y-%m-%d');`
    let result = await db.sequelize.query(sql, {
        type: db.sequelize.QueryTypes.SELECT
    })
    return result;
}



