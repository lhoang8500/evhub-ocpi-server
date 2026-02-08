
const e = require("express");/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */
const { DataTypes } = require("sequelize");

module.exports = (sequelize, Sequelize) => {
    const User = sequelize.define("User", {
        userId: {
            type: DataTypes.INTEGER.UNSIGNED,
            primaryKey: true,
            autoIncrement: true
        },
        
        
        fullname: {
            type: DataTypes.STRING(256)
        },
        email: {
            type: DataTypes.STRING(128)
        },
        phone:{
            type: DataTypes.STRING(128)
        },
        password: {
            type: DataTypes.STRING(256)
        },
        role:{
            type: DataTypes.STRING(64),
            defaultValue: 'CPO_USER',
            comment: 'User role: HUB_ADMIN, CPO_ADMIN, CPO_USER'
        },
        cpo_id: {
            type: DataTypes.INTEGER.UNSIGNED,
            allowNull: true,
            comment: 'CPO ID for CPO_ADMIN and CPO_USER roles (null for HUB_ADMIN)'
        },
        avatar:DataTypes.STRING(2048),
        token: {
            type: DataTypes.STRING(256)
        },
        expirationDate: {
            type: DataTypes.DATE
        },
        status:{
            type:DataTypes.STRING(32),
            defaultValue:'REGISTERED'
        },
        
        forgotToken:DataTypes.STRING(2048),
        forgotTokenExpirationDate:DataTypes.DATE,
        lastActive:{
            type:DataTypes.DATE,
            defaultValue:Sequelize.literal('CURRENT_TIMESTAMP')
        },        
        
    },{
        freezeTableName:true,
    })
    return User;
}