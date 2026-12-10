const express = require('express');
const app = express();
const fs = require('fs');
const multer = require('multer');
var builder = require("xmlbuilder");
const cors = require('cors');
const { ZipArchive } = require('archiver');
const Examen = require('../modelos/examen');
const Paciente = require('../modelos/paciente');
const { decrypt, encrypt } = require('vigenere-cipher');
var aes256 = require('aes256');
const { ROLES_ESCRITURA, requireRole } = require('../middlewares/auth');
const { normalizarRuta, resolverRutaLocal, validarSegmento, RutaInvalidaError } = require('../utils/rutas-archivos');
const { conSftp, esTimeout } = require('../utils/sftp');
const { logAccion } = require('../utils/log');

app.use(cors({ credentials: true }));

let upload = multer();

const puedeEscribir = requireRole(...ROLES_ESCRITURA);

// Subcarpeta según el nombre del examen
const SUBCARPETAS_EXAMEN = {
    "Angiografía retinal": 'Angiografía',
    "Retinografía": 'Retinografía',
    "Autofluorescencia (FAF)": 'Autofluorescencia',
    "Fotografía de Papila": 'Papila',
    "OCT Spectralis de mácula": 'Macula',
    "OCT Spectralis de papilas": 'Papilas',
    "OCT polo anterior": 'Polo',
    "Angiografía OCT": 'Angiografia',
    "Test sobrecarga hídrica": 'Sobrecarga',
    "Cuantificación de lagrimación (Test de Schimer)": 'Cuantificación',
    "Diploscopía cuantitativa": 'Diploscopía',
    "Exploración sensoriomotora": 'Exploración',
    "Vía lagrimal": 'Via',
    "Anterion": 'Anterion',
    "Test de Teller": 'Teller',
    "Campimetría de Goldman": 'Goldman',
    "Corvis": 'Corvis'
};

/** /sys/{run}/{maquina}/{fecha}[/{subcarpeta}] validando cada segmento */
function carpetaExamen(run, maquina, fecha, nombreExamen) {
    let remoteDir = '/sys/' + validarSegmento(run) + "/" + validarSegmento(maquina) + "/" + validarSegmento(fecha);
    if (Object.prototype.hasOwnProperty.call(SUBCARPETAS_EXAMEN, nombreExamen)) {
        remoteDir += '/' + SUBCARPETAS_EXAMEN[nombreExamen];
    }
    return normalizarRuta(remoteDir);
}

function errorSftp(res, next, err) {
    if (err instanceof RutaInvalidaError) {
        return next(err);
    }
    console.error(err.message);
    if (res.headersSent) {
        return res.destroy(err);
    }
    if (esTimeout(err)) {
        return res.status(504).json({ code: 504, message: 'Tiempo de espera agotado en la operación de archivos' });
    }
    return res.status(500).json({ code: 500, message: 'Error en la operación de archivos' });
}

function archivoRequerido(req) {
    if (!req.file) {
        throw new RutaInvalidaError('Debe adjuntar un archivo');
    }
    return validarSegmento(req.file.originalname);
}

app.post('/files/uploadFull', puedeEscribir, upload.single('uploadFile'), async (req, res, next) => {
    try {
        const nombreArchivo = archivoRequerido(req);
        const remoteDir = carpetaExamen(req.query.run, req.query.maquina, req.query.fecha, req.query.nombre);
        const resp = await conSftp(req.auth.run, client => client.put(req.file.buffer, remoteDir + "/" + nombreArchivo));
        return res.json(resp);
    } catch (err) {
        return errorSftp(res, next, err);
    }
});

app.post('/files/upload', puedeEscribir, upload.single('uploadFile'), async (req, res, next) => {
    try {
        const nombreArchivo = archivoRequerido(req);
        const destino = normalizarRuta(req.query.path) + "/" + nombreArchivo;
        const resp = await conSftp(req.auth.run, client => client.put(req.file.buffer, destino));
        return res.json(resp);
    } catch (err) {
        return errorSftp(res, next, err);
    }
});

app.post('/files/createFolder', puedeEscribir, async (req, res, next) => {
    try {
        const body = req.body;
        const remoteDir = carpetaExamen(body.run, body.maquina, body.fecha, body.nombre);
        const resp = await conSftp(req.auth.run, client => client.mkdir(remoteDir, true));
        return res.json(resp);
    } catch (err) {
        return errorSftp(res, next, err);
    }
});


app.post('/files/all', async (req, res, next) => {
    let body = req.body;
    try {
        const directorio = normalizarRuta(body.directorio);
        const data = await conSftp(req.auth.run, client => client.list(directorio));
        let listaArchivos = [];
        data.forEach(file => {
            // type 'd' = directorio (antes se deducía por el punto en el nombre:
            // una carpeta "v1.2" pasaba por archivo y un archivo sin extensión por carpeta)
            const directorio = file.type === 'd';
            const path = body.directorio + "/" + file.name;
            const partes = file.name.split(".");
            const extension = !directorio && partes.length > 1 ? partes[partes.length - 1] : "";
            if (extension.toLowerCase() != "xml") {
                listaArchivos.push({
                    nombre: file.name,
                    extension: extension,
                    path: path,
                    directorio: directorio,
                    // Opcionales: el frontend los muestra si vienen
                    tamanio: directorio ? undefined : file.size,
                    modificado: file.modifyTime
                });
            }
        });
        return res.json(listaArchivos);
    } catch (err) {
        return errorSftp(res, next, err);
    }
});

app.post('/files/download', async (req, res, next) => {
    try {
        const filePath = normalizarRuta(req.body.path);
        const response = await conSftp(req.auth.run, client => client.get(filePath));
        return res.end(response);
    } catch (err) {
        return errorSftp(res, next, err);
    }
});

/**
 * Valida que la ruta a eliminar pertenezca a la carpeta de un examen existente.
 */
async function rutaDeExamen(ruta) {
    const normalizada = normalizarRuta(ruta);
    if (!(await Examen.rutaPerteneceAExamen(normalizada))) {
        const e = new Error('La ruta no pertenece a un examen existente');
        e.status = 403;
        throw e;
    }
    return normalizada;
}

app.post('/files/delete', puedeEscribir, async (req, res, next) => {
    logAccion(req, '/files/delete', req.body.path);
    try {
        const filePath = await rutaDeExamen(req.body.path);
        const response = await conSftp(req.auth.run, client => client.delete(filePath));
        return res.json(response);
    } catch (err) {
        if (err.status === 403) return next(err);
        return errorSftp(res, next, err);
    }
});

app.post('/files/deleteDir', puedeEscribir, async (req, res, next) => {
    logAccion(req, '/files/deleteDir', req.body.path);
    try {
        const filePath = await rutaDeExamen(req.body.path);
        const response = await conSftp(req.auth.run, client => client.rmdir(filePath, true));
        return res.json(response);
    } catch (err) {
        if (err.status === 403) return next(err);
        return errorSftp(res, next, err);
    }
});

app.post('/files/getZip', (req, res, next) => {
    let carpeta;
    try {
        carpeta = resolverRutaLocal(process.env.GEM_EXAMENES_DIR, req.body.path);
    } catch (err) {
        return next(err);
    }
    if (!fs.existsSync(carpeta) || !fs.statSync(carpeta).isDirectory()) {
        return res.status(404).json({ code: 404, message: 'La carpeta no existe' });
    }

    // /sys/{RUN}/... → el zip se llama {RUN}.zip
    const name = normalizarRuta(req.body.path).split("/")[2];
    const archive = new ZipArchive({
        zlib: { level: 9 } // Nivel de compresión
    });

    archive.on('warning', (err) => {
        console.warn('Advertencia al crear zip:', err);
    });
    archive.on('error', (err) => {
        console.error('Error al crear zip:', err);
        if (!res.headersSent) {
            res.status(500).json({ code: 500, message: 'Error al generar el zip' });
        } else {
            res.destroy(err);
        }
    });

    res.attachment(name + '.zip');
    archive.pipe(res);
    archive.directory(carpeta, false);
    archive.finalize();
});

app.post('/files/sendXML', puedeEscribir, (req, res, next) => {
    let body = req.body;
    try {
        normalizarRuta(body.path);
    } catch (err) {
        return next(err);
    }
    var xml = builder.create('root')
        .ele('datos')
        .ele('run', body.run).up()
        .ele("fecha", body.fecha).up()
        .ele("nombre", body.nombre).up()
        .ele("medico", body.medico).up()
        .ele("tecnologo", body.tecnologo).up()
        .ele("path", body.path).up()
        .up()
        .end({ pretty: true });

    fs.writeFile(process.env.GEM_XML_OUTPUT_PATH, xml, function (err) {
        if (err) {
            console.log(err);
            return res.status(500).json(false);
        }
        return res.json(true);
    });
});


app.post('/getCipherRun', (req, res, next) => {
    const replaceArray = ['t', 'k', 'w', 'x', 'n', 'z', 'm', 'y', 'r', 'f'];
    let body = req.body;
    let normalizedText = "";
    const text = body.run.replace('-', '')
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        normalizedText += replaceArray[c];
    }
    const cipher = encrypt(normalizedText, 'sWjPlKjhYZRTtXggWRPTvN');

    res.json(cipher);
});

app.post('/getExamenesPaciente', (req, res, next) => {
    const replaceArray = ['t', 'k', 'w', 'x', 'n', 'z', 'm', 'y', 'r', 'f'];
    let body = req.body;
    const decrypter = decrypt(body.codigo, 'sWjPlKjhYZRTtXggWRPTvN');
    let run = "";
    for (let i = 0; i < decrypter.length; i++) {
        const c = decrypter[i];
        run += replaceArray.indexOf(c);
    }
    //validar que sea numero
    if (!!!Number(run)) {
        return res.status(400).send("Código erróneo");
    }

    run = run.substr(0, run.length - 1) + '-' + run.substr(-1);
    //validar run correcto
    if (!Fn.validaRut(run)) {
        return res.status(400).send("RUT erróneo");
    }
    //validar si esta en el sistema
    Paciente.getPacienteByRun(run, (err, paciente) => {
        if (err) {
            return next(err);
        }
        if (!!paciente) {
            Examen.getExamenesPaciente(run, (err, result) => {
                if (err) {
                    return next(err)
                }
                result.forEach(examen => {
                    examen.path = aes256.encrypt(process.env.GEM_KEY_AES, examen.path);
                });
                return res.json({ datosPaciente: paciente, examenes: result });
            });

        } else {
            return res.status(400).send("Uusario no registrado");
        }
    });
});

var Fn = {
    // Valida el rut con su cadena completa "XXXXXXXX-X"
    validaRut: function (rutCompleto) {
        if (!/^[0-9]+[-|‐]{1}[0-9kK]{1}$/.test(rutCompleto))
            return false;
        var tmp = rutCompleto.split('-');
        var digv = tmp[1];
        var rut = tmp[0];
        if (digv == 'K') digv = 'k';
        return (Fn.dv(rut) == digv);
    },
    dv: function (T) {
        var M = 0, S = 1;
        for (; T; T = Math.floor(T / 10))
            S = (S + T % 10 * (9 - M++ % 6)) % 11;
        return S ? S - 1 : 'k';
    }
}
module.exports = app;
