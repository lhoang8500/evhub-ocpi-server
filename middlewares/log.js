/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

const db = require('../models')
let rawDb = require(`../services/${process.env.DB_MODULE}`)
const dayjs = require('dayjs');
const constants = require("../config/constants");
const { User } = db
const fs = require('fs')

function now() {
    let today = dayjs();
    return today.format("YYYY-MM-DD HH:mm:ss").toString();
}
const logFile = fs.createWriteStream(process.env.LOG_DIR+"/request.log",{flags:"a"})
module.exports.logResBody = async function logResBody(req, res, next) {
    const oldWrite = res.write;
    const oldEnd = res.end;
  
    const chunks = [];
  
    res.write = (...restArgs) => {
      chunks.push(Buffer.from(restArgs[0]));
      oldWrite.apply(res, restArgs);
    };
  
    res.end = (...restArgs) => {
      if (restArgs[0]) {
        chunks.push(Buffer.from(restArgs[0]));
      }
      const body = Buffer.concat(chunks).toString('utf8');
      let ip = req.header('x-forwarded-for')!=null?req.header('x-forwarded-for'):req.connection.remoteAddress
    //console.log(now() + ` - [HTTP] Processing request ${req.originalUrl}...`);
      // Chi ghi log khi có body (POST, PUT, PATCH)
      if (req.method == 'GET') {
        return oldEnd.apply(res, restArgs);
      }
      logFile.write(`[${now()}] ${ip} ${req.method} - ${req.originalUrl}\n===>${JSON.stringify(req.body)}\n`)
      logFile.write(`<===${body}\n`);
    //   console.log({
    //     time: new Date().toUTCString(),
    //     fromIP: req.headers['x-forwarded-for'] || 
    //     req.connection.remoteAddress,
    //     method: req.method,
    //     originalUri: req.originalUrl,
    //     uri: req.url,
    //     requestData: req.body,
    //     responseData: body,
    //     referer: req.headers.referer || '',
    //     ua: req.headers['user-agent']
    //   });
  
      // console.log(body);
      oldEnd.apply(res, restArgs);
    };
  
    next();
  }
  
module.exports.logRequestToFile = async function logRequestToFile(req,res,next){
    let ip = req.header('x-forwarded-for')!=null?req.header('x-forwarded-for'):req.connection.remoteAddress
    //console.log(now() + ` - [HTTP] Processing request ${req.originalUrl}...`);
    logFile.write(`[${now()}] ${ip} ${req.method} - ${req.originalUrl}\n===>${JSON.stringify(req.body)}\n`)
    next()
}

