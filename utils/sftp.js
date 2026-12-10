// Conexión SFTP por petición. Antes se compartía un único cliente y un objeto de
// configuración global que se mutaba en cada request (condiciones de carrera y
// usuario SFTP "pegado" del último request).

const Client = require('ssh2-sftp-client');

const CONNECT_TIMEOUT_MS = Number(process.env.GEM_SFTP_CONNECT_TIMEOUT_MS) || 20000;
const OP_TIMEOUT_MS = Number(process.env.GEM_SFTP_OP_TIMEOUT_MS) || 120000;

class SftpTimeoutError extends Error {
    constructor(message) {
        super(message);
        this.name = 'SftpTimeoutError';
        this.status = 504;
    }
}

/** Rechaza con SftpTimeoutError si `promise` no termina en `ms`. */
function conTimeout(promise, ms, mensaje) {
    let timer;
    const limite = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new SftpTimeoutError(mensaje)), ms);
    });
    return Promise.race([promise, limite]).finally(() => clearTimeout(timer));
}

/** Timeouts propios o reportados por ssh2 ("Timed out while waiting for handshake", ETIMEDOUT...) */
function esTimeout(err) {
    return err instanceof SftpTimeoutError
        || (err && (err.code === 'ETIMEDOUT' || err.level === 'client-timeout' || /timed?\s?out/i.test(err.message || '')));
}

function configPara(runUsuario) {
    const config = {
        host: process.env.GEM_SFTP_HOST,
        port: process.env.GEM_SFTP_PORT,
        username: process.env.GEM_SFTP_USER,
        password: process.env.GEM_SFTP_PASSWORD,
        readyTimeout: CONNECT_TIMEOUT_MS
    };
    const clientList = process.env.GEM_SFTP_USERS;
    if (runUsuario && clientList && clientList.includes(runUsuario)) {
        config.username = runUsuario;
    }
    return config;
}

/**
 * Abre una conexión SFTP, ejecuta `fn(client)` y siempre cierra la conexión.
 * @param {string} runUsuario RUN del usuario autenticado (req.auth.run)
 * @param {(client: Client) => Promise<any>} fn
 */
async function conSftp(runUsuario, fn) {
    const client = new Client();
    try {
        await conTimeout(client.connect(configPara(runUsuario)), CONNECT_TIMEOUT_MS + 5000,
            'Tiempo de espera agotado al conectar con el servidor de archivos');
        return await conTimeout(fn(client), OP_TIMEOUT_MS,
            'Tiempo de espera agotado en la operación de archivos');
    } finally {
        client.end().catch(() => {});
    }
}

module.exports = { conSftp, SftpTimeoutError, esTimeout };
