/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const db = require('../models')
const err_str = require("../config/errorStr")
const Crypto = require('crypto');
const dayjs = require("dayjs");
const utils = require('../utils/utils')
let rawDb = require(`../services/${process.env.DB_MODULE}`)

console.log(rawDb.getDailyNewUser('2024-01-01', '2024-01-31'))