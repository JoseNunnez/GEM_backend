const pool = require('../config/mysql-pool').poolAdmin;

/** Zonas paracentrales del informe (la central es la densidad celular CD). */
const ZONAS = ['0', '45', '90', '135', '180', '225', '270', '315'];

/** Parámetros por ojo con su rango válido (enteros). */
const PARAMETROS = {
    NUM: [1, 2000],     // número de células
    MIN: [1, 5000],     // tamaño mínimo (µm²)
    MAX: [1, 10000],    // tamaño máximo (µm²)
    AVG: [1, 5000],     // tamaño promedio (µm²)
    SD: [0, 5000],      // desviación estándar del área (µm²)
    CV: [0, 100],       // coeficiente de variación (%)
    CD: [100, 5000],    // densidad celular (cél/mm²)
    HEX: [0, 100],      // hexagonalidad (%)
    CT: [200, 1200]     // grosor corneal (µm)
};
const RANGO_ZONA = [100, 5000];

/** Análisis en el total de la zona paracentral (suma de las 8 zonas). */
const PARAMETROS_PARACENTRAL = {
    NUM: [1, 20000],    // número de células
    CD: [100, 5000],    // densidad celular (cél/mm²)
    CV: [0, 100],       // coeficiente de variación (%)
    HEX: [0, 100]       // hexagonalidad (%)
};

function errorValidacion(mensaje) {
    const e = new Error(mensaje);
    e.status = 400;
    return e;
}

function entero(valor, [min, max], campo) {
    const n = typeof valor === 'string' && valor.trim() !== '' ? Number(valor) : valor;
    if (!Number.isInteger(n) || n < min || n > max) {
        throw errorValidacion(`${campo}: debe ser un número entero entre ${min} y ${max}`);
    }
    return n;
}

function validarOjo(ojo, nombre, conParacentral) {
    if (ojo === null || ojo === undefined) return null;   // ojo no examinado
    if (typeof ojo !== 'object') throw errorValidacion(`${nombre}: formato inválido`);
    const r = {};
    for (const [k, rango] of Object.entries(PARAMETROS)) r[k] = entero(ojo[k], rango, `${nombre} ${k}`);
    if (r.MIN > r.AVG || r.AVG > r.MAX) {
        throw errorValidacion(`${nombre}: debe cumplirse MIN ≤ AVG ≤ MAX`);
    }
    const zonas = ojo.zonas || {};
    r.zonas = {};
    for (const z of ZONAS) r.zonas[z] = entero(zonas[z], RANGO_ZONA, `${nombre} zona ${z}°`);
    r.paracentral = null;
    if (conParacentral) {
        const p = ojo.paracentral || {};
        r.paracentral = {};
        for (const [k, rango] of Object.entries(PARAMETROS_PARACENTRAL)) {
            r.paracentral[k] = entero(p[k], rango, `${nombre} paracentral ${k}`);
        }
    }
    return r;
}

/**
 * Valida y normaliza los datos del informe (lanza status 400 con el motivo).
 * @returns {{fechaInforme: string, incluirImagenes: boolean, incluirParacentral: boolean,
 *            ojos: {OD: object|null, OI: object|null}}}
 */
function validarDatos(body) {
    if (!body || typeof body !== 'object') throw errorValidacion('Datos del informe inválidos');
    const fecha = String(body.fechaInforme || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || isNaN(Date.parse(fecha))) {
        throw errorValidacion('fechaInforme debe tener formato YYYY-MM-DD');
    }
    const ojos = body.ojos || {};
    for (const op of ['incluirImagenes', 'incluirParacentral']) {
        if (body[op] !== undefined && typeof body[op] !== 'boolean') {
            throw errorValidacion(`${op} debe ser verdadero o falso`);
        }
    }
    // Por defecto se incluyen ambas secciones
    const incluirParacentral = body.incluirParacentral !== false;
    const datos = {
        fechaInforme: fecha,
        incluirImagenes: body.incluirImagenes !== false,
        incluirParacentral,
        ojos: {
            OD: validarOjo(ojos.OD, 'Ojo derecho', incluirParacentral),
            OI: validarOjo(ojos.OI, 'Ojo izquierdo', incluirParacentral)
        }
    };
    if (!datos.ojos.OD && !datos.ojos.OI) throw errorValidacion('Debe informar al menos un ojo');
    return datos;
}

class InformeCem530 {
    /** @returns {Promise<{datos: object, actualizado_por: string, actualizado_en: Date}|null>} */
    static async obtener(examenId) {
        const [rows] = await pool.promise().query(
            'SELECT datos, actualizado_por, actualizado_en FROM informe_cem530 WHERE examen_id = ?', [examenId]);
        if (rows.length === 0) return null;
        const r = rows[0];
        return {
            datos: typeof r.datos === 'string' ? JSON.parse(r.datos) : r.datos,
            actualizado_por: r.actualizado_por,
            actualizado_en: r.actualizado_en
        };
    }

    static async guardar(examenId, datos, runUsuario) {
        await pool.promise().query(
            `INSERT INTO informe_cem530 (examen_id, datos, actualizado_por) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE datos = VALUES(datos), actualizado_por = VALUES(actualizado_por)`,
            [examenId, JSON.stringify(datos), runUsuario]);
    }
}

module.exports = { InformeCem530, validarDatos, ZONAS, PARAMETROS, PARAMETROS_PARACENTRAL };
