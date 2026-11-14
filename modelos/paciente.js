const pool = require('../config/mysql-pool').poolAdmin;

class Paciente {

    constructor(run,nombre, apellido_p,apellido_m,fnacimiento,prevision) {
        this.run = run;
        this.nombre = nombre;
        this.apellido_p = apellido_p;
        this.apellido_m = apellido_m;
        this.fnacimiento= fnacimiento;
        this.prevision = prevision;
    }

    static getPacientes(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`SELECT * FROM paciente`, function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            let pacientes = [];
            for (const paciente of results) {
                pacientes.push(new Paciente(paciente.run,paciente.nombre,paciente.apellido_p, 
                    paciente.apellido_m, paciente.fnacimiento, paciente.prevision));
            }
            return callback(null, pacientes);
        });
    }

    /**
     * Obtiene los pacientes de forma paginada.
     * Cada elemento de `data` tiene la misma forma que en getPacientes().
     * @param {{page: number, limit: number, search?: string}} opciones
     * @param {*} callback (err, {data, pagination})
     */
    static getPacientesPaginado({ page, limit, search }, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        const offset = (page - 1) * limit;

        let where = '';
        const params = [];
        if (search) {
            const like = '%' + search.replace(/[\\%_]/g, '\\$&') + '%';
            where = `WHERE run LIKE ? OR nombre LIKE ? OR apellido_p LIKE ? OR apellido_m LIKE ?
                     OR CONCAT_WS(' ', nombre, apellido_p, apellido_m) LIKE ?`;
            params.push(like, like, like, like, like);
        }

        pool.query(`SELECT COUNT(*) AS total FROM paciente ${where}`, params, function (err, countResult) {
            if (err) {
                return callback(err);
            }
            const total = countResult[0].total;
            pool.query(`SELECT * FROM paciente ${where} ORDER BY run ASC LIMIT ? OFFSET ?`,
                [...params, limit, offset], function (err, results) {
                if (err) {
                    return callback(err);
                }
                const pacientes = results.map(p => new Paciente(p.run, p.nombre, p.apellido_p,
                    p.apellido_m, p.fnacimiento, p.prevision));
                const totalPages = Math.ceil(total / limit);
                return callback(null, {
                    data: pacientes,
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

    /**
     * Obtiene la cantidad total de pacientes registrados (NO USADO)
     * @param {*} callback 
     */
    static getCountPacientesTotal(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL get_pacientes_total()`, function (err, result, fields) {
            if (err) {
                return callback(err);
            }
            let resultado = result[0];
            return callback(null,{cantidad: resultado[0].cantidad} );
        });
    }
/**
     * Obtiene la cantidad total de pacientes registrados en un mes (NO USADO)
     * @param {*} callback 
     */
    static getCountPacientesMes(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL get_pacientes_mes()`, function (err, result, fields) {
            if (err) {
                return callback(err);
            }
            let resultado = result[0];
            return callback(null,{cantidad: resultado[0].cantidad} );
        });
    }
/**
     * Obtiene la cantidad total de pacientes registrados en un año (NO USADO)
     * @param {*} callback 
     */
    static getCountPacientesAnio(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL get_pacientes_anio()`, function (err, result, fields) {
            if (err) {
                return callback(err);
            }
            let resultado = result[0];
            return callback(null,{cantidad: resultado[0].cantidad} );
        });
    }

    /**
     * Permite actualizar los valores de un paciente. Siempre cuando no tenga examenes registrados previamente
     * @param {*} runAntiguo RUN previo del paciente
     * @param {*} paciente objeto con la informacion del paciente
     * @param {*} callback 
     */
    static actualizarPaciente(runAntiguo, paciente, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL actualizar_paciente(?,?, ?, ?, ?, ?,?)`, [
            runAntiguo,
            paciente.run,
            paciente.nombre,
            paciente.apellido_p,
            paciente.apellido_m,
            paciente.fnacimiento,
            paciente.prevision
        ], function (err, results, fields) {
            if (err) {
                if (err.code == "ER_DUP_ENTRY") {
                    return callback({ code:409, message: `El rut o email ya existe` });
                }
                return callback(err);
            }
            if(results.affectedRows == 0){
                // If don't exist a row
                return callback({ code: 409, message: "Este paciente no existe"});
            }
            return callback(null, true);
        });
    }

    /**
     * Permite añadir un nuevo paciente
     * @param {*} paciente objeto con los datos del paciente
     * @param {*} callback 
     */
    static crearPaciente(paciente, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL crear_paciente(?, ?, ?, ?, ?, ?)`, [
            paciente.run,
            paciente.nombre,
            paciente.apellido_p,
            paciente.apellido_m,
            paciente.fnacimiento,
            paciente.prevision
        ], function (err, results, fields) {
            if (err) {
                if (err.code == "ER_DUP_ENTRY"){
                    return callback({code: 409 ,message : "El run o el email se encuentra duplicado"});
                }
                return callback(err);
            }
            return callback(null, paciente.run);

        });
    }

        /**
     * Permite eliminar un paciente
     * NOTA: se eliminan todas sus referencias
     * @param {*} paciente objeto con los datos del paciente
     * @param {*} callback 
     */
    static eliminarPaciente(run, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL eliminar_paciente(?)`, [
            run
        ], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            return callback(null, run);

        });
    }

    /**
     * Obtiene los datos de un determinado paciente
     * @param {*} run RUN del paciente
     * @param {*} callback 
     */
    static getPacienteByRun(run, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`SELECT * FROM paciente WHERE run = ?`, [run], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            if (results.length > 1) {
                return callback({code: 409, message : "Este paciente esta duplicado"});
            }
            let result = results[0];
            return callback(null, new Paciente(result.run, result.nombre, result.apellido_p, result.apellido_m, result.fnacimiento,result.prevision));
        });
    }

    /**
     * Obtiene el último médico registrado para un determinado paciente
     * @param {*} rut RUN del paciente
     * @param {*} callback 
     */
    static getLastMedico(rut, callback) {
        if (!callback || !(typeof callback === 'function')) {
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`CALL get_last_medico_paciente(?)`, [rut], function (err, results, fields) {
            if (err) {
                console.log(err);
                return callback(err);
            }
            if (results[0].length > 1) {
                return callback({code: 409, message : "Este usuario esta duplicado"});
            }
            if (results[0].length === 0) {
                return callback(null, null);
            }
            
            let result =results[0][0].ref_medico; //retorna el id del medico
            
            return callback(null, result);
        });
    }
}
module.exports = Paciente