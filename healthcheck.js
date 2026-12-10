// Healthcheck de Docker: cualquier respuesta HTTP (aunque sea 401 por falta de token) indica que la API está viva.
const tls = !!(process.env.GEM_TLS_CERT && process.env.GEM_TLS_KEY);
const cliente = require(tls ? 'https' : 'http');

const req = cliente.get({
    host: '127.0.0.1',
    port: process.env.GEM_PORT,
    path: '/',
    rejectUnauthorized: false, // el certificado está emitido para el nombre público, no para 127.0.0.1
    timeout: 4000
}, () => process.exit(0));
req.on('error', () => process.exit(1));
req.on('timeout', () => { req.destroy(); process.exit(1); });
