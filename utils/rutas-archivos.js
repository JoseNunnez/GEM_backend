// Validación de rutas de archivo recibidas desde el cliente (prevención de path traversal).
//
// Las rutas de exámenes tienen la forma /sys/{RUN}/{maquina}/{AAAAMMDD}[/subcarpeta][/archivo]
// y son relativas a la raíz de archivos (SFTP: raíz del usuario; local: GEM_EXAMENES_DIR).
// En BD existen rutas con doble barra (/sys/1-9/CX1/20240101//Retinografía), que se normalizan.

const path = require('path');

const RAIZ_VIRTUAL = '/sys';

class RutaInvalidaError extends Error {
    constructor(message = 'Ruta inválida') {
        super(message);
        this.status = 400;
        this.code = 400;
    }
}

/**
 * Normaliza una ruta del cliente y verifica que quede dentro de /sys.
 * Devuelve la ruta normalizada en formato POSIX (ej. /sys/1-9/CX1/20240101/Retinografía).
 */
function normalizarRuta(ruta) {
    if (typeof ruta !== 'string' || ruta.length === 0 || ruta.length > 1024) {
        throw new RutaInvalidaError();
    }
    // Bytes nulos y barras invertidas (separador en Windows) no son válidos
    if (ruta.includes('\0') || ruta.includes('\\')) {
        throw new RutaInvalidaError();
    }
    // Ninguna ruta legítima usa segmentos '.' o '..'
    if (ruta.split('/').some(s => s === '.' || s === '..')) {
        throw new RutaInvalidaError();
    }
    const normalizada = path.posix.resolve('/', '.' + (ruta.startsWith('/') ? ruta : '/' + ruta));
    if (!normalizada.startsWith(RAIZ_VIRTUAL + '/')) {
        throw new RutaInvalidaError();
    }
    return normalizada;
}

/**
 * Resuelve una ruta del cliente contra una carpeta local (ej. GEM_EXAMENES_DIR)
 * y verifica que el resultado quede dentro de ella.
 */
function resolverRutaLocal(raiz, ruta) {
    const normalizada = normalizarRuta(ruta);
    const raizAbs = path.resolve(raiz);
    const resuelta = path.resolve(raizAbs, '.' + normalizada);
    if (resuelta !== raizAbs && !resuelta.startsWith(raizAbs + path.sep)) {
        throw new RutaInvalidaError();
    }
    return resuelta;
}

/**
 * Valida un segmento individual de ruta (RUN, máquina, fecha, nombre de archivo).
 */
function validarSegmento(segmento) {
    if (typeof segmento !== 'string' || segmento.length === 0 || segmento.length > 255
        || segmento === '.' || segmento === '..'
        || /[\/\\\0]/.test(segmento)) {
        throw new RutaInvalidaError();
    }
    return segmento;
}

/** true si `ruta` es igual a `base` o está dentro de ella (ambas normalizadas). */
function estaDentroDe(ruta, base) {
    return ruta === base || ruta.startsWith(base + '/');
}

module.exports = {
    RutaInvalidaError,
    normalizarRuta,
    resolverRutaLocal,
    validarSegmento,
    estaDentroDe
};
