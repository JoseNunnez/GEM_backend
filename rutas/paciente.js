const express = require('express');
const app = express();
const Paciente = require('../modelos/paciente');
const jwt = require('jsonwebtoken');
const Examen = require('../modelos/examen');
fs = require('fs');

app.put('/paciente/agregar', (req, res, next) => {
    console.log("crear paciente");
    let body = req.body;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/paciente/agregar]["+ body.run+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

    let nuevoPaciente = new Paciente(body.run, body.nombre, body.apellido_p, body.apellido_m, body.fnacimiento,body.prevision);
    Paciente.crearPaciente(nuevoPaciente, (err, result) => {
        if (err) {
            return next(err);
        }
        return res.json(result);
    });
});

app.post('/paciente/eliminar', (req, res, next) => {
    console.log("ELIMINAR PACIENTE");
    let body = req.body;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/paciente/ELIMINAR]["+ body.run+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

    Paciente.eliminarPaciente(body.run, (err, result) => {
        if (err) {
            return next(err);
        }
        return res.json(result);
    });
});

app.get("/paciente/listar",(req, res, next) => {
        console.log("paciente/listar");
        Paciente.getPacientes((err,pacientes)=>{
            if(err){
                return next(err)
            }
            return res.json(pacientes);
        });
    }
);

// Listado paginado: GET /paciente/listar/paginado?page=1&limit=20&search=texto
app.get("/paciente/listar/paginado", (req, res, next) => {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    if (page < 1 || limit < 1 || limit > 100) {
        return res.status(400).json({ code: 400, message: "Parámetros inválidos: page >= 1 y 1 <= limit <= 100" });
    }

    Paciente.getPacientesPaginado({ page, limit, search }, (err, resultado) => {
        if (err) {
            return next(err);
        }
        return res.json(resultado);
    });
});

app.post('/paciente/actualizar', (req, res, next) => {
	let body = req.body;

	let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/paciente/actualizar]["+ body.runAntiguo+" - "+ body.runNuevo+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

    let nuevoPaciente = new Paciente(body.runNuevo, body.nombre,body.apellido_p,body.apellido_m, body.fnacimiento, body.prevision);
    
	Paciente.actualizarPaciente(body.runAntiguo,nuevoPaciente, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json({
			message: "Se ha actualizado el paciente"
		});
	});
});

app.post('/paciente/getLastMedico', (req, res, next) => {
	let body = req.body;

	Paciente.getLastMedico(body.run,(err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.get('/paciente/get/:run', (req, res, next) => {
    let run = req.params.run;
    
	Paciente.getPacienteByRun(run, (err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.get('/paciente/count/total', (req, res, next) => {
    
	Paciente.getCountPacientesTotal((err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});


app.get('/paciente/count/mes', (req, res, next) => {
	Paciente.getCountPacientesMes((err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});

app.get('/paciente/count/anio', (req, res, next) => {
	Paciente.getCountPacientesAnio((err, result) => {
		if(err){
			return next(err)
		}
		return res.json(result);
	});
});
module.exports = app;