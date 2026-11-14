const pool = require('../config/mysql-pool').poolAdmin;

class Medico {

    constructor(id,nombre, apellido_p,apellido_m,tipo) {
        this.id = id;
        this.nombre = nombre;
        this.apellido_p = apellido_p;
        this.apellido_m = apellido_m;
        this.tipo = tipo;
    }

    /**
     * Obtiene el listado de medicos
     * @param {*} callback 
     */
    static getMedicos(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`SELECT * FROM medico`, function (err, results, fields) {
            if (err) {
                console.log(err);
                return callback(err);
            }
            let medicos = [];
            for (const medico of results) {
                medicos.push(new Medico(medico.id,medico.nombre, medico.apellido_p, 
                    medico.apellido_m, medico.tipo));
            }
            return callback(null, medicos);
        });
    }

    /**
     * Permite actualizar los datos de un médico
     * @param {*} id ID del médico
     * @param {*} medico objeto del médico con datos
     * @param {*} callback 
     */
    static actualizarMedico(id,medico, callback) {
        console.log(id)
        console.log(medico)
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL actualizar_medico(?, ?, ?, ?, ?)`, [
            id,
            medico.nombre,
            medico.apellido_p,
            medico.apellido_m,
            medico.tipo
        ], function (err, results, fields) {
            if (err) {
                console.log(err)
                return callback(err);
            }
            console.log(results);
            if(results.affectedRows == 0){
                // If don't exist a row
                return callback({ code: 409, message: "Este medico no existe"});
            }
            return callback(null, true);
        });
    }

    /**
     * Agrega un nuevo médico
     * @param {*} medico info del médico a ingresar
     * @param {*} callback 
     */
    static crearMedico(medico, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL crear_medico(?, ?, ?, ?)`, [
            medico.nombre,
            medico.apellido_p,
            medico.apellido_m,
            medico.tipo
        ], function (err, results, fields) {
            if (err) {
                if (err.code == "ER_DUP_ENTRY"){
                    return callback({code: 409 ,message : "El run o el email se encuentra duplicado"});
                }
                return callback(err);
            }
            return callback(null, true);

        });
    }
    
    /**
     * Obtiene la info de un médico en particular
     * @param {*} id ID del médico
     * @param {*} callback 
     */
    static getMedicoById(id, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`SELECT * FROM medico WHERE id = ?`, [id], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            if (results.length > 1) {
                return callback({code: 409, message : "Este medico esta duplicado"});
            }
            let result = results[0];
            return callback(null, new Medico(id, result.nombre, result.apellido_p, result.apellido_m, result.tipo));
        });
    }
}
module.exports = Medico