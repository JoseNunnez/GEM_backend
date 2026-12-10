// Edición y regeneración del informe de recuento de células endoteliales (CEM530).
//   GET  /cem530/informe/:id  -> datos del examen, paciente, valores guardados e imágenes encontradas
//   POST /cem530/informe/:id  -> valida, genera el PDF, lo sube a la carpeta del examen y guarda los valores
// Solo tecnólogo, admin y admin2 (requireRole deja pasar siempre a admin/admin2).

const express = require('express');
const app = express();
const Examen = require('../modelos/examen');
const Paciente = require('../modelos/paciente');
const { InformeCem530, validarDatos } = require('../modelos/informeCem530');
const { generarInformeCem530 } = require('../utils/informe-cem530-pdf');
const { ROLES, requireRole } = require('../middlewares/auth');
const { normalizarRuta } = require('../utils/rutas-archivos');
const { conSftp } = require('../utils/sftp');
const { logAccion } = require('../utils/log');

const puedeEditar = requireRole(ROLES.TECNOLOGO);

/** Imágenes de la CEM: <algo>_OD_Central.jpg, <algo>_OI_045.jpg, ... (pdfkit solo admite JPG/PNG). */
const REGEX_IMAGEN = /_(OD|OI)_(Central|\d{1,3})\.(jpe?g|png)$/i;

function errorHttp(status, mensaje) {
    const e = new Error(mensaje);
    e.status = status;
    return e;
}

/** Los modelos antiguos devuelven {code, message} por callback; se pasan a Error con status. */
function promesa(fn, ...args) {
    return new Promise((resolve, reject) => fn(...args, (err, res) => {
        if (!err) return resolve(res);
        reject(err instanceof Error ? err : errorHttp(Number(err.code) || 500, err.message || 'Error'));
    }));
}

function edadEn(fnacimiento, fechaIso) {
    if (!fnacimiento) return null;
    const nac = new Date(fnacimiento), ref = new Date(fechaIso);
    if (isNaN(nac) || isNaN(ref)) return null;
    let edad = ref.getFullYear() - nac.getFullYear();
    if (ref.getMonth() < nac.getMonth() || (ref.getMonth() === nac.getMonth() && ref.getDate() < nac.getDate())) edad--;
    return edad >= 0 && edad < 130 ? edad : null;
}

function fechaIso(fecha) {
    const d = new Date(fecha);
    if (isNaN(d)) return null;
    const p = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** "ROLANDO JOSÉ OLIVERA" -> "Rolando Jose Olivera" (mismo formato que el PDF del middleware). */
function nombreArchivo(nombreCompleto) {
    const limpio = nombreCompleto.normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^A-Za-z0-9 ]/g, '').trim().toLowerCase()
        .replace(/\b\w/g, c => c.toUpperCase()).replace(/\s+/g, ' ');
    return `${limpio || 'Paciente'} RCE.pdf`;
}

async function cargarContexto(id) {
    if (!/^\d+$/.test(String(id))) throw errorHttp(400, 'ID de examen inválido');
    const examen = await promesa(Examen.getExamen.bind(Examen), id);
    if (examen.maquina !== 'CEM530') throw errorHttp(409, 'El examen no corresponde a la CEM530');
    if (!examen.path) throw errorHttp(409, 'El examen no tiene carpeta asociada');
    const paciente = await promesa(Paciente.getPacienteByRun.bind(Paciente), examen.ref_paciente);
    const nombre = [paciente.nombre, paciente.apellido_p, paciente.apellido_m].filter(Boolean).join(' ').toUpperCase();
    return {
        examen,
        carpeta: normalizarRuta(examen.path),
        paciente: { run: paciente.run, nombre, edad: edadEn(paciente.fnacimiento, examen.fecha) }
    };
}

/** Busca las imágenes en la carpeta del examen y en sus subcarpetas (un nivel). */
async function buscarImagenes(client, carpeta) {
    const imagenes = { OD: {}, OI: {} };
    let sinIdentificar = 0;
    const revisar = (dir, lista) => {
        for (const f of lista) {
            if (f.type !== '-') continue;
            const m = f.name.match(REGEX_IMAGEN);
            if (m) {
                const pos = /^central$/i.test(m[2]) ? 'Central' : String(Number(m[2]));
                imagenes[m[1].toUpperCase()][pos] = `${dir}/${f.name}`;
            } else if (/\.(jpe?g|png|bmp)$/i.test(f.name)) {
                sinIdentificar++;
            }
        }
    };
    const raiz = await client.list(carpeta);
    revisar(carpeta, raiz);
    for (const d of raiz.filter(f => f.type === 'd' && f.name !== 'sys')) {
        revisar(`${carpeta}/${d.name}`, await client.list(`${carpeta}/${d.name}`));
    }
    return { imagenes, sinIdentificar, pdfs: raiz.filter(f => f.type === '-' && /\.pdf$/i.test(f.name)).map(f => f.name) };
}

app.get('/cem530/informe/:id', puedeEditar, async (req, res, next) => {
    try {
        const { examen, carpeta, paciente } = await cargarContexto(req.params.id);
        const guardado = await InformeCem530.obtener(examen.id);
        const archivos = await conSftp(req.auth.run, client => buscarImagenes(client, carpeta));
        return res.json({
            examen: { id: examen.id, nombre_examen: examen.nombre_examen, fecha: examen.fecha, path: carpeta },
            paciente,
            // null = nunca se ha editado; el front parte con el formulario vacío
            informe: guardado ? guardado.datos : null,
            actualizado: guardado ? { por: guardado.actualizado_por, en: guardado.actualizado_en } : null,
            fechaSugerida: fechaIso(examen.fecha),
            imagenes: archivos.imagenes,
            imagenesSinIdentificar: archivos.sinIdentificar,
            pdfActual: archivos.pdfs.includes(nombreArchivo(paciente.nombre))
                ? `${carpeta}/${nombreArchivo(paciente.nombre)}`
                : (archivos.pdfs[0] ? `${carpeta}/${archivos.pdfs[0]}` : null)
        });
    } catch (err) {
        return next(err);
    }
});

app.post('/cem530/informe/:id', puedeEditar, async (req, res, next) => {
    try {
        const datos = validarDatos(req.body);
        const { examen, carpeta, paciente } = await cargarContexto(req.params.id);
        logAccion(req, '/cem530/informe', examen.id);

        const nombre = nombreArchivo(paciente.nombre);
        const destino = `${carpeta}/${nombre}`;

        const resultado = await conSftp(req.auth.run, async client => {
            const buffers = { OD: {}, OI: {} };
            // Sin imágenes no se descarga nada por SFTP
            if (datos.incluirImagenes) {
                const { imagenes } = await buscarImagenes(client, carpeta);
                for (const ojo of ['OD', 'OI']) {
                    if (!datos.ojos[ojo]) continue;
                    for (const [pos, ruta] of Object.entries(imagenes[ojo])) buffers[ojo][pos] = await client.get(ruta);
                }
            }
            const pdf = await generarInformeCem530({
                paciente, fechaInforme: datos.fechaInforme, incluirImagenes: datos.incluirImagenes,
                incluirParacentral: datos.incluirParacentral,
                ojos: datos.ojos, imagenes: buffers
            });

            // La primera vez se conserva el informe emitido por la máquina como "... (original).pdf".
            // Si el PDF de la máquina tiene otro nombre (único *RCE.pdf de la carpeta), se respalda ese.
            let respaldado = null;
            const pdfs = (await client.list(carpeta)).filter(f => f.type === '-' && /\.pdf$/i.test(f.name)).map(f => f.name);
            const yaRespaldado = pdfs.some(n => /\(original\)\.pdf$/i.test(n));
            const candidatos = pdfs.filter(n => /RCE\.pdf$/i.test(n) && !/\(original\)/i.test(n));
            const actual = pdfs.includes(nombre) ? nombre : (candidatos.length === 1 ? candidatos[0] : null);
            if (actual && !yaRespaldado) {
                respaldado = `${carpeta}/${actual.replace(/\.pdf$/i, ' (original).pdf')}`;
                await client.rename(`${carpeta}/${actual}`, respaldado);
            } else if (actual && actual !== nombre) {
                await client.delete(`${carpeta}/${actual}`);   // ya hay respaldo: se reemplaza por el nuevo nombre
            }
            await client.put(pdf, destino);
            return { respaldado };
        });

        await InformeCem530.guardar(examen.id, datos, req.auth.run);
        return res.json({ pdf: destino, respaldo: resultado.respaldado });
    } catch (err) {
        return next(err);
    }
});

module.exports = app;
