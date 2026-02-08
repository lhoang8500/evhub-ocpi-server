/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 */

// Any miscellaneous functions

const dotenv = require('dotenv')
dotenv.config()
const dayjs = require('dayjs');
const db = require('../models');

function now() {
    let today = dayjs();
    return today.format("YYYY-MM-DD HH:mm:ss").toString();
}
const fs = require("fs");

const crypto = require('crypto');
module.exports.now = now

module.exports.formatFrom = function formatFrom(from){
    if (from == null)
        from = dayjs().subtract(30,'day').format('YYYY-MM-DD 00:00:00')
    else
        from = dayjs(from).format('YYYY-MM-DD 00:00:00')
    return from
}
module.exports.formatTo = function formatTo(to){
    if (to == null)
        to = dayjs().format("YYYY-MM-DD 23:59:59")
    else
        to = dayjs(to).format("YYYY-MM-DD 23:59:59")
    return to
}

module.exports.sortObject = function sortObject(obj) {
    return Object.keys(obj).sort().reduce(function (result, key) {
        result[key] = obj[key];
        return result;
    }, {});
}
module.exports.sortObjectURI = function sortObjectURI(obj) {
	let sorted = {};
	let str = [];
	let key;
	for (key in obj){
		if (obj.hasOwnProperty(key)) {
		str.push(encodeURIComponent(key));
		}
	}
	str.sort();
    for (key = 0; key < str.length; key++) {
        sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
    }
    return sorted;
}
// Format date to Vietnamese string
module.exports.formatVietnameseDate = function formatVietnameseDate(date){
    let day = dayjs(date);
    return `ngày ${day.format("DD")} tháng ${day.format("MM")} năm ${day.format("YYYY")}`;
}
// Format money to Vietnamese string
module.exports.formatVietnameseMoney = function formatVietnameseMoney(money) {
    if (money === 0) return "không đồng";

    let unit = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ", "tỷ tỷ"];
    let number = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];
    let str = "";
    let i = 0;

    function readHundreds(n) {
        let hundred = Math.floor(n / 100);
        let ten = Math.floor((n % 100) / 10);
        let unit = n % 10;
        let result = "";

        if (hundred > 0) {
            result += number[hundred] + " trăm";
            if (ten === 0 && unit > 0) {
                result += " lẻ";
            }
        }

        if (ten > 1) {
            result += " " + number[ten] + " mươi";
            if (unit === 1) {
                result += " mốt";
            } else if (unit === 5) {
                result += " lăm";
            } else if (unit > 0) {
                result += " " + number[unit];
            }
        } else if (ten === 1) {
            result += " mười";
            if (unit === 5) {
                result += " lăm";
            } else if (unit > 0) {
                result += " " + number[unit];
            }
        } else if (unit > 0) {
            result += " " + number[unit];
        }

        return result.trim();
    }

    while (money > 0) {
        let n = money % 1000;
        if (n > 0) {
            let chunk = readHundreds(n);
            if (i > 0) {
                chunk += " " + unit[i];
            }
            str = chunk + " " + str;
        }
        money = Math.floor(money / 1000);
        i++;
    }

    return str.trim() + " đồng";
};

// Format number add . separator
module.exports.formatNumber = function formatNumber(number) {
    return number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}