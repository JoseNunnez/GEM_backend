const express = require('express');
const app = express();
const Medico = require('../modelos/medico');
const { ROLES_ESCRITURA, requireRole } = require('../middlewares/auth');
const { logAccion } = require('../utils/log');

app.put('/medico/agregar', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
    console.log("agregar medico");
    let body = req.body;

    logAccion(req, '/medico/agregar', body.nombre + " "+ body.apellido_p);

    let nuevoMedico = new Medico(null,body.nombre, body.apellido_p, body.apellido_m, body.tipo);
    Medico.crearMedico(nuevoMedico, (err, result) => {
        if (err) {
            return next(err);
        }
        return res.json({
            message: "Se ha agregado el medico"
        });
    });
});

app.get("/medico/listar",(req, res, next) => {
        console.log("medico/listar");
        Medico.getMedicos((err,medicos)=>{
            if(err){
                return next(err)
            }
            return res.json(medicos);
        });
    }
);

// Listado paginado: GET /medico/listar/paginado?page=1&limit=20&search=texto&tipo=2
app.get("/medico/listar/paginado", (req, res, next) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const tipoRaw = typeof req.query.tipo === 'string' ? req.query.tipo.trim() : '';
    const tipo = tipoRaw === '' ? undefined : Number(tipoRaw);

    if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({ code: 400, message: "Parámetros inválidos: page >= 1 y 1 <= limit <= 100" });
    }
    if (tipo !== undefined && !Number.isInteger(tipo)) {
        return res.status(400).json({ code: 400, message: "Parámetros inválidos: tipo debe ser un número entero" });
    }

    Medico.getMedicosPaginado({ page, limit, search, tipo }, (err, resultado) => {
        if (err) {
            return next(err);
        }
        return res.json(resultado);
    });
});

app.post('/medico/actualizar', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
	let body = req.body;
    logAccion(req, '/medico/actualizar', body.id);

    let nuevoMedico = new Medico(body.id,body.nombre,body.apellido_p,body.apellido_m, body.tipo);
    
	Medico.actualizarMedico(body.id, nuevoMedico, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json({
			message: "Se ha actualizado el médico"
		});
	});
});

app.get('/medico/get/:id', (req, res, next) => {
    let id = req.params.id;
    
	Medico.getMedicoById(id, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

module.exports = app;