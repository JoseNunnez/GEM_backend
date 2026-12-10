const pool = require('../config/mysql-pool').poolAdmin;
const bcrypt = require('bcrypt');

class User {
    constructor(run,nombre, apellido_p,apellido_m,contrasenia, tipo) {
        this.run = run;
        this.nombre = nombre;
        this.apellido_p = apellido_p;
        this.apellido_m = apellido_m;
        this.contrasenia= contrasenia;
        this.tipo = tipo;
    }

    /**
     * Obtiene todos los usuario del sistema
     * @param {*} callback 
     */
    static getUsuarios(callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        //cambiar por procedimiento almacenado
        pool.query(`SELECT run, nombre, apellido_p, apellido_m, tipo FROM usuario`, function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            let users = [];
            let disabled;
            for (const user of results) {
                if (user.tipo == "tecnologo" || user.tipo=="admin")
                    users.push(new User(user.run,user.nombre,user.apellido_p, user.apellido_m, user.contrasenia, user.tipo));
            }
            return callback(null, users);
        });
    }

    /**
     * Obtiene los usuarios de forma paginada. Igual que getUsuarios(), solo incluye
     * usuarios de tipo 'tecnologo' o 'admin' y nunca expone la contraseña.
     * @param {{page: number, limit: number, search?: string, tipo?: string}} opciones
     * @param {*} callback (err, {data, pagination})
     */
    static getUsuariosPaginado({ page, limit, search, tipo }, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        const offset = (page - 1) * limit;

        const condiciones = [];
        const params = [];
        if (tipo) {
            condiciones.push(`tipo = ?`);
            params.push(tipo);
        } else {
            condiciones.push(`tipo IN ('tecnologo', 'admin')`);
        }
        if (search) {
            const like = '%' + search.replace(/[\\%_]/g, '\\$&') + '%';
            condiciones.push(`(run LIKE ? OR nombre LIKE ? OR apellido_p LIKE ? OR apellido_m LIKE ?
                OR CONCAT_WS(' ', nombre, apellido_p, apellido_m) LIKE ?)`);
            params.push(like, like, like, like, like);
        }
        const where = 'WHERE ' + condiciones.join(' AND ');

        pool.query(`SELECT COUNT(*) AS total FROM usuario ${where}`, params, function (err, countResult) {
            if (err) {
                return callback(err);
            }
            const total = countResult[0].total;
            pool.query(`SELECT run, nombre, apellido_p, apellido_m, tipo FROM usuario ${where}
                ORDER BY run ASC LIMIT ? OFFSET ?`, [...params, limit, offset], function (err, results) {
                if (err) {
                    return callback(err);
                }
                const users = results.map(u => new User(u.run, u.nombre, u.apellido_p,
                    u.apellido_m, undefined, u.tipo));
                const totalPages = Math.ceil(total / limit);
                return callback(null, {
                    data: users,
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
     * Permite actualizar los datos de un usuario
     * @param {*} user objeto con el usuario a actualizar
     * @param {*} callback 
     */
    static actualizarUsuario(user, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        
        pool.query(`CALL actualizar_usuario(?, ?, ?, ?)`, [
            user.run,
            user.nombre,
            user.apellido_p,
            user.apellido_m
        ], function (err, results, fields) {
            if (err) {
                if (err.code == "ER_DUP_ENTRY") {
                    return callback({ code:409, message: `El rut o email ya existe` });
                }
                return callback(err);
            }
            if(results.affectedRows == 0){
                // If don't exist a row
                return callback({ code: 409, message: "Este usuario no existe"});
            }
            return callback(null, true);
        });
    }

    /**
     * Permite actualizar la contraseña de un usuario
     * @param {*} user 
     * @param {*} callback 
     */
    static actualizarContrasenia(user, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL actualizar_contrasenia(?, ?)`, [
            user.run,
            user.contrasenia
        ], function (err, results, fields) {
            if (err) {
                if (err.code == "ER_DUP_ENTRY") {
                    return callback({ code:409, message: `El rut o email ya existe` });
                }
                return callback(err);
            }
            if(results.affectedRows == 0){
                // If don't exist a row
                return callback({ code: 409, message: "Este usuario no existe"});
            }
            return callback(null, true);
        });
    }

/**
 * Permite añadir a un nuevo usuario al sistema (será registrado como tecnologo)
 * @param {*} user 
 * @param {*} callback 
 */
    static crearUsuario(user, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL crear_usuario(?, ?, ?, ?, ?)`, [
            user.run,
            user.nombre,
            user.apellido_p,
            user.apellido_m,
            user.contrasenia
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
/*
    static removeUser(run, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        pool.query(`CALL remove_user(?)`, [
           run
        ], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if(results.affectedRows == 0){
                // If don't exist a row
                return callback({code: ERROR.NOT_FOUND, message: "Este usuario no existe"});
            }
            return callback(null, true);
        });
    }*/

    /**
     * Permite verificar la contraseña de un usuario
     * @param {*} run 
     * @param {*} password 
     * @param {*} callback 
     */
    static verificarContrasenia(run,password, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        //crear procedimiento almacenado
        let query = pool.query(`SELECT contrasenia FROM usuario WHERE run = ?`, [run], function (err, results, fields) {
            
            if (err) {
                console.log(err);
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 409, message : "Error!"}); //no existe el usuario
            }
            if (results.length > 1) {
                return callback({code: 409, message : "No se puede obtener el usuario"});
            }
            let result = results[0];
            if (typeof password !== 'string' || typeof result.contrasenia !== 'string') {
                return callback(null, false);
            }

            bcrypt.compare(password,result.contrasenia ,function(err, res) {
                if(err){
                    return callback(err);
                }
                return callback(null, res);
            });
        });
    }

    /**
     * Indica si el usuario debe cambiar su contraseña temporal.
     * Si la columna aún no existe (migración sin aplicar) devuelve false.
     */
    static getDebeCambiarContrasenia(run, callback) {
        pool.query(`SELECT debe_cambiar_contrasenia FROM usuario WHERE run = ?`, [run], function (err, results) {
            if (err) {
                if (err.code === 'ER_BAD_FIELD_ERROR') {
                    console.warn('Falta la columna usuario.debe_cambiar_contrasenia (ver migraciones/001_seguridad.sql)');
                    return callback(null, false);
                }
                return callback(err);
            }
            return callback(null, results.length > 0 && !!results[0].debe_cambiar_contrasenia);
        });
    }

    /**
     * Marca o desmarca la obligación de cambiar contraseña.
     */
    static setDebeCambiarContrasenia(run, valor, callback) {
        pool.query(`UPDATE usuario SET debe_cambiar_contrasenia = ? WHERE run = ?`, [valor ? 1 : 0, run], function (err) {
            if (err) {
                if (err.code === 'ER_BAD_FIELD_ERROR') {
                    console.warn('Falta la columna usuario.debe_cambiar_contrasenia (ver migraciones/001_seguridad.sql)');
                    return callback(null, false);
                }
                return callback(err);
            }
            return callback(null, true);
        });
    }

    /**
     * Obtiene la info de un usuario 
     * @param {*} run RUN del usuario
     * @param {*} callback 
     */
    static getUsuarioByRun(run, callback) {
        if(!callback || !(typeof callback === 'function')){
            throw new Error('There is not a callback function. Please provide them');
        }
        let query = pool.query(`SELECT run, nombre, apellido_p, apellido_m, tipo FROM usuario WHERE run = ?`, [run], function (err, results, fields) {
            if (err) {
                return callback(err);
            }
            if (results.length === 0) {
                return callback({code: 404, message : "No hubieron resultados"});
            }
            if (results.length > 1) {
                return callback({code: 409, message : "Este usuario esta duplicado"});
            }
            let result = results[0];
            return callback(null, new User(result.run, result.nombre, result.apellido_p, result.apellido_m, result.contrasenia, result.tipo));
        });
    }
}

module.exports = User