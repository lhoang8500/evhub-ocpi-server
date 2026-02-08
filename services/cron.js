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

const utils = require('../utils/utils')

let rawDb = require(`../services/${process.env.DB_MODULE}`);  


module.exports.setupCronJobs = async () =>{
    setInterval(async ()=>{
        //console.log("Cron job running every 15 seconds")        

    },15000)

    setInterval(async ()=>{
        //console.log("Cron job running every 1 minute")

    },60000) // Every minutes

}