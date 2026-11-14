const express = require('express');
const app = express();
const passport = require('passport');
const Examen = require('../modelos/examen');
const jwt = require('jsonwebtoken');
fs = require('fs');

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

app.post('/examen/eliminar', (req, res, next) => {
	let body = req.body;
	Examen.eliminarExamen(body.id, (err, result) => {
		console.log(result);
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/add2', (req, res, next) => {
	let body = req.body;
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
	const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/examen/add2]["+ body.path+"]\n";
	fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

	Examen.addExamenFecha(body, (err, result) => {
		console.log(result);

		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/add', (req, res, next) => {
	let body = req.body;
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
	const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/examen/add]["+ body.path+"]\n";
	fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);
	Examen.addExamen(body, (err, result) => {
		console.log(result);
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/agregarDatos', (req, res, next) => {
	let body = req.body;
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
	const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/examen/agregarDatos]["+ body.id+"]\n";
	fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);
	Examen.asignarDatosExamen(body.id,body.tecnologo,body.medico,body.tipo_pago, body.valor, body.nota, body.bonificacion, body.observacion, (err, result) => {
		console.log(result);
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/cambiarEstado', (req, res, next) => {
	let body = req.body;
	Examen.changePaymentStatus(body.id, body.pagado, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/updateValorExamen', (req, res, next) => {
	let body = req.body;
	Examen.updateValoresExamen(body.id,body.particular,body.fonasa,body.bonificacion,body.unico, (err, result) => {
		if(err){
			return next(err);
		}
		return res.json(result);
	});
});

app.post('/examen/examenManagment', (req, res, next) => {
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