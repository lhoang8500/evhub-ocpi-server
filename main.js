
/**
 * MIT License
 * Copyright (c) 2026 lhoang8500
 * 
 * EVHUB OCPI Hub Server
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
Toan bo quyen so huu tri tue thuoc ve cong ty TNHH Cong nghe va Truyen thong MDC Viet Nam

Viec sao chep, su dung ma khong co su cho phep bang van ban cua cong ty la viec vi pham luat so huu tri tue cua Viet Nam
Unauthorized distribution without prior written by MDC MEDIA CO.,LTD is violating copyright law in Viet Nam

*/

const dotenv = require('dotenv')
dotenv.config()
const dayjs = require('dayjs');
const express = require("express");
const multer = require('multer')


const cors = require('cors');
const fs = require('fs');
const path = require('path');
const {now} = require('./utils/utils')
const morgan = require('morgan')
const cluster = require('cluster');
const cron = require("./services/cron");

let totalCPUs = require('os').cpus().length;
var log = console.log;
console.log = function(){
    log.apply(console, [dayjs().format("YYYY-MM-DD HH:mm:ss - ") + arguments[0]].concat(Array.prototype.slice.call(arguments, 1)));        
}
var error = console.error;
console.error = function(){
    error.apply(console, [dayjs().format("YYYY-MM-DD HH:mm:ss - ") + arguments[0]].concat(Array.prototype.slice.call(arguments, 1)));        
}
// DEBUG
if (process.env.DEBUG) totalCPUs = 1;


if (cluster.isMaster) {
	console.log(`[MAIN] MDC OCPI Application Server V1.00`);
	console.log(`[MAIN] Number of CPUs is ${totalCPUs}`);
	// eslint-disable-next-line no-undef
	console.log(`[MAIN] Master process is ${process.pid}`);
	// Fork workers.
	let workers = [];
	for (let i = 0; i < totalCPUs; i++) {
		let fork = cluster.fork();
		workers.push(fork);
		/* fire message to all processes */
		fork.on('message', event =>
			workers.forEach(worker =>
				// eslint-disable-next-line @typescript-eslint/no-empty-function
				worker.send(event, undefined, undefined, e => {}),
			),
		);
	}

	cluster.on('exit', (worker, code, signal) => {
		console.error(`[WORKER] ${worker.process.pid} died. Forking another process in 3 seconds...`,
		);
		setTimeout(() => {
			cluster.fork();
		}, 3000);
	});
}
else {
	const app = express();
	
	app.set('trust proxy', true);
	morgan.token('date', (req, res) => {
	    return dayjs().format('YYYY-MM-DD HH:mm:ss');
	});
	app.use(morgan('[:date[clf]] [HTTP ] :remote-addr ":method :url HTTP/:http-version" :status :res[content-length] :response-time ms'))
	// parse requests of content-type - application/json
	app.use(express.json({
		limit:'32mb'
	}));
	
	app.use(cors());
	// parse requests of content-type - application/x-www-form-urlencoded
	app.use(express.urlencoded({ extended: true }));
	
	const {logRequestToFile,logResBody } = require('./middlewares/log');

	
	app.use(logResBody);
	// const db = require('./models');
	
	
	
	const PORT = process.env.API_PORT || 8080;
	
	// Load routes
	const userRoutes = require("./routes/user.route");
	app.use('/api/v1/user', userRoutes);
	
	// OCPI routes
	require("./routes/ocpi/version.route")(app);
	require("./routes/ocpi/credential.route")(app);
	require("./routes/ocpi/locations.route")(app);
	
	// OCPI Tariffs Module
	require("./routes/ocpi/tariffs.route")(app);
	
	// OCPI Sessions Module
	const sessionsRoutes = require("./routes/ocpi/sessions.route");
	app.use('/ocpi/2.2.1/sessions', sessionsRoutes);
	
	// OCPI CDRs Module
	const cdrsRoutes = require("./routes/ocpi/cdrs.route");
	app.use('/ocpi/2.2.1/cdrs', cdrsRoutes);
	
	// OCPI Commands Module (Hub sends commands to CPO)
	const commandsRoutes = require("./routes/ocpi/commands.route");
	app.use('/api/v1/commands', commandsRoutes); // Internal Hub API
	
	// OCPI Commands Callback (CPO sends results back to Hub)
	const commandCallbackRoutes = require("./routes/ocpi/command-callback.route");
	app.use('/ocpi/2.2.1/commands', commandCallbackRoutes); // OCPI callback endpoint
	
	// QR Resolution API (Internal Hub API)
	const qrRoutes = require("./routes/qr.route");
	app.use('/api/v1/qr', qrRoutes);
	
	// CPO Management API (Internal Hub Admin API)
	const cpoRoutes = require("./routes/cpo.route");
	app.use('/api/v1/cpo', cpoRoutes);
	
	// 404 handler
	const errorHandler = require('./middlewares/error.handler');
	app.use(errorHandler.notFoundHandler);
	
	// Error handler
	app.use(errorHandler);
	
	app.listen(PORT, () => {
		console.log(`[HTTP] EVHUB OCPI Server worker process ${process.pid} is running on port ${PORT}.`);
        
	});
	cron.setupCronJobs();
	
}

