const express = require('express');
const app = express();
const fs = require('fs');
const multer = require('multer');
var builder = require("xmlbuilder");
const cors = require('cors');
var archiver = require('archiver');
const Client = require('ssh2-sftp-client');
var rimraf = require("rimraf");
var Blob = require('blob');
const jwt = require('jsonwebtoken');
const Examen = require('../modelos/examen');
const Paciente = require('../modelos/paciente');
const { decrypt, encrypt } = require('vigenere-cipher');
var aes256 = require('aes256');

const config = {
    host: process.env.GEM_SFTP_HOST,
    port: process.env.GEM_SFTP_PORT,
    username: process.env.GEM_SFTP_USER,
    password: process.env.GEM_SFTP_PASSWORD
};

const clientList = process.env.GEM_SFTP_USERS;

const sftp = new Client;

app.use(cors({ credentials: true }));


let upload = multer();

app.post('/files/uploadFull', upload.single('uploadFile'), (req, res, next) => {
    console.log("Subiendo_full");
    console.log(req.query);
    let run = req.query.run;
    let maquina = req.query.maquina;
    let fecha = req.query.fecha;
    let nombreExamen = req.query.nombre;

    let file = req.file;
    let remoteDir = '/sys/' + run + "/" + maquina + "/" + fecha;
    if (nombreExamen === "Angiografía retinal") {
        remoteDir += '/Angiografía'
    }
    else if (nombreExamen === "Retinografía") {
        remoteDir += '/Retinografía'
    }
    else if (nombreExamen === "Autofluorescencia (FAF)") {
        remoteDir += '/Autofluorescencia'
    }
    else if (nombreExamen === "Fotografía de Papila") {
        remoteDir += '/Papila'
    }
    else if (nombreExamen === "OCT Spectralis de mácula") {
        remoteDir += '/Macula'
    }
    else if (nombreExamen === "OCT Spectralis de papilas") {
        remoteDir += '/Papilas'
    }
    else if (nombreExamen === "OCT polo anterior") {
        remoteDir += '/Polo'
    }
    else if (nombreExamen === "Angiografía OCT") {
        remoteDir += '/Angiografia'
    }
    else if (nombreExamen === "Test sobrecarga hídrica") {
        remoteDir += '/Sobrecarga'
    }
    else if (nombreExamen === "Cuantificación de lagrimación (Test de Schimer)") {
        remoteDir += '/Cuantificación'
    }
    else if (nombreExamen === "Diploscopía cuantitativa") {
        remoteDir += '/Diploscopía'
    }
    else if (nombreExamen === "Exploración sensoriomotora") {
        remoteDir += '/Exploración'
    } else if (nombreExamen === "Vía lagrimal") {
        remoteDir += '/Via';
    } else if (nombreExamen === "Anterion") {
        remoteDir += '/Anterion';
    } else if (nombreExamen === "Test de Teller") {
        remoteDir += '/Teller';
    } else if (nombreExamen === "Campimetría de Goldman") {
        remoteDir += '/Goldman';
    } else if (nombreExamen === "Corvis") {
        remoteDir += '/Corvis';
    }

    remoteDir += "/" + file.originalname;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }
    stfp = new Client();
    sftp.connect(config)
        .then(() => {
            return sftp.put(file.buffer, remoteDir);
        })
        .then(resp => {
            if (sftp.exists) sftp.end();
            return res.json(resp);
        })
        .catch(err => {
            console.error(err.message);
            if (sftp.exists) sftp.end();
            return res.end(null);
        });
});

app.post('/files/upload', upload.single('uploadFile'), (req, res, next) => {

    let path = req.query.path;
    console.log("SUBIENDO! " + path);
    let file = req.file;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    path += "/" + file.originalname;
    client = new Client();
    client.connect(config)
        .then(() => {
            return client.put(file.buffer, path);
        })
        .then(resp => {
            console.log(resp);
            if (client.exists) client.end();
            return res.json(resp);
        })
        .catch(err => {
            console.error(err.message);
            if (client.exists) client.end();
            return res.end(null);
        });
});

app.post('/files/createFolder', (req, res, next) => {
    let run = req.body.run;
    let fecha = req.body.fecha;
    let maquina = req.body.maquina;
    let nombreExamen = req.body.nombre;
    let remoteDir = '/sys/' + run + "/" + maquina + "/" + fecha;

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    if (nombreExamen === "Angiografía retinal") {
        remoteDir += '/Angiografía'
    }
    else if (nombreExamen === "Retinografía") {
        remoteDir += '/Retinografía'
    }
    else if (nombreExamen === "Autofluorescencia (FAF)") {
        remoteDir += '/Autofluorescencia'
    }
    else if (nombreExamen === "Fotografía de Papila") {
        remoteDir += '/Papila'
    }
    else if (nombreExamen === "OCT Spectralis de mácula") {
        remoteDir += '/Macula'
    }
    else if (nombreExamen === "OCT Spectralis de papilas") {
        remoteDir += '/Papilas'
    }
    else if (nombreExamen === "OCT polo anterior") {
        remoteDir += '/Polo'
    }
    else if (nombreExamen === "Angiografía OCT") {
        remoteDir += '/Angiografia'
    }
    else if (nombreExamen === "Test sobrecarga hídrica") {
        remoteDir += '/Sobrecarga'
    }
    else if (nombreExamen === "Cuantificación de lagrimación (Test de Schimer)") {
        remoteDir += '/Cuantificación'
    }
    else if (nombreExamen === "Diploscopía cuantitativa") {
        remoteDir += '/Diploscopía'
    }
    else if (nombreExamen === "Exploración sensoriomotora") {
        remoteDir += '/Exploración'
    } else if (nombreExamen === "Vía lagrimal") {
        remoteDir += '/Via'
    } else if (nombreExamen === "Anterion") {
        remoteDir += '/Anterion';
    } else if (nombreExamen === "Test de Teller") {
        remoteDir += '/Teller';
    } else if (nombreExamen === "Campimetría de Goldman") {
        remoteDir += '/Goldman';
    } else if (nombreExamen === "Corvis") {
        remoteDir += '/Corvis';
    }

    stfp = new Client();
    sftp.connect(config)
        .then(() => {
            return sftp.mkdir(remoteDir, true);
        })
        .then(resp => {
            if (sftp.exists) sftp.end();
            return res.json(resp);
        })
        .catch(err => {
            console.error(err.message);
            if (sftp.exists) sftp.end();
            return res.end(null);

        });
});


app.post('/files/all', (req, res, next) => {

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    stfp = new Client();
    let body = req.body;
    sftp.connect(config)
        .then(() => {
            return sftp.list(body.directorio);
        })
        .then(data => {
            let listaArchivos = [];
            data.forEach(file => {
                let directorio = true;
                let path = body.directorio + "/" + file.name;
                let extension = "";
                let nombre = file.name.split(".");
                if (nombre.length > 1) {
                    directorio = false;
                    extension = nombre[nombre.length - 1];
                }
                if (extension != "xml") {
                    listaArchivos.push({
                        nombre: file.name,
                        extension: extension,
                        path: path,
                        directorio: directorio
                    });
                }
            });
            if (sftp.exists) sftp.end();
            return res.json(listaArchivos);
        })
        .catch(err => {
            console.error(err);
            console.error(config);
            if (sftp.exists) sftp.end();
            return res.json(null);
        });

});

app.post('/files/download', (req, res, next) => {
    filePath = req.body.path;
    console.log(filePath);

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    sftp.connect(config)
        .then(() => {
            return sftp.get(filePath);
        })
        .then(response => {
            if (sftp.exists) sftp.end();
            return res.end(response);

        })
        .catch(err => {
            console.error(err.message);
            if (sftp.exists) sftp.end();
            return res.end(null);
        });
});

app.post('/files/delete', (req, res, next) => {
    filePath = req.body.path;
    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET)
    const text = "[" + (new Date()).toLocaleString() + "][" + decoded.run + "][/files/delete][" + filePath + "]\n";
    fs.appendFileSync('Logs' + new Date().toLocaleString('default', { month: 'long' }) + '.txt', text);
    console.log(filePath);

    sftp.connect(config)
        .then(() => {
            return sftp.delete(filePath);
        })
        .then(response => {
            if (sftp.exists) sftp.end();
            return res.json(response);
        })
        .catch(err => {
            console.error(err.message);
            if (sftp.exists) sftp.end();
            res.end(null);

        });
});

app.post('/files/deleteDir', (req, res, next) => {
    filePath = req.body.path;
    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET)
    const text = "[" + (new Date()).toLocaleString() + "][" + decoded.run + "][/files/deleteDir][" + filePath + "]\n";
    fs.appendFileSync('Logs' + new Date().toLocaleString('default', { month: 'long' }) + '.txt', text);
    console.log("Delete dir: " + filePath);

    if (filePath.includes('/')) {
        sftp.connect(config)
            .then(() => {
                return sftp.rmdir(filePath, true);
            })
            .then(response => {
                if (sftp.exists) sftp.end();
                return res.json(response);
            })
            .catch(err => {
                console.error(err.message);
                if (sftp.exists) sftp.end();
                return res.end(null);
            });
    } else {
        res.json(null);
    }
});

app.post('/files/getZZZip2', (req, res, next) => {

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    path = req.body.path;
    let name = path.split("/")[2];
    console.log("NUEVO ZIP: " .path);
    if (fs.existsSync(__dirname + "/" + name + "/")) {
        rimraf.sync(__dirname + "/" + name);
    }
    fs.mkdirSync(__dirname + "/" + name + "/");

    sftp.connect(config)
        .then(() => {
            return sftp.downloadDir(path, __dirname + "/" + name);
        })
        .then(response => {
            setTimeout(() => {
                console.log("Response: ", response);
                var archive = archiver.create('zip', {});
                var output = fs.createWriteStream(__dirname + "/" + name + '.zip');

                output.on('close', function () {
                    console.log(archive.pointer() + ' total bytes');
                    console.log('archiver has been finalized and the output file descriptor has closed.');
                    setTimeout(() => {
                        rimraf.sync(__dirname + "/" + name);
                    }, 1000);
                    setTimeout(() => {
                        res.sendFile(__dirname + "/" + name + '.zip');
                    }, 1000);
                    setTimeout(() => {
                        fs.unlink(__dirname + "/" + name + '.zip', (err) => {
                            if (err) {
                                console.error(err);
                                return;
                            }
                        });
                    }, 2000);
                });

                archive.pipe(output);

                console.log(__dirname + "/" + name + '.zip');

                archive
                    .directory(__dirname + "/" + name, false)
                    .finalize();
            }, 2000);
        })
        .then(() => {
            return sftp.end();
        })
        .catch(err => {
            console.error(err.message);
            if (sftp.exists) sftp.end();
            return res.end(null);
        });
});


app.post('/files/getZip', (req, res, next) => {

    let bearer = req.headers.authorization;
    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1], process.env.GEM_JWT_SECRET);
    if (clientList.includes(decoded.run)) {
        config.username = decoded.run;
        console.log("new config: ", config);
    }

    folderPath = req.body.path;
    let name = folderPath.split("/")[2];
    console.log("nuevooo zip" + folderPath);
    folderPath = 'F:\Sistema MD' + folderPath;
    // Archivo ZIP de salida
    const zipFilePath = name + '.zip';

    // Crear un archivo ZIP
    const output = fs.createWriteStream(zipFilePath);
    const archive = archiver('zip', {
        zlib: { level: 9 } // Nivel de compresión
    });

    output.on('close', () => {
        console.log(archive.pointer() + ' total bytes');
        console.log('archiver ha finalizado y se ha creado el archivo zip.');
        res.download(zipFilePath, (err) => {
            // Eliminar el archivo ZIP después de enviar la respuesta
            fs.unlinkSync(zipFilePath);
        });
    });

    archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
            console.warn('Archivo o directorio inexistente:', err);
        } else {
            // Manejar otros errores
            throw err;
        }
    });

    archive.on('error', (err) => {
        throw err;
    });

    // Agregar la carpeta al archivo ZIP
    archive.directory(folderPath, false);

    // Pipiar la salida al archivo ZIP
    archive.pipe(output);

    // Finalizar y cerrar el archivo ZIP
    archive.finalize();
});

app.post('/files/sendXML', (req, res, next) => {
    let body = req.body;
    console.log(body.info);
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

    console.log(xml);
    console.log(body.path);
    fs.writeFile("C:/Users/Administrador/Desktop/CX-1/archivo.xml", xml, function (err) {
        if (err) {
            console.log(err);
            return res.json(false);
        }
        console.log("The file was saved!");
        return res.json(true);
    });
});


app.post('/getCipherRun', (req, res, next) => {
    const replaceArray = ['t', 'k', 'w', 'x', 'n', 'z', 'm', 'y', 'r', 'f'];
    let body = req.body;
    let normalizedText = "";
    const text = body.run.replace('-', '')
    console.log(text);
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
    console.log("GET EXAMENES PACIENTE");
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
    console.log(run);
    //validar run correcto
    if (!Fn.validaRut(run)) {
        return res.status(400).send("RUT erróneo");
    }
    console.log(run);
    //validar si esta en el sistema
    Paciente.getPacienteByRun(run, (err, paciente) => {
        if (err) {
            return next(err);
        }
        console.log(paciente);
        if (!!paciente) {
            Examen.getExamenesPaciente(run, (err, result) => {
                if (err) {
                    return next(err)
                }
                result.forEach(examen => {
                    examen.path = aes256.encrypt(process.env.GEM_KEY_AES, examen.path);
                });
                console.log(result.length);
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