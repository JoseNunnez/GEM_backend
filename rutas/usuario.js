const express = require('express');
const app = express();

const passport = require('passport');
const Usuario = require('../modelos/usuario');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
fs = require('fs');

app.put('/usuario/agregar', (req, res, next) => {
    console.log("crear usuario");
    console.log(req.body);
    let body = req.body;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/usuario/crear]["+ body.run+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

    let salt = parseInt(process.env.GEM_BCRYPT_SALT);
    bcrypt.hash(body.contrasenia, salt, function (err, hashedPassword) {
        if (err) {
            return res.status(400).json({
                error: {
                    message: err.message
                }
            });
        }

        let nuevoUsuario = new Usuario(body.run, body.nombre, body.apellido_p, body.apellido_m, hashedPassword);
        Usuario.crearUsuario(nuevoUsuario, (err, result) => {
            if (err) {
                return next(err);
            }
            return res.json({
                message: "Se ha agregado el usuario"
            });
        });
    });
})


app.post('/usuario/actualizar', (req, res, next) => {
    let body = req.body;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/usuario/actualizar]["+ body.run+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

    console.log(body);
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

app.post('/usuario/actualizarContrasenia', (req, res, next) => {
    let body = req.body;
    let salt =  parseInt(process.env.GEM_BCRYPT_SALT);
    console.log("actualizar:"+body.contrasenia);
    bcrypt.hash(body.contrasenia, salt, function (err, hashedPassword) {
        if (err) {
            console.log(err.message)
            return res.status(400).json({
                error: {
                    message: err.message
                }
            });
        }
        let nuevo = {run:body.run,contrasenia:hashedPassword};
        Usuario.actualizarContrasenia(nuevo, (err, result) => {
            if (err) {
                console.log(err);
                return next(err)
            }
            return res.json({
                message: "Se ha actualizado el usuario"
            });
        });
    });
});

app.get("/usuario/listar", (req, res, next) => {
    console.log("usuario/listar");
    Usuario.getUsuarios((err, usuarios) => {
        if (err) {
            return next(err)
        }
        return res.json(usuarios);
    });
});

// Listado paginado: GET /usuario/listar/paginado?page=1&limit=20&search=texto&tipo=tecnologo
app.get("/usuario/listar/paginado", (req, res, next) => {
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

app.post('/usuario/verificarContrasenia', (req, res, next) => {
    let body = req.body;
    let run = body.run;
    let pass = body.contrasenia;
    console.log("/verificar:"+pass);
	Usuario.verificarContrasenia(run,pass, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});
module.exports = app;