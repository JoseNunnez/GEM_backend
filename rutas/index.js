const express = require('express');

const app = express();
app.get("/", (req, res, next) => res.json({message: "API DE CENTROVISION - EXAMENES"}));
app.use(require('./auth'));
app.use(require('./usuario'));
app.use(require('./examen'));
app.use(require('./paciente'));
app.use(require('./files'));
app.use(require('./estadisticas'));
app.use(require('./medico'));
app.use(require('./restoreCEM'));
app.use(require('./informeCem530'));
//app.use(require('./reset-password'));

module.exports = app;