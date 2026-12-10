const express = require('express');
const app = express();
const { ZipArchive } = require('archiver');
const fs = require('fs');
const path = require('path');

const Estadisticas = require('../modelos/estadisticas');
const Examen = require('../modelos/examen');
const { ROLES, requireRole } = require('../middlewares/auth');

// requireRole siempre deja pasar a admin y admin2: ambos acceden a estadísticas y reportes.
const soloAdmin = requireRole(ROLES.ADMIN);
const soloAdmin2 = requireRole(ROLES.ADMIN2);

// Responde con el resultado de un método del modelo con callback (err, result)
function responder(res, next) {
	return (err, result) => {
		if (err) {
			return next(err);
		}
		return res.json(result);
	};
}

// --- Estadísticas generales (admin) ---

app.post('/estadisticas/totalMaquina', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesMaquinaTotal(req.body.maquina, responder(res, next));
});

app.post('/estadisticas/anioMaquina', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesMaquinaUltimoAño(req.body.maquina, responder(res, next));
});

app.post('/estadisticas/mesMaquina', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesMaquinaUltimoMes(req.body.maquina, responder(res, next));
});

app.post('/estadisticas/semanaMaquina', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesMaquinaUltimaSemana(req.body.maquina, responder(res, next));
});

app.post('/estadisticas/diaMaquina', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesMaquinaUltimoDia(req.body.maquina, responder(res, next));
});

// Tipos de examen registrados (para el selector del gráfico unificado)
app.get('/estadisticas/tiposExamen', soloAdmin, (req, res, next) => {
	Estadisticas.getTiposExamen(responder(res, next));
});

// Serie temporal por examen: ?periodo=anio|mes|semana|dia|historico&examen=<nombre_examen> (sin examen = todos)
app.get('/estadisticas/serieExamen', soloAdmin, (req, res, next) => {
	const periodo = String(req.query.periodo ?? 'anio');
	const examen = typeof req.query.examen === 'string' ? req.query.examen.trim() : '';
	if (!Estadisticas.PERIODOS_SERIE.includes(periodo)) {
		return res.status(400).json({ code: 400, message: 'Período inválido' });
	}
	if (examen.length > 255) {
		return res.status(400).json({ code: 400, message: 'Examen inválido' });
	}
	Estadisticas.getSerieExamen(examen || null, periodo, responder(res, next));
});

app.get('/estadisticas/totalEx', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesTotal(responder(res, next));
});

// Años con exámenes: lo usan tanto las estadísticas (admin) como los reportes por período (admin2)
app.get('/estadisticas/examenesAnios', requireRole(ROLES.ADMIN, ROLES.ADMIN2), (req, res, next) => {
	Examen.getExamenesYears(responder(res, next));
});

app.get('/estadisticas/totalExAnio', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesTotalAnio(responder(res, next));
});

app.get('/estadisticas/totalExMes', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesTotalMes(responder(res, next));
});

app.get('/estadisticas/totalExSemana', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesTotalSemana(responder(res, next));
});

app.get('/estadisticas/totalExDia', soloAdmin, (req, res, next) => {
	Estadisticas.getExamenesTotalDia(responder(res, next));
});

// --- Reportes (admin2) ---

app.post('/estadisticas/getReporte1', soloAdmin2, (req, res, next) => {
	Estadisticas.getDatosReporte1(req.body.fecha1, req.body.fecha2, responder(res, next));
});

app.post('/estadisticas/getDataTipo', soloAdmin2, (req, res, next) => {
	let body = req.body;
	Estadisticas.getDatosTipo(body.fecha1, body.fecha2, body.tipo, responder(res, next));
});

app.post('/estadisticas/getReporte2', soloAdmin2, (req, res, next) => {
	Estadisticas.getDatosReporte2(req.body.fecha1, req.body.fecha2, responder(res, next));
});

app.post('/estadisticas/getReporte3', soloAdmin2, (req, res, next) => {
	Estadisticas.getDatosReporte3(req.body.fecha1, req.body.fecha2, responder(res, next));
});

app.post('/estadisticas/getReporte4', soloAdmin2, (req, res, next) => {
	Estadisticas.getDatosReporte4(req.body.fecha1, req.body.fecha2, responder(res, next));
});

const examenesTecnologo = (req, res, next) => {
	let body = req.body;
	Estadisticas.getExamenesTecnologo(body.fecha1, body.fecha2, body.tecnologo, responder(res, next));
};
app.post('/estadisticas/getExamenesTecnologo', soloAdmin2, examenesTecnologo);
app.get('/estadisticas/getExamenesTecnologo', soloAdmin2, examenesTecnologo);

app.get('/estadisticas/examenPeriodo/:periodo', soloAdmin2, (req, res, next) => {
	let periodo = req.params.periodo;
	if (!/^\d{4,6}$/.test(periodo)) {
		return res.status(400).json({ code: 400, message: 'Período inválido' });
	}
	Estadisticas.getExamenesPorPeriodo(Number(periodo), (err, result) => {
		if(err) {
			return next(err);
		}
		if (Array.isArray(result)) {
			return res.status(400).send("Sin resultados!");
		}
		let mes  = Number.parseInt(periodo.substring(4));

		if (typeof result == "boolean") {
			var archive = new ZipArchive({});
			var output = fs.createWriteStream('./archivo1.zip');

			output.on('close', function() {
				setTimeout(() => {
					fs.rmSync('./zip', { recursive: true, force: true });
				}, 1000);
				setTimeout(() => {
					// Ruta absoluta del zip creado en el directorio de trabajo (multiplataforma)
					res.sendFile(path.resolve('./archivo1.zip'));
				}, 1000);
				setTimeout( () => {
					fs.unlink('./archivo1.zip', (err) => {
						if (err) {
							console.error(err);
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
				if (mes == 0) {
					return res.status(400).json({ code: 400, message: 'Período inválido' });
				}
				res.download('./file_' + periodo +'.csv');
			}).catch(next);
		}
	});
});

app.get('/estadisticas/examenPeriodoPacientes/:periodo', soloAdmin2, (req, res, next) => {
	let periodo = req.params.periodo;
	if (!/^\d{4,6}$/.test(periodo)) {
		return res.status(400).json({ code: 400, message: 'Período inválido' });
	}
	Estadisticas.getExamenesPacientesPorPeriodo(Number(periodo), (err, result) => {
		if(err) {
			return next(err);
		}
		if (Array.isArray(result)) {
			return res.status(400).send("Sin resultados!");
		}
		result.then(() => {
			res.download('./filePaciente_' + periodo +'.csv');
		}).catch(next);
	});
});

module.exports = app;
