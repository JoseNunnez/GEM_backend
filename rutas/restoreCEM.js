const express = require('express');
const app = express();
const fse = require('fs-extra');
const fs = require('fs');
const { requireSuperadmin } = require('../middlewares/auth');
const { resolverRutaLocal } = require('../utils/rutas-archivos');
const { logAccion } = require('../utils/log');


const execSync = require('child_process').exec;

const CEM_SISTEMA_MD_DIR = process.env.GEM_CEM_SISTEMA_MD_DIR || "C:/Users/Administrador/Desktop/Sistema MD";

app.post('/cem530/restore', requireSuperadmin, (req, res, next) => {
    const CEMDir = `C:/Users/Administrador/Desktop/CEM`;
    const destDir = `C:/Users/Administrador/Desktop/CEM_XFILES`;

	let body = req.body;
    // El RUN filtra archivos por prefijo: si viniera vacío movería todos los archivos de CEM
    if (typeof body.run !== 'string' || !/^\d{1,9}-[\dkK]$/.test(body.run)) {
        return res.status(400).json({ code: 400, message: 'RUN inválido' });
    }
    let srcDir;
    try {
        srcDir = resolverRutaLocal(CEM_SISTEMA_MD_DIR, body.path);
    } catch (err) {
        return next(err);
    }
    // Verificar antes de detener el middleware java
    if (!fs.existsSync(srcDir)) {
        return res.status(404).json({ code: 404, message: 'No se encontró la carpeta del examen' });
    }
    logAccion(req, '/RESTAURAR', body.run);

    execSync('taskkill /FI "WINDOWTITLE eq Middleware java" /F')
    //passsing directoryPath and callback function
    fs.readdir(CEMDir, function (err, files) {
        //handling error
        if (err) {
            return console.log('Unable to scan directory: ' + err);
        } 
        //listing all files using forEach
        files.forEach(function (file) {
            // Do whatever you want to do with the file
            console.log(file);
            if (file.includes(body.run.split('-')[0])) {
                fse.move(CEMDir+'/'+file, destDir+'/'+file, function (err) {
                  if (err) {
                    console.error(err);   
                  } else {
                    console.log("success! move1");
                  }
                });
            }
        });
    });

    //passsing directoryPath and callback function
    fs.readdir(srcDir, function (err, files) {
        //handling error
        if (err) {
            console.log('Unable to scan directory: ' + err);
            return res.status(404).json({ code: 404, message: 'No se encontró la carpeta del examen' });
        }
        //listing all files using forEach
        files.forEach(function (file) {
            // Do whatever you want to do with the file
            console.log(file);
            fse.move(srcDir+'/'+file, destDir+'/'+file,{overwrite: true}, function (err) {
              if (err) {
                console.error(err);   
              } else {
                console.log("success! move2");

                //passsing directoryPath and callback function
                fs.readdir(destDir+'/'+file, function (err, fls) {
                    //handling error
                    if (err) {
                        return console.log('Unable to scan directory: ' + err);
                    } 
                    //listing all files using forEach
                    fls.forEach(function (f) {
                        // Do whatever you want to do with the file
                        console.log(f);
                        fse.move(destDir+'/'+file+'/'+f, destDir+'/'+f, function (err) {
                          if (err) {
                            console.error(err);   
                          } else {
                            console.log("success! move3");
                          }
                        });
                    });
                });
              }
            });
        });
        setTimeout(()=> {

            execSync(`cd "C:/Users/Administrador/Desktop/MD/src" && start "Middleware java" java -cp .;../Librerias/* md.Main & exit`);
            res.json(true);
        }, 3000);
    });

});

app.post('/cem530/reissue', requireSuperadmin, (req, res, next) => {
    logAccion(req, '/REEMITIR', '-');
    const dir = `C:/Users/Administrador/Desktop/CEM_XFILES`;
    const CEMDir = "C:/Users/Administrador/Desktop/CEM";
    fs.readdir(dir, function (err, files) {
        //handling error
        if (err) {
            return console.log('Unable to scan directory: ' + err);
        } 
        console.log("archivos",files.sort().reverse());
        files.sort().reverse().forEach(function (file) {
            // Do whatever you want to do with the file
            console.log(file);
            if (file.includes('.') && !file.includes('.pdf')) {
                fs.copyFile(dir+'/'+file, CEMDir+'/'+file, function (err) {
                    if (err) {
                        console.error(err);   
                    } else {
                        console.log("success! to CEM");
                    }
                });
            }
        });
    });
    setTimeout(()=> {
           fs.readdir(dir, function (err, files) {
            //handling error
            if (err) {
                return console.log('Unable to scan directory: ' + err);
            } 
            console.log("archivos",files.sort().reverse());
            files.forEach(function (file) {
                if (file.includes('.')) {
                    fs.unlink(dir+'/'+file, (err) => {
                        if (err) {
                            console.log("eliminado!");
                        } else {
                            console.log("error al eliminar!");
                        }
                    });
                } else {
                    fs.rmdirSync(dir+'/'+file);
                }
                
            });
            res.json(true);
        });
    }, 35000);
});


module.exports = app;