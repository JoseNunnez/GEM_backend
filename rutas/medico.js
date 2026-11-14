const express = require('express');
const app = express();
const Medico = require('../modelos/medico');
const jwt = require('jsonwebtoken');
fs = require('fs');

app.put('/medico/agregar', (req, res, next) => {
    console.log("agregar medico");
    let body = req.body;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/medico/agregar]["+ body.nombre + " "+ body.apellido_p+"]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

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

app.post('/medico/actualizar', (req, res, next) => {
	let body = req.body;

	let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/medico/actualizar]["+ body.id + "]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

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