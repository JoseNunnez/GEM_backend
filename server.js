require('./config/config');
require('./config/passport');
var cleanup = require('./cleanup').Cleanup(cleanup);
const mysql = require('./config/mysql-pool');
const express = require('express');
var { expressjwt: jwt } = require("express-jwt");
const app = express();
var cors = require('cors')

var corsOptions = {
  origin: '*',
  optionsSuccessStatus: 200 // some legacy browsers (IE11, various SmartTVs) choke on 204
}

app.use(cors(corsOptions))

// parse application/x-www-form-urlencoded
app.use(express.urlencoded({
  extended: true
}))

app.use(jwt({secret: process.env.GEM_JWT_SECRET, algorithms: ['HS256']}).unless({path: ["/login", "/inicio/upload", "/getCipherRun","/getExamenesPaciente"]}));

// parse application/json
app.use(express.json());

// Express 5 deja req.body como undefined cuando no hay cuerpo (ej. GET);
// se mantiene el comportamiento de Express 4 (objeto vacío) para las rutas existentes.
app.use((req, res, next) => {
  if (req.body === undefined) req.body = {};
  next();
});

// Configuración global de rutas
app.use(require('./rutas/index'));

app.use((err, req, res, next) =>{
  if (!err.sql){
    return res.status(400).json(err);
  }
  next();
  return res.status(400).json({code: 500, message:"Hubo un error al ejecutar la accion deseada"});
})

app.listen(process.env.GEM_PORT, "0.0.0.0", () => {
  console.log('Escuchando puerto: ', process.env.GEM_PORT);
});


mysql.poolAdmin.on('acquire', function (connection) {
  console.log('Connection %d acquired', connection.threadId);
});

function cleanup() {
  console.log("Clean pool of connections");
  mysql.poolAdmin.end();
}