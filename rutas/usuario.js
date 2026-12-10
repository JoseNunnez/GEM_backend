const express = require('express');
const app = express();

const Usuario = require('../modelos/usuario');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { ROLES_ADMIN, requireRole, esAdmin, rateLimit } = require('../middlewares/auth');
const { logAccion } = require('../utils/log');

const LARGO_MINIMO_CONTRASENIA = 8;

const limiteContrasenia = rateLimit({
    ventanaMs: 15 * 60 * 1000,
    max: 10,
    clave: (req) => (req.auth && req.auth.run) || req.ip
});

function contraseniaValida(contrasenia) {
    return typeof contrasenia === 'string' && contrasenia.length >= LARGO_MINIMO_CONTRASENIA;
}

function errorContraseniaCorta(res) {
    return res.status(400).json({
        code: 400,
        message: `La contraseña debe tener al menos ${LARGO_MINIMO_CONTRASENIA} caracteres`
    });
}

app.put('/usuario/agregar', requireRole(...ROLES_ADMIN), (req, res, next) => {
    let body = req.body;
    logAccion(req, '/usuario/crear', body.run);

    if (!contraseniaValida(body.contrasenia)) {
        return errorContraseniaCorta(res);
    }

    let salt = parseInt(process.env.GEM_BCRYPT_SALT);
    bcrypt.hash(body.contrasenia, salt, function (err, hashedPassword) {
        if (err) {
            return next(err);
        }

        let nuevoUsuario = new Usuario(body.run, body.nombre, body.apellido_p, body.apellido_m, hashedPassword);
        Usuario.crearUsuario(nuevoUsuario, (err, result) => {
            if (err) {
                return next(err);
            }
            // La contraseña recibida es temporal: se fuerza el cambio en el primer ingreso
            Usuario.setDebeCambiarContrasenia(body.run, true, (errFlag) => {
                if (errFlag) {
                    return next(errFlag);
                }
                return res.json({
                    message: "Se ha agregado el usuario"
                });
            });
        });
    });
})


app.post('/usuario/actualizar', requireRole(...ROLES_ADMIN), (req, res, next) => {
    let body = req.body;
    logAccion(req, '/usuario/actualizar', body.run);

    let nuevoUsuario = new Usuario(body.run, body.nombre, body.apellido_p, body.apellido_m,"");

    Usuario.actualizarUsuario(nuevoUsuario, (err, result) => {
            if (err) {
                return next(err)
            }
            return res.json({
                message: "Se ha actualizado el usuario"
            });
     });

});

/**
 * Cambio de contraseña.
 * - Propio usuario: debe enviar contraseniaActual (401 si no coincide).
 * - Otro usuario: solo admin/admin2; el usuario queda obligado a cambiarla en su próximo ingreso.
 * Si el usuario cambia su propia contraseña se devuelve un token nuevo (sin debe_cambiar_contrasenia).
 */
app.post('/usuario/actualizarContrasenia', limiteContrasenia, (req, res, next) => {
    let body = req.body;
    const run = body.run;
    const propio = run === req.auth.run;

    if (typeof run !== 'string' || run.length === 0) {
        return res.status(400).json({ code: 400, message: 'Debe indicar el run' });
    }
    if (!propio && !esAdmin(req)) {
        return res.status(403).json({ code: 403, message: 'No tiene permisos para esta acción' });
    }
    if (!contraseniaValida(body.contrasenia)) {
        return errorContraseniaCorta(res);
    }

    logAccion(req, '/usuario/actualizarContrasenia', run);

    const actualizar = () => {
        let salt = parseInt(process.env.GEM_BCRYPT_SALT);
        bcrypt.hash(body.contrasenia, salt, function (err, hashedPassword) {
            if (err) {
                return next(err);
            }
            Usuario.actualizarContrasenia({ run, contrasenia: hashedPassword }, (err, result) => {
                if (err) {
                    return next(err)
                }
                // Cambio propio: queda al día. Cambio por un admin: contraseña temporal.
                Usuario.setDebeCambiarContrasenia(run, !propio, (errFlag) => {
                    if (errFlag) {
                        return next(errFlag);
                    }
                    const respuesta = { message: "Se ha actualizado el usuario" };
                    if (propio) {
                        const { iat, exp, ...claims } = req.auth;
                        respuesta.token = jwt.sign({ ...claims, debe_cambiar_contrasenia: false },
                            process.env.GEM_JWT_SECRET, { expiresIn: 60 * 60 * 12 });
                    }
                    return res.json(respuesta);
                });
            });
        });
    };

    if (!propio) {
        return actualizar();
    }

    Usuario.verificarContrasenia(run, body.contraseniaActual, (err, coincide) => {
        if (err) {
            return next(err);
        }
        if (!coincide) {
            return res.status(401).json({ code: 401, message: 'La contraseña actual no es correcta' });
        }
        return actualizar();
    });
});

app.get("/usuario/listar", requireRole(...ROLES_ADMIN), (req, res, next) => {
    Usuario.getUsuarios((err, usuarios) => {
        if (err) {
            return next(err)
        }
        return res.json(usuarios);
    });
});

// Listado paginado: GET /usuario/listar/paginado?page=1&limit=20&search=texto&tipo=tecnologo
app.get("/usuario/listar/paginado", requireRole(...ROLES_ADMIN), (req, res, next) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const tipo = typeof req.query.tipo === 'string' ? req.query.tipo.trim() : '';

    if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({ code: 400, message: "Parámetros inválidos: page >= 1 y 1 <= limit <= 100" });
    }
    if (tipo && tipo !== 'tecnologo' && tipo !== 'admin') {
        return res.status(400).json({ code: 400, message: "Parámetros inválidos: tipo debe ser 'tecnologo' o 'admin'" });
    }

    Usuario.getUsuariosPaginado({ page, limit, search, tipo }, (err, resultado) => {
        if (err) {
            return next(err);
        }
        return res.json(resultado);
    });
});

app.get('/usuario/get/:run', (req, res, next) => {
    let run = req.params.run;

	Usuario.getUsuarioByRun(run, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.post('/usuario/verificarContrasenia', limiteContrasenia, (req, res, next) => {
    let body = req.body;
    let run = body.run;
    if (run !== req.auth.run && !esAdmin(req)) {
        return res.status(403).json({ code: 403, message: 'No tiene permisos para esta acción' });
    }
	Usuario.verificarContrasenia(run, body.contrasenia, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});
module.exports = app;
