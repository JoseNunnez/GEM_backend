const fs = require('fs');

/** Registro de auditoría en Logs<mes>.txt (mismo formato que antes). */
function logAccion(req, accion, detalle) {
    const run = req.auth ? req.auth.run : '-';
    const text = "[" + (new Date()).toLocaleString() + "][" + run + "][" + accion + "][" + detalle + "]\n";
    try {
        fs.appendFileSync('Logs' + new Date().toLocaleString('default', { month: 'long' }) + '.txt', text);
    } catch (e) {
        console.error('No se pudo escribir el log de auditoría:', e.message);
    }
}

module.exports = { logAccion };
