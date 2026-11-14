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

class Estadisticas {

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
