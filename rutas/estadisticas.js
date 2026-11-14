const express = require('express');
const app = express();
const jwt = require('jsonwebtoken');
var archiver = require('archiver');
const fs = require('fs');
var rimraf = require("rimraf");

const Estadisticas = require('../modelos/estadisticas');
const Examen = require('../modelos/examen');

app.post('/estadisticas/totalMaquina', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getExamenesMaquinaTotal(body.maquina, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/anioMaquina', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getExamenesMaquinaUltimoAño(body.maquina, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	
	}
});

app.post('/estadisticas/mesMaquina', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getExamenesMaquinaUltimoMes(body.maquina, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/semanaMaquina', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getExamenesMaquinaUltimaSemana(body.maquina, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/diaMaquina', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getExamenesMaquinaUltimoDia(body.maquina, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.get('/estadisticas/totalEx', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesTotal((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.get('/estadisticas/examenesAnios', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	//if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
	//	res.status(401).send("No tiene acceso a esta API");
	//} else {
		Examen.getExamenesYears((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	//}
});

app.get('/estadisticas/totalExAnio', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesTotalAnio((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.get('/estadisticas/totalExMes', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesTotalMes((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.get('/estadisticas/totalExSemana', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesTotalSemana((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.get('/estadisticas/totalExDia', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2" || decoded.tipo != "admin") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesTotalDia((err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

//SECCION DE REPORTES

app.post('/estadisticas/getReporte1', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getDatosReporte1(body.fecha1, body.fecha2, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
	});
	}

});

app.post('/estadisticas/getDataTipo', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getDatosTipo(body.fecha1,body.fecha2,body.tipo, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/getReporte2', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getDatosReporte2(body.fecha1,body.fecha2, (err, result) => {
			console.log(result);
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/getReporte3', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		let body = req.body;
		Estadisticas.getDatosReporte3(body.fecha1,body.fecha2, (err, result) => {
			if(err){
				return next(err);
			}
			return res.json(result);
		});
	}
});

app.post('/estadisticas/getReporte4', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	}
	 else {
		 let body = req.body;
		 Estadisticas.getDatosReporte4(body.fecha1,body.fecha2, (err, result) => {
			 if(err){
				 return next(err);
			 }
			 return res.json(result);
		 });
	 }
});

app.post('/estadisticas/getExamenesTecnologo', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	}
	 else {
		 let body = req.body;
		 Estadisticas.getExamenesTecnologo(body.fecha1,body.fecha2,body.tecnologo, (err, result) => {
			 if(err){
				 return next(err);
			 }
			 return res.json(result);
		 });
	 }
});

app.get('/estadisticas/getExamenesTecnologo', (req, res, next) => {
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	}
	 else {
		 let body = req.body;
		 Estadisticas.getExamenesTecnologo(body.fecha1,body.fecha2,body.tecnologo, (err, result) => {
			 if(err){
				 return next(err);
			 }
			 return res.json(result);
		 });
	 }
});

app.get('/estadisticas/examenPeriodo/:periodo', (req, res, next) => {
    let periodo = req.params.periodo;
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesPorPeriodo(Number(periodo), (err, result) => {
			if(err) {
				return next(err);
			}
			console.log(result);
			if (Array.isArray(result)) {
				return res.status(400).send("Sin resultados!");
			}
            let mes  = Number.parseInt(periodo.substring(4));

			if (typeof result == "boolean") {
				var archive = archiver.create('zip', {});
					var output = fs.createWriteStream('./archivo1.zip');
				
					output.on('close', function() {
						console.log(archive.pointer() + ' total bytes');
						console.log('archiver has been finalized and the output file descriptor has closed.');
						setTimeout(() => {
							rimraf.sync('./zip');
						}, 1000);
						setTimeout(() => {
							//falta llegar a la ruta del zip :D
							let pathArray = __dirname.split('\\');
							pathArray.pop();
							const path = pathArray.join('\\');

							console.log(path +'\\archivo1.zip' );
							res.sendFile(path +'\\archivo1.zip');
						}, 1000);
						setTimeout( () => { 
							fs.unlink('./archivo1.zip', (err) => {
								if (err) {
									console.error(err);
									return;
								}
							});
						}, 12000);
					});
				
					archive.pipe(output);
					archive
					.directory('./zip', false)
					.finalize();
			} else {
				result.then(() => {
					//const filename = './file.csv';
					//var stream = fs.createReadStream(filename);
					//res.attachment(filename);
					//stream.pipe(res);
					if (mes == 0) {
						
					} else {
						res.download('./file_' + periodo +'.csv');
					}
				});
			}

			 
		 });
	 }
});

app.get('/estadisticas/examenPeriodoPacientes/:periodo', (req, res, next) => {
    let periodo = req.params.periodo;
	let bearer = req.headers.authorization;
	const token = bearer.split(' ');
	const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)

	if (decoded.tipo != "admin2") {
		res.status(401).send("No tiene acceso a esta API");
	} else {
		Estadisticas.getExamenesPacientesPorPeriodo(Number(periodo), (err, result) => {
			if(err) {
				return next(err);
			}
			console.log(result);
			if (Array.isArray(result)) {
				return res.status(400).send("Sin resultados!");
			}
            		let mes  = Number.parseInt(periodo.substring(4));
				result.then(() => {
					//const filename = './file.csv';
					//var stream = fs.createReadStream(filename);
					//res.attachment(filename);
					//stream.pipe(res);
	
					res.download('./filePaciente_' + periodo +'.csv');
					
				});
		 });
	 }
});

module.exports = app;