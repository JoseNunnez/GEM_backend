require('./config/config');
require('./config/passport');
var cleanup = require('./cleanup').Cleanup(cleanup);
const mysql = require('./config/mysql-pool');
const express = require('express');
const fs = require('fs');
const http = require('http');
const https = require('https');
var { expressjwt: jwt } = require("express-jwt");
const { exigirCambioContrasenia, rateLimit } = require('./middlewares/auth');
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

// Límite de intentos de login por IP + RUN
app.use('/login', rateLimit({
  ventanaMs: 15 * 60 * 1000,
  max: 10,
  clave: (req) => req.ip + '|' + ((req.body && req.body.run) || '')
}));

app.use(jwt({secret: process.env.GEM_JWT_SECRET, algorithms: ['HS256']}).unless({path: ["/login", "/inicio/upload", "/getCipherRun","/getExamenesPaciente"]}));

// Usuarios con contraseña temporal solo pueden cambiarla
app.use(exigirCambioContrasenia);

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

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  // Token ausente, inválido o vencido (express-jwt)
  if (err.name === 'UnauthorizedError') {
    // credentials_required = no llegó el header; invalid_token + "jwt expired" / "invalid signature" / "jwt malformed"
    console.warn('401 %s %s: %s (%s)', req.method, req.originalUrl, err.code, err.inner ? err.inner.message : err.message);
    return res.status(401).json({ code: 401, message: 'Token inválido o vencido' });
  }
  if (err.sql) {
    console.error(err);
    return res.status(500).json({ code: 500, message: "Hubo un error al ejecutar la accion deseada" });
  }
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 400;
  if (err instanceof Error) {
    if (status >= 500) console.error(err);
    return res.status(status).json({ code: err.code || status, message: err.message });
  }
  return res.status(status).json(err);
})

// HTTPS si se configuran certificado y llave; HTTP solo como respaldo (ej. detrás de un proxy TLS)
let server;
if (process.env.GEM_TLS_CERT && process.env.GEM_TLS_KEY) {
  server = https.createServer({
    cert: fs.readFileSync(process.env.GEM_TLS_CERT),
    key: fs.readFileSync(process.env.GEM_TLS_KEY)
  }, app);
} else {
  console.warn('ADVERTENCIA: GEM_TLS_CERT/GEM_TLS_KEY no definidos, la API se sirve por HTTP sin cifrar.');
  server = http.createServer(app);
}

server.listen(process.env.GEM_PORT, "0.0.0.0", () => {
  console.log('Escuchando puerto: ', process.env.GEM_PORT, server instanceof https.Server ? '(HTTPS)' : '(HTTP)');
});


mysql.poolAdmin.on('acquire', function (connection) {
  console.log('Connection %d acquired', connection.threadId);
});

function cleanup() {
  console.log("Clean pool of connections");
  mysql.poolAdmin.end();
}
