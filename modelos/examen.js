const pool = require('../config/mysql-pool').poolAdmin;

class Examen {

    constructor(id, maquina, nombre_examen, ref_paciente, fecha, path) {
        this.id = id;
        this.maquina = maquina;
        this.ref_paciente = ref_paciente;
        this.nombre_examen = nombre_examen;
        this.fecha = fecha;
        this.path = path;
    }

    /**
     * Obtiene la info desde el procedimiento almacenado de últimos exámenes. Permite mostrar los últimos exámenes segun el criterio de busqueda
     * @param {*} type tipo de búsqueda, puede ser 0 -> todos, 1 -> con datos parciales, 2 -> sin datos
     * @param {*} callback 
     */
    static getUltimosExamenes(type,callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL ultimos_examenes(?)`,[type], function (err, results, fields) {
            if (err) {
                console.log(err);
                return callback(err);
            }

            let examenes = [];
            let res = results[0];

            for (const ex of res) {
                examenes.push({
                    id: ex.id,
                    maquina: ex.maquina,
                    nombre_examen: ex.nombre_examen,
                    ref_paciente: ex.ref_paciente,
                    ref_tecnologo: ex.ref_tecnologo,
                    ref_medico: ex.ref_medico,
                    valor: ex.valor,
                    tipo_pago: ex.tipo_pago,
                    nota: ex.nota,
                    nombreTec: ex.nombreTec,
                    apellidoPTec: ex.apellidoPTec,
                    apellidoMTec: ex.apellidoMTec,
                    nombre: ex.nombre,
                    apellido_p: ex.apellido_p,
                    apellido_m: ex.apellido_m,
                    fecha: ex.fecha,
                    path: ex.path,
                    observacion: ex.observacion,
                    bonificacion: ex.bonificacion
                });
            }
            return callback(null, examenes);
        });
    }

    /**
     * Obtiene toda la información relevante de un examen
     * @param {*} id ID del exámen a obtener
     * @param {*} callback 
     */
    static getExamenFull(id,callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL get_examen_full(?)`,[id], function (err, results, fields) {
            if (err) {
                console.log(err);
                return callback(err);
            }
            let ex = results[0][0];

            let result = {
                id: ex.id,
                maquina: ex.maquina,
                nombre_examen: ex.nombre_examen,
                ref_paciente: ex.ref_paciente,
                ref_tecnologo: ex.ref_tecnologo,
                ref_medico: ex.ref_medico,
                valor: ex.valor,
                tipo_pago: ex.tipo_pago,
                nota: ex.nota,
                nombreTec: ex.nombreTec,
                apellidoPTec: ex.apellidoPTec,
                apellidoMTec: ex.apellidoMTec,
                nombre: ex.nombre,
                apellido_p: ex.apellido_p,
                apellido_m: ex.apellido_m,
                fecha: ex.fecha,
                path: ex.path,
                observacion: ex.observacion,
                bonificacion: ex.bonificacion
            };
            
            return callback(null, result);
        });
    }

    /**
     * Obtiene el listado histórico de exámenes para un determinado paciente
     * @param {*} run RUN del paciente
     * @param {*} callback 
     */
    static getExamenesPaciente(run, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_examenes_paciente(?)`, [run], function (err, results, fields) {
            let examenes = [];
            let result = results[0];
            for (const examen of result) {
                examenes.push(new Examen(examen.id, examen.maquina, examen.nombre_examen, examen.ref_paciente, examen.fecha, examen.path));
            }
            return callback(null, examenes);
        });
    }

        /**
     * Obtiene el listado histórico de exámenes para un determinado paciente
     * @param {*} run RUN del paciente
     * @param {*} callback 
     */
    static getExamenesPacientePendientes(run, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_examenes_paciente_pendientes(?)`, [run], function (err, results, fields) {
            let examenes = [];
            let result = results[0];
            for (const examen of result) {
                examenes.push(new Examen(examen.id, examen.maquina, examen.nombre_examen, examen.ref_paciente, examen.fecha, examen.path));
            }
            return callback(null, examenes);
        });
    }

        /**
     * Obtiene el listado histórico de exámenes para un determinado paciente
     * @param {*} run RUN del paciente
     * @param {*} callback 
     */
    static getExamenesByDate(fecha, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_examenes_by_date(?)`, [fecha], function (err, results, fields) {
            let examenes = [];
            let result = results[0];
            for (const examen of result) {
                let prevision = 'No registra';
                if (examen.prevision == 1) {
                    prevision = 'fonasa';
                } else if (examen.prevision == 2) {
                    prevision = 'isapre';
                } else if (examen.prevision == 0) {
                    prevision = 'Sin prevision (particular)';
                }
                const d = new Date(examen.fecha);
            let dformat = [d.getDate(),
                d.getMonth()+1,
               d.getFullYear()].join('/')+' '+
               [d.getHours(),
               d.getMinutes(),
               d.getSeconds()].join(':');
                examenes.push({
                    id: examen.id, 
                    fecha: dformat, 
                    examen: examen.nombre_examen, 
                    run: examen.ref_paciente,
                    nombre_paciente: examen.nombre + ' ' + examen.apellido_p + ' ' + examen.apellido_m, 
                    fecha_nac: examen.fnacimiento,
                    prevision_code: examen.prevision,
                    nombre_prevision: prevision,
                    nota: examen.nota,
                    costo: examen.valor,
                    bonificacion_fonasa: examen.bonificacion
                    });
            }
            return callback(null, examenes);
        });
    }

    /**
     * Permite agregar un examen con una fecha en específico
     * @param {*} examen examen a agregar
     * @param {*} callback 
     */
    static addExamenFecha(examen, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL crear_examen_fecha(?,?,?,?,?,?,?,?,?,?,?)`, 
        [examen.maquina,examen.nombre,examen.run,examen.path,examen.fecha,examen.medico,
            examen.tecnologo, examen.tipo_pago, examen.valor, examen.nota, examen.bonificacion, examen.observacion], 
        function (err, results, fields) {
            if (err) return callback(null, false);
            return callback(null, true);
        });
    }

    /**
     * Añade un nuevo examen sin establecer una fecha, por defecto se almacena con la fecha actual.
     * @param {*} examen 
     * @param {*} callback 
     */
    static addExamen(examen, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL crear_examen(?,?,?,?,?,?,?,?,?,?,?)`, 
        [examen.maquina,examen.nombre,examen.run,examen.path, examen.medico, examen.tecnologo,
            examen.tipo_pago, examen.valor, examen.nota, examen.bonificacion, examen.observacion + ""], 
        function (err, result, fields) {
            
            if (err) {
                console.log(err);
                console.log([examen.maquina,examen.nombre,examen.run,examen.path, examen.medico, examen.tecnologo,
                    examen.tipo_pago, examen.valor, examen.nota, examen.bonificacion, examen.observacion + ""]);
                return callback(null, false);
            }

            return callback(null, true);

        });
    }

    static eliminarExamen(id, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL eliminar_examen(?)`, [id], function (err, results, fields) {
            return callback(null, true);
        });
    }

    //Cambio el estado a pagado
    static changePaymentStatus(id, status, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`UPDATE examen SET pagado = ? WHERE id = ?`,
            [status, id],
            function (err, results, fields) {
                return callback(null, true);
            }
        );
    }

    //Obtiene todos los exámenes
    static getExamenes(callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_examenes()`, function (err, results, fields) {
            let examenes = results[0];
            return callback(null, examenes);
        });
    }

    /**
     * Obtiene los exámenes de forma paginada. Replica el criterio de get_examenes()
     * (fecha > '2020-09-13', más recientes primero) y cada fila de `data` tiene
     * la misma forma que en getExamenes().
     * @param {{page: number, limit: number, search?: string, desde?: string, hasta?: string}} opciones
     * @param {*} callback (err, {data, pagination})
     */
    static getExamenesPaginado({ page, limit, search, desde, hasta }, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        const offset = (page - 1) * limit;

        const condiciones = [`fecha > '2020-09-13'`];
        const params = [];
        if (search) {
            const like = '%' + search.replace(/[\\%_]/g, '\\$&') + '%';
            condiciones.push(`(ref_paciente LIKE ? OR nombre_examen LIKE ? OR maquina LIKE ?)`);
            params.push(like, like, like);
        }
        if (desde) {
            condiciones.push(`fecha >= ?`);
            params.push(desde);
        }
        if (hasta) {
            // hasta es inclusivo: se incluye todo el día indicado
            condiciones.push(`fecha < DATE_ADD(?, INTERVAL 1 DAY)`);
            params.push(hasta);
        }
        const where = 'WHERE ' + condiciones.join(' AND ');

        pool.query(`SELECT COUNT(*) AS total FROM examen ${where}`, params, function (err, countResult) {
            if (err) {
                return callback(err);
            }
            const total = countResult[0].total;
            pool.query(`SELECT * FROM examen ${where} ORDER BY fecha DESC, id DESC LIMIT ? OFFSET ?`,
                [...params, limit, offset], function (err, results) {
                if (err) {
                    return callback(err);
                }
                const totalPages = Math.ceil(total / limit);
                return callback(null, {
                    data: results,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages,
                        hasNextPage: page < totalPages,
                        hasPrevPage: page > 1
                    }
                });
            });
        });
    }

    //Obtiene un examen en particular según su ID
    static getExamen(id, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        //cambiar por procedimiento almacenado
        let query = pool.query(`SELECT * FROM examen WHERE id=?`, [id], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            if (results.length > 1) {
                return callback({code: 409, message : "Este usuario esta duplicado"});
            }
            
            let result =  results[0];
            
            return callback(null, result);
        });
    }

    /**
     * Permite asignar datos faltantes a un examen
     * @param {*} id id del examen
     * @param {*} tecnologo RUN del tecnologo que realizó el examen
     * @param {*} medico ID del médico que solicitó el examen
     * @param {*} tipo_pago ID del tipo de pago (FONASA, Particular, Otro)
     * @param {*} valor valor del examen
     * @param {*} nota nota del examen
     * @param {*} bonificacion valor de la bonificacion FONASA 
     * @param {*} callback 
     */
    static asignarDatosExamen(id, tecnologo, medico, tipo_pago, valor, nota, bonificacion, observacion, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL asignar_datos_examen(?,?,?,?,?,?,?,?)`, [id, tecnologo, medico,tipo_pago,valor,nota,bonificacion, observacion], 
        function (err, results, fields) {
            if (err) {
                console.log(err);
                console.log([id, tecnologo, medico,tipo_pago,valor,nota,bonificacion, observacion])
                return callback(null, false);

            } else {
                console.log(results)
                
                return callback(null, true);
            }
            
        });
    }

    /**
     * Obtiene los valores por cada tipo de examen
     * @param {*} callback 
     */
    static getValoresExamenes(callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_valores_examen()`, function (err, results, fields) {
            let examenes = results[0];
            let valores = [];
            examenes.forEach(v => valores.push({id: v.id, nombre_examen: v.nombre_examen, 
                fonasa: v.valor_fonasa, bonificacion:v.valor_bonificacion,
                particular:v.valor_particular, unico: v.valor_unico}));
            return callback(null, valores);
        });
    }

    /**
     * Permite actualizar el valor de un tipo examen
     * @param {*} id ID del examen
     * @param {*} particular valor particular
     * @param {*} fonasa valor FONASA
     * @param {*} bonificacion valor bonificacion FONASA
     * @param {*} unico si es valor unico o por ojo. 
     * @param {*} callback 
     */
    static updateValoresExamen(id,particular,fonasa,bonificacion, unico, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        } 
        console.log(fonasa+"");
        let query = pool.query(`CALL actualizar_valor_examen(?,?,?,?,?)`, [id, particular, !!fonasa? fonasa : 'NULL',bonificacion,unico], 
        function (err, results, fields) {
            if (err) {
                return callback(null, false);
            }
            return callback(null, true);
            
        });
    }

    /**
     * Obtiene los datos del los examenes, para ser listados en la vista de administración.
     * @param {*} fecha1 fecha de inicio
     * @param {*} fecha2 fecha de termino
     * @param {*} callback 
     */
    static managmentExamen(fecha1, fecha2, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        console.log("/managment");
        pool.query(`CALL get_examenes_managment(?,?)`, [fecha1, fecha2], 
        function (err, results, fields) {
            if (err) {
                return callback(null, null);
            }
            let examenes = [];
            let res = results[0];
            for (const ex of res) {
                const nombre = ex.nombre;
                const apellido_m = ex.apellido_m;
                const apellido_p = ex.apellido_p;

                examenes.push({
                    id: ex.id,
                    maquina: ex.maquina,
                    nombre: ex.nombre_examen,
                    refMedico: ex.ref_medico,
                    refTecnologo: ex.ref_tecnologo,
                    nombrePaciente: nombre + " " + apellido_p + " " + apellido_m,
                    fecha: ex.fecha,
                    valor: Number(ex.valor),
                    tipoPago: ex.tipo_pago,
                    nota: ex.nota
                });
            }
            return callback(null, examenes);
            
        });
    }

    /**
     * Obtiene el valor de un examen en particular
     * @param {*} nombre Nombre del examen
     * @param {*} callback 
     */
    static getValorExamen(nombre, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }

        let query = pool.query(`CALL get_valor_examen(?)`, [nombre], 
        function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            
            let valor = results[0][0];
            let result = null;
            console.log(valor);
            if (!!valor) {
                result = {id: valor.id, nombre_examen: valor.nombre_examen, particular: valor.valor_particular, fonasa: valor.valor_fonasa, bonificacion: valor.valor_bonificacion, unico: valor.valor_unico}
            }
            return callback(null, result);
            
        });
    }

    static getExamenesYears(callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }

        let query = pool.query(`Select distinct year(fecha) as anio from examen`, [], 
        function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            
            let valor = results.map( data => data.anio);
            console.log(valor);
            return callback(null, valor);
            
        });
    }
    
}
module.exports = Examen