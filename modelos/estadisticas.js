const fs = require('fs');
const path = require('path');
const pool = require('../config/mysql-pool').poolAdmin;
const { createObjectCsvWriter } = require('csv-writer');

const TIPO_NOMBRE = ['Socio', 'Mi visión', 'Externo'];

const CSV_REPORTE3_HEADER = [
    { id: 'nombre', title: 'Nombre' },
    { id: 'tipo', title: 'Tipo_medico' },
    { id: 'nExamenes', title: 'nExamenes' },
    { id: 'monto', title: 'monto' },
    { id: 'nPacientes', title: 'nPacientes' },
    { id: 'nParticular', title: 'nParticular' },
    { id: 'montoParticular', title: 'montoParticular' },
    { id: 'nFonasa', title: 'nFonasa' },
    { id: 'montoFonasa', title: 'montoFonasa' },
    { id: 'nOtro', title: 'nOtro' },
    { id: 'montoOtro', title: 'montoOtro' },
    { id: 'nNulo', title: 'nNulo' },
    { id: 'montoNulo', title: 'montoNulo' },
];

const CSV_REPORTE4_HEADER = [
    { id: 'fecha', title: 'Fecha' },
    { id: 'nombre', title: 'Nombre' },
    { id: 'run', title: 'Rut' },
    { id: 'nombre_examen', title: 'Examen' }
];

function assertCallback(callback) {
    if (typeof callback !== 'function') {
        throw new Error('There is not a callback function. Please provide them');
    }
}

function getResultRows(results) {
    return results?.[0] ?? [];
}

function mapReporte3Row(r, useTipoNombre = false) {
    return {
        nombre: `${r.nombre} ${r.apellido_p}`,
        tipo: useTipoNombre ? TIPO_NOMBRE[r.tipo] : r.tipo,
        nExamenes: r.nExamenes,
        monto: r.monto,
        nPacientes: r.nPacientes,
        nParticular: r.nParticular,
        montoParticular: r.montoParticular,
        nFonasa: r.nFonasa,
        montoFonasa: r.montoFonasa,
        nOtro: r.nOtro,
        montoOtro: r.montoOtro,
        nNulo: r.nNulo,
        montoNulo: r.montoNulo,
    };
}

function mapReporte4Row(r, useTipoNombre = false) {
    return {
        fecha: r.fecha,
        nombre: `${r.nombre} ${r.apellido_p} ${r.apellido_m}`,
        run: r.run,
        nombre_examen: r.nombre_examen
    };
}

function buildPeriodDateRanges(periodo) {
    const anio = Number.parseInt(periodo.substring(0, 4), 10);
    const mes = Number.parseInt(periodo.substring(4), 10);
    const pad = (value) => String(value).padStart(2, '0');

    const rangeForMonth = (year, month) => {
        const nextMonth = month === 12 ? 1 : month + 1;
        const nextYear = month === 12 ? year + 1 : year;
        return [
            `${year}-${pad(month)}-01 00:00:00`,
            `${nextYear}-${pad(nextMonth)}-01 00:00:00`,
        ];
    };

    if (mes === 0) {
        return Array.from({ length: 12 }, (_, index) => rangeForMonth(anio, index + 1));
    }

    return [rangeForMonth(anio, mes)];
}

function callProcedure(sql, params, transform, callback) {
    assertCallback(callback);
    pool.query(sql, params, (err, results) => {
        if (err) return callback(err);
        return callback(null, transform(getResultRows(results)));
    });
}

const pad2 = (n) => String(n).padStart(2, '0');
const fechaSql = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:00`;

const claveMes = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
const claveDia = (d) => `${claveMes(d)}-${pad2(d.getDate())}`;
const claveHora = (d) => `${claveDia(d)} ${pad2(d.getHours())}`;

/**
 * Configuración de cada período de la serie por examen:
 *  - formato: DATE_FORMAT de MySQL que define el "balde" de agrupación (debe coincidir con clave()).
 *  - baldes: cantidad de baldes de la ventana (el último es el actual).
 *  - inicio(ahora, k): inicio del balde desplazado k posiciones desde el actual (0 = actual, -1 = anterior, 1 = siguiente).
 *  - clave(fecha): clave del balde, igual a lo que produce DATE_FORMAT(fecha, formato).
 * Ventana actual: [inicio(-(baldes-1)), inicio(1)). Ventana anterior: los `baldes` baldes previos.
 */
const PERIODOS_SERIE = {
    // Últimos 12 meses (incluyendo el actual), por mes
    anio: {
        formato: '%Y-%m', baldes: 12, clave: claveMes,
        inicio: (a, k) => new Date(a.getFullYear(), a.getMonth() + k, 1),
    },
    // Últimos 30 días (incluyendo hoy), por día
    mes: {
        formato: '%Y-%m-%d', baldes: 30, clave: claveDia,
        inicio: (a, k) => new Date(a.getFullYear(), a.getMonth(), a.getDate() + k),
    },
    // Últimos 7 días (incluyendo hoy), por día
    semana: {
        formato: '%Y-%m-%d', baldes: 7, clave: claveDia,
        inicio: (a, k) => new Date(a.getFullYear(), a.getMonth(), a.getDate() + k),
    },
    // Últimas 24 horas (incluyendo la hora actual), por hora
    dia: {
        formato: '%Y-%m-%d %H', baldes: 24, clave: claveHora,
        inicio: (a, k) => new Date(a.getFullYear(), a.getMonth(), a.getDate(), a.getHours() + k),
    },
    // Todo el histórico, por año (sin ventana anterior; los baldes dependen de los datos)
    historico: {
        formato: '%Y', baldes: null, clave: (d) => String(d.getFullYear()),
        inicio: (a, k) => new Date(a.getFullYear() + k, 0, 1),
    },
};

/** Calcula las ventanas (actual y anterior) y las claves de los baldes de un período. */
function ventanasPeriodo(cfg, ahora) {
    const hasta = cfg.inicio(ahora, 1);
    if (!cfg.baldes) {
        return { desde: null, hasta, desdeAnterior: null, claves: null };
    }
    const claves = Array.from({ length: cfg.baldes }, (_, i) => cfg.clave(cfg.inicio(ahora, i - cfg.baldes + 1)));
    return {
        desde: cfg.inicio(ahora, -(cfg.baldes - 1)),
        hasta,
        desdeAnterior: cfg.inicio(ahora, -(2 * cfg.baldes - 1)),
        claves,
    };
}

const variacion = (actual, anterior) => (anterior > 0 ? (actual - anterior) / anterior : null);

class Estadisticas {

    static PERIODOS_SERIE = Object.keys(PERIODOS_SERIE);

    /**
     * Tipos de examen registrados (nombre_examen distintos) con su cantidad histórica,
     * para poblar el selector de la vista de estadísticas.
     */
    static getTiposExamen(callback) {
        assertCallback(callback);
        pool.query(
            `SELECT nombre_examen, COUNT(*) AS cantidad
               FROM examen
              WHERE nombre_examen IS NOT NULL AND nombre_examen <> ''
              GROUP BY nombre_examen
              ORDER BY cantidad DESC, nombre_examen ASC`,
            [],
            (err, rows) => {
                if (err) return callback(err);
                return callback(null, rows.map((r) => ({ nombre: r.nombre_examen, cantidad: Number(r.cantidad) })));
            },
        );
    }

    /**
     * Serie temporal de exámenes y pacientes para un tipo de examen (o todos) en un período,
     * con el resumen de la ventana y la comparación contra la ventana anterior de igual largo.
     * Los baldes sin exámenes vienen en 0 y la serie está ordenada cronológicamente.
     * @param {string|null} examen nombre_examen; null/'' = todos los exámenes
     * @param {'anio'|'mes'|'semana'|'dia'|'historico'} periodo
     * @param {*} callback (err, {
     *   examen, periodo,
     *   total,                // exámenes en la ventana
     *   pacientes,            // pacientes distintos atendidos en la ventana
     *   pacientesNuevos,      // pacientes cuyo primer examen (de este tipo, o cualquiera si es "todos") cae en la ventana
     *   anterior: { total, pacientes } | null,   // ventana previa equivalente, cortada al mismo tiempo transcurrido (null en histórico)
     *   variacion: { total, pacientes } | null,  // (actual - anterior) / anterior; null si no hay base
     *   serie: [{ clave, cantidad, pacientes }]
     * })
     */
    static getSerieExamen(examen, periodo, callback) {
        assertCallback(callback);
        const cfg = PERIODOS_SERIE[periodo];
        if (!cfg) {
            return callback({ code: 400, message: 'Período inválido' });
        }

        const ahora = new Date();
        const { desde, hasta, desdeAnterior, claves } = ventanasPeriodo(cfg, ahora);
        const fDesde = desde && fechaSql(desde);
        const fHasta = fechaSql(hasta);
        const fDesdeAnt = desdeAnterior && fechaSql(desdeAnterior);
        // La ventana actual termina "ahora" (su último balde está incompleto), así que la anterior
        // se corta tras el mismo tiempo transcurrido para comparar períodos equivalentes.
        // (acotada a `desde` para que nunca se solape con la ventana actual, p. ej. años bisiestos)
        const fHastaAnt = desdeAnterior && fechaSql(new Date(Math.min(desdeAnterior.getTime() + (ahora - desde), desde.getTime())));

        const filtroExamen = examen ? 'nombre_examen = ? AND ' : '';
        const pExamen = examen ? [examen] : [];
        const db = pool.promise();

        // 1) Serie por balde (exámenes y pacientes distintos por balde)
        const qSerie = db.query(
            `SELECT DATE_FORMAT(fecha, ?) AS clave, COUNT(*) AS cantidad, COUNT(DISTINCT ref_paciente) AS pacientes
               FROM examen
              WHERE ${filtroExamen} fecha < ? ${fDesde ? 'AND fecha >= ?' : ''}
              GROUP BY clave`,
            [cfg.formato, ...pExamen, fHasta, ...(fDesde ? [fDesde] : [])],
        );

        // 2) Totales de la ventana actual y de la anterior (pacientes distintos no se pueden sumar por balde)
        const qTotales = fDesde
            ? db.query(
                `SELECT COALESCE(SUM(fecha >= ?), 0) AS total,
                        COUNT(DISTINCT CASE WHEN fecha >= ? THEN ref_paciente END) AS pacientes,
                        COALESCE(SUM(fecha < ?), 0) AS totalAnterior,
                        COUNT(DISTINCT CASE WHEN fecha < ? THEN ref_paciente END) AS pacientesAnterior
                   FROM examen
                  WHERE ${filtroExamen} fecha >= ? AND fecha < ? AND (fecha >= ? OR fecha < ?)`,
                [fDesde, fDesde, fHastaAnt, fHastaAnt, ...pExamen, fDesdeAnt, fHasta, fDesde, fHastaAnt],
            )
            : db.query(
                `SELECT COUNT(*) AS total, COUNT(DISTINCT ref_paciente) AS pacientes
                   FROM examen
                  WHERE ${filtroExamen} fecha < ?`,
                [...pExamen, fHasta],
            );

        // 3) Pacientes nuevos: primer examen (del tipo seleccionado) dentro de la ventana.
        //    En el histórico todos son "nuevos", así que no se consulta.
        const qNuevos = fDesde
            ? db.query(
                `SELECT COUNT(*) AS nuevos
                   FROM (SELECT MIN(fecha) AS primera
                           FROM examen
                          WHERE ${filtroExamen} ref_paciente IS NOT NULL
                          GROUP BY ref_paciente) p
                  WHERE p.primera >= ? AND p.primera < ?`,
                [...pExamen, fDesde, fHasta],
            )
            : null;

        Promise.all([qSerie, qTotales, qNuevos])
            .then(([[filasSerie], [[tot]], nuevosRes]) => {
                const filas = filasSerie.filter((r) => r.clave != null);
                const porClave = new Map(filas.map((r) => [r.clave, r]));

                let listaClaves = claves;
                if (!listaClaves) {
                    // Histórico: desde el primer año con datos hasta el actual, sin huecos
                    if (filas.length === 0) {
                        listaClaves = [];
                    } else {
                        const primero = Math.min(...filas.map((f) => Number(f.clave)));
                        const ultimo = ahora.getFullYear();
                        listaClaves = Array.from({ length: Math.max(ultimo - primero + 1, 0) }, (_, i) => String(primero + i));
                    }
                }

                const serie = listaClaves.map((clave) => {
                    const f = porClave.get(clave);
                    return { clave, cantidad: Number(f?.cantidad ?? 0), pacientes: Number(f?.pacientes ?? 0) };
                });

                const total = Number(tot?.total ?? 0);
                const pacientes = Number(tot?.pacientes ?? 0);
                const anterior = fDesde
                    ? { total: Number(tot?.totalAnterior ?? 0), pacientes: Number(tot?.pacientesAnterior ?? 0) }
                    : null;

                return callback(null, {
                    examen: examen || null,
                    periodo,
                    total,
                    pacientes,
                    pacientesNuevos: nuevosRes ? Number(nuevosRes[0][0]?.nuevos ?? 0) : pacientes,
                    anterior,
                    variacion: anterior
                        ? { total: variacion(total, anterior.total), pacientes: variacion(pacientes, anterior.pacientes) }
                        : null,
                    serie,
                });
            })
            .catch(callback);
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesMaquinaTotal(maquina, callback) {
        callProcedure(
            'CALL get_examenes_total_maquina(?)',
            [maquina],
            (rows) => rows.map((res) => ({ cantidad: res.cantidad, año: res.año })),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesMaquinaUltimoAño(maquina, callback) {
        callProcedure(
            'CALL get_examenes_ultimo_año_maquina(?)',
            [maquina],
            (rows) => rows.map((res) => ({ cantidad: res.cantidad, fecha: res.fecha })),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesMaquinaUltimoMes(maquina, callback) {
        callProcedure(
            'CALL get_examenes_ultimo_mes_maquina(?)',
            [maquina],
            (rows) => rows.map((res) => ({ cantidad: res.cantidad, fecha: res.fecha })),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesMaquinaUltimaSemana(maquina, callback) {
        callProcedure(
            'CALL get_examenes_ultima_semana_maquina(?)',
            [maquina],
            (rows) => rows.map((res) => ({ cantidad: res.cantidad, fecha: res.fecha })),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesMaquinaUltimoDia(maquina, callback) {
        callProcedure(
            'CALL get_examenes_ultimo_dia_maquina(?)',
            [maquina],
            (rows) => rows.map((res) => ({ cantidad: res.cantidad, hora: res.hora })),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesTotal(callback) {
        callProcedure(
            'CALL get_examenes_total()',
            [],
            (rows) => ({ cantidad: rows[0]?.cantidad }),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesTotalAnio(callback) {
        callProcedure(
            'CALL get_examenes_ultimo_año()',
            [],
            (rows) => ({ cantidad: rows[0]?.cantidad }),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesTotalMes(callback) {
        callProcedure(
            'CALL get_examenes_ultimo_mes()',
            [],
            (rows) => ({ cantidad: rows[0]?.cantidad }),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesTotalSemana(callback) {
        callProcedure(
            'CALL get_examenes_ultima_semana()',
            [],
            (rows) => ({ cantidad: rows[0]?.cantidad }),
            callback,
        );
    }

    // Usado para el apartado de estadisticas: YA NO USADO
    static getExamenesTotalDia(callback) {
        callProcedure(
            'CALL get_examenes_ultimo_dia()',
            [],
            (rows) => ({ cantidad: rows[0]?.cantidad }),
            callback,
        );
    }

    // SECCION DE REPORTES
    /**
     * Obtiene los datos para el reporte nro 1. El cual lleva la contabilidad de exámenes y monto por fecha
     * @param {*} fecha1 fecha de inicio
     * @param {*} fecha2 fecha de termino
     * @param {*} callback
     */
    static getDatosReporte1(fecha1, fecha2, callback) {
        callProcedure(
            'CALL datos_reporte1(?,?)',
            [fecha1, fecha2],
            (rows) => rows.map((r) => ({
                tipo: r.tipo,
                monto: r.monto,
                cantidad: r.cantidad,
                pacientes: r.pacientes,
            })),
            callback,
        );
    }

    /**
     * Obtiene los datos para el segundo reporte, que dice relación con el ranking de exámenes (cantidad y monto)
     * @param {*} fecha1 fecha de inicio
     * @param {*} fecha2 fecha de termino
     * @param {*} callback
     */
    static getDatosReporte2(fecha1, fecha2, callback) {
        callProcedure(
            'CALL datos_reporte2(?,?)',
            [fecha1, fecha2],
            (rows) => rows.map((r, index) => ({
                nro: index + 1,
                examen: r.examen,
                cantidad: r.cantidad,
                monto: r.monto,
            })),
            callback,
        );
    }

    /**
     * Obtiene los datos para el reporte 3, que dice relación con la obtención de la cantidad de examenes y montos
     * asociados a cada médico registrado
     * @param {*} fecha1 fecha inicio
     * @param {*} fecha2 fecha termino
     * @param {*} callback
     */
    static getDatosReporte3(fecha1, fecha2, callback) {
        callProcedure(
            'CALL datos_reporte3(?,?)',
            [fecha1, fecha2],
            (rows) => rows.map((r) => mapReporte3Row(r)),
            callback,
        );
    }

    /**
     * Obtiene los datos para el reporte nro 4, que dice relacion con el ranking de exámenes desarrollado por tecnólogos
     * @param {*} fecha1 fecha inicio
     * @param {*} fecha2 fecha termino
     * @param {*} callback
     */
    static getDatosReporte4(fecha1, fecha2, callback) {
        callProcedure(
            'CALL datos_reporte4(?,?)',
            [fecha1, fecha2],
            (rows) => rows.map((r, index) => ({
                nro: index + 1,
                nombre: r.run != null
                    ? `${r.nombre} ${r.apellido_p} ${r.apellido_m}`
                    : 'Sin registro',
                run: r.run,
                cantidad: r.cantidad,
                pacientes: r.pacientes,
            })),
            callback,
        );
    }

    /**
     * Obtiene el detalle de cantidad y monto por cada examen, segun el criterio del tipo de médico (mivision, externo, socio, null)
     * @param {*} fecha1
     * @param {*} fecha2
     * @param {*} tipo
     * @param {*} callback
     */
    static getDatosTipo(fecha1, fecha2, tipo, callback) {
        callProcedure(
            'CALL get_datos_tipo(?,?,?)',
            [fecha1, fecha2, tipo === null ? 'null' : tipo],
            (rows) => rows.map((r) => ({
                tipo: r.tipo,
                monto: r.monto,
                cantidad: r.cantidad,
                pacientes: r.pacientes,
                bonificacion: r.bonificacion,
            })),
            callback,
        );
    }

    /**
     * Obtiene el detalle de la cantidad de examenes desarrollado por cada tecnologo, es decir, el listado de exámenes
     * @param {*} fecha1 fecha inicio
     * @param {*} fecha2 fecha termino
     * @param {*} tecnologo RUN del tecnologo
     * @param {*} callback
     */
    static getExamenesTecnologo(fecha1, fecha2, tecnologo, callback) {
        callProcedure(
            'CALL examenes_por_tecnologo(?,?,?)',
            [fecha1, fecha2, tecnologo],
            (rows) => rows.map((r) => ({
                nombreExamen: r.nombre_examen,
                cantidad: r.cantidad,
            })),
            callback,
        );
    }

    static getExamenesPorPeriodo(periodo, callback) {
        try {
            assertCallback(callback);
            const dateRanges = buildPeriodDateRanges(String(periodo));
            const isFull = dateRanges.length > 1;

            if (isFull) {
                fs.mkdirSync('./zip', { recursive: true });
            }

            let pending = dateRanges.length;
            let finished = false;

            const finish = (err, result) => {
                if (finished) return;
                if (err) {
                    finished = true;
                    return callback(err);
                }

                pending -= 1;
                if (pending === 0) {
                    finished = true;
                    callback(null, result ?? true);
                }
            };

            dateRanges.forEach(([fechaInicio, fechaFin]) => {
                pool.query('CALL datos_reporte3(?,?)', [fechaInicio, fechaFin], (err, results) => {
                    if (finished) return;
                    if (err) return finish(err);

                    const reporte3 = getResultRows(results).map((r) => mapReporte3Row(r, true));

                    if (reporte3.length === 0) {
                        if (!isFull) {
                            finished = true;
                            return callback(null, reporte3);
                        }
                        return finish(null);
                    }

                    const [year, monthStr] = fechaInicio.split('-');
                    const month = parseInt(monthStr, 10);
                    const fileName = `file_${year}${month}.csv`;
                    const filePath = path.join(isFull ? './zip' : './', fileName);

                    const csvWriter = createObjectCsvWriter({
                        path: filePath,
                        header: CSV_REPORTE3_HEADER,
                        fieldDelimiter: ';',
                        encoding: 'ascii',
                    });

                    const writePromise = csvWriter.writeRecords(reporte3);

                    if (isFull) {
                        writePromise
                            .then(() => finish(null))
                            .catch((writeErr) => finish(writeErr));
                    } else {
                        callback(null, writePromise);
                    }
                });
            });
        } catch (error) {
            callback(error);
        }
    }

    static getExamenesPacientesPorPeriodo(periodo, callback) {
        try {
            assertCallback(callback);
            const dateRanges = buildPeriodDateRanges(String(periodo));

            let pending = dateRanges.length;
            let finished = false;

            const finish = (err, result) => {
                if (finished) return;
                if (err) {
                    finished = true;
                    return callback(err);
                }

                pending -= 1;
                if (pending === 0) {
                    finished = true;
                    callback(null, result ?? true);
                }
            };

            dateRanges.forEach(([fechaInicio, fechaFin]) => {
                pool.query('CALL datos_reporte_paciente(?,?)', [fechaInicio, fechaFin], (err, results) => {
                    if (finished) return;
                    if (err) return finish(err);

                    const reporte4 = getResultRows(results).map((r) => mapReporte4Row(r, true));

                    if (reporte4.length === 0) {
                        return finish(null);
                    }

                    const [year, monthStr] = fechaInicio.split('-');
                    const month = parseInt(monthStr, 10);
                    const fileName = `filePaciente_${year}${month}.csv`;
                    const filePath = path.join('./', fileName);

                    const csvWriter = createObjectCsvWriter({
                        path: filePath,
                        header: CSV_REPORTE4_HEADER,
                        fieldDelimiter: ';',
                        encoding: 'ascii',
                    });

                    const writePromise = csvWriter.writeRecords(reporte4);


                    callback(null, writePromise);
                    
                });
            });
        } catch (error) {
            callback(error);
        }
    }
}

module.exports = Estadisticas;
