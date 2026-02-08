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
const utils = require('../utils/utils')
function now() {
    let today = dayjs();
    return today.format("YYYY-MM-DD HH:mm:ss").toString();
}

let validRoles = ['DRIVER','AGENCY','ADMIN','OPERATOR','MAINTAINER']



module.exports.checkAuthorizationToken =   async (req, res, next) => {
    let tokenStr = req.headers["authorization"];
    let token = tokenStr != null ? tokenStr.match("(?<=Bearer).*$") : null;
    //console.log(now() + ` - [HTTP] Checking authorization token request ${req.method} ${req.originalUrl}...`);

    if (token != null) {
        token = token[0];
        token = token.trim();
            var user = await User.findOne({
                where: {
                    token: token
                },
                
                attributes:{
                    exclude:['password']
                },
                logging:false
            })
            if (user != null) {
                if (validRoles.indexOf(user.role) < 0){
                    res.status(403).send({
                        result:'failed',
                        reason:`Tài khoản chưa được phân quyền hợp lệ (${user.role})`
                    })
                    return;
                }
                req.user = user;
                user.lastActive = utils.now();
                user.save();
                next();
            } else {
                
                var response = {
                    result: "failed",
                    description: "Invalid authorization token"
                }
                res.status(401).send(JSON.stringify(response));
                console.log(now() + ` - [HTTP ] Invalid Authorization Token ${token}. 
                    IP ${req.header('x-forwarded-for') != null ? req.header('x-forwarded-for') :
                        req.connection.remoteAddress} !`);
            

        }
    } else {
        
        var response = {
            result: "failed",
            description: "Missing authorization token"
        }
        res.status(401).send(JSON.stringify(response));
        console.log(now() + ` - [HTTP ] Missing Authorization Token. 
        IP ${req.header('x-forwarded-for') != null ? req.header('x-forwarded-for') : req.connection.remoteAddress} !`);
    }
}

