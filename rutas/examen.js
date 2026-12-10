const express = require('express');
const app = express();
const Examen = require('../modelos/examen');
const { ROLES, ROLES_ESCRITURA, ROLES_ADMIN, requireRole } = require('../middlewares/auth');
const { logAccion } = require('../utils/log');

app.post("/examen/ultimos",(req, res, next) => {
	let body = req.body;
	console.log("ultimos examenes");
	Examen.getUltimosExamenes(body.type,(err,examenes)=>{
		if(err){
			return next(err)
		}
		return res.json(examenes);
	});
});

app.get('/examen/paciente/:run', (req, res, next) => {
    let run = req.params.run;
	Examen.getExamenesPaciente(run, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.get('/examen/paciente/pendientes/:run', (req, res, next) => {
    let run = req.params.run;
	Examen.getExamenesPacientePendientes(run, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.post('/examen/porFecha', (req, res, next) => {
	let body = req.body;
	Examen.getExamenesPorFecha(body.maquina,body.fecha1, body.fecha2, (err, result) => {
		console.log(result);
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

// Elimina el registro y la carpeta del examen de forma atómica (ver Examen.eliminarExamenConArchivos)
app.post('/examen/eliminar', requireRole(...ROLES_ESCRITURA), async (req, res, next) => {
	let body = req.body;
	logAccion(req, '/examen/eliminar', body.id);
	try {
		await Examen.eliminarExamenConArchivos(body.id, req.auth.run);
		return res.json(true);
	} catch (err) {
		return next(err);
	}
});

app.post('/examen/add2', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
	let body = req.body;
	logAccion(req, '/examen/add2', body.path);

	Examen.addExamenFecha(body, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/add', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
	let body = req.body;
	logAccion(req, '/examen/add', body.path);
	Examen.addExamen(body, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/agregarDatos', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
	let body = req.body;
	logAccion(req, '/examen/agregarDatos', body.id);
	Examen.asignarDatosExamen(body.id,body.tecnologo,body.medico,body.tipo_pago, body.valor, body.nota, body.bonificacion, body.observacion, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

// Solo la observación: tecnólogo, admin y admin2 (requireRole deja pasar siempre a admin/admin2)
const MAX_OBSERVACION = 2000;
app.post('/examen/observacion', requireRole(ROLES.TECNOLOGO), async (req, res, next) => {
	const { id, observacion } = req.body;
	if (!id || !/^\d+$/.test(String(id))) {
		return res.status(400).json({ code: 400, message: 'ID de examen inválido' });
	}
	if (observacion != null && typeof observacion !== 'string') {
		return res.status(400).json({ code: 400, message: 'La observación debe ser texto' });
	}
	if ((observacion || '').length > MAX_OBSERVACION) {
		return res.status(400).json({ code: 400, message: `La observación no puede superar ${MAX_OBSERVACION} caracteres` });
	}
	logAccion(req, '/examen/observacion', id);
	try {
		const guardada = await Examen.actualizarObservacion(id, observacion);
		return res.json({ observacion: guardada });
	} catch (err) {
		return next(err);
	}
});

app.post('/examen/cambiarEstado', requireRole(...ROLES_ESCRITURA), (req, res, next) => {
	let body = req.body;
	Examen.changePaymentStatus(body.id, body.pagado, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/updateValorExamen', requireRole(...ROLES_ADMIN), (req, res, next) => {
	let body = req.body;
	Examen.updateValoresExamen(body.id,body.particular,body.fonasa,body.bonificacion,body.unico, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/examenManagment', requireRole(ROLES.ADMIN2), (req, res, next) => {
	let body = req.body;
	Examen.managmentExamen(body.fecha1, body.fecha2, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/getExamenFull', (req, res, next) => {
	let body = req.body;
	Examen.getExamenFull(body.id, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/getValor', (req, res, next) => {
	let body = req.body;
	Examen.getValorExamen(body.nombre,  (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examenes/getByDate', (req, res, next) => {
	let body = req.body;
	Examen.getExamenesByDate( body.fecha, (err, result) => {
		console.log(result);
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.get("/examen/getValoresExamenes",
    (req, res, next) => {
        Examen.getValoresExamenes((err,examenes)=>{
            if(err){
                return next(err)
            }
            return res.json(examenes);
        });
    }
);
app.get('/examen/get/:id', (req, res, next) => {
    let id = req.params.id;
	Examen.getExamen(id, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.get('/examen/getAll', (req, res, next) => {
	Examen.getExamenes((err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

// Listado paginado: GET /examen/listar/paginado?page=1&limit=20&search=texto&desde=YYYY-MM-DD&hasta=YYYY-MM-DD
app.get('/examen/listar/paginado', (req, res, next) => {
	const page = parseInt(req.query.page, 10) || 1;
	const limit = parseInt(req.query.limit, 10) || 20;
	const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
	const desde = typeof req.query.desde === 'string' ? req.query.desde.trim() : '';
	const hasta = typeof req.query.hasta === 'string' ? req.query.hasta.trim() : '';
	const fechaValida = f => !f || (/^\d{4}-\d{2}-\d{2}$/.test(f) && !isNaN(Date.parse(f)));

	if (page < 1 || limit < 1 || limit > 100) {
		return res.status(400).json({ code: 400, message: "Parámetros inválidos: page >= 1 y 1 <= limit <= 100" });
	}
	if (!fechaValida(desde) || !fechaValida(hasta)) {
		return res.status(400).json({ code: 400, message: "Parámetros inválidos: desde y hasta deben tener formato YYYY-MM-DD" });
	}

	Examen.getExamenesPaginado({ page, limit, search, desde, hasta }, (err, resultado) => {
		if (err) {
			return next(err);
		}
		return res.json(resultado);
	});
});
module.exports = app;