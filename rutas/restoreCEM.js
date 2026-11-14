const express = require('express');
const app = express();
const jwt = require('jsonwebtoken');
const fse = require('fs-extra');
const path = require('path');
const fs = require('fs');


const execSync = require('child_process').exec;


app.post('/cem530/restore', (req, res, next) => {
    const CEMDir = `C:/Users/Administrador/Desktop/CEM`;
    const destDir = `C:/Users/Administrador/Desktop/CEM_XFILES`;

	let body = req.body;
    const srcDir = "C:/Users/Administrador/Desktop/Sistema MD" + body.path;
	let bearer = req.headers.authorization;

    const token = bearer.split(' ');
    const decoded = jwt.verify(token[1],process.env.GEM_JWT_SECRET)
    const text = "["+(new Date()).toLocaleString() +"]["+ decoded.run + "][/RESTAURAR]["+ body.run + "]\n";
    fs.appendFileSync('Logs'+ new Date().toLocaleString('default', { month: 'long' })+'.txt', text);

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
            return console.log('Unable to scan directory: ' + err);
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

app.post('/cem530/reissue', (req, res, next) => {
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