// Genera el PDF del "Recuento de células endoteliales" (Nidek CEM-530) replicando el
// informe que emite el middleware de Centrovisión (tamaño carta, Arial/Helvetica):
// página de resultados y, opcionalmente, una página de imágenes por ojo.
// Coordenadas en puntos (612 x 792), medidas sobre un informe real.

const fs = require('fs');
const PDFDocument = require('pdfkit');

const POSICIONES = ['Central', '0', '45', '90', '135', '180', '225', '270', '315'];
const ZONAS = ['0', '45', '90', '135', '180', '225', '270', '315'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Logo (PNG/JPG) del encabezado. Sin él se dibuja una aproximación vectorial. */
const LOGO = process.env.GEM_INFORME_LOGO;
const PIE_TITULO = process.env.GEM_INFORME_PIE || 'Instituto Oftalmológico CENTROVISIÓN';
const PIE_DIRECCION = process.env.GEM_INFORME_PIE_DIRECCION
    || 'Av. Las Rastras N° 2925, Talca • Fono: (71) 2422017 • centrovisiontalca@gmail.com';

const ANCHO = 612, ALTO = 792;
const NAVY = '#1b2a4a';
const TEAL = '#29a9c4';
const CELESTE_CABECERA = '#c9dcf5';

/** Columnas de las tablas: etiqueta | ojo derecho | ojo izquierdo. */
const COL = [76, 308.5, 434.7, 559];
const ALTO_FILA = 14.8;

const FILAS = [
    ['Número de células (NUM)', o => `${o.NUM} células`],
    ['Tamaño mínimo (MIN)', o => `${o.MIN} µm²`],
    ['Tamaño máximo (MAX)', o => `${o.MAX} µm²`],
    ['Tamaño promedio (AVG)', o => `${o.AVG} µm²`],
    ['Desviación estándar del área celular (SD)', o => `${o.SD} µm²`],
    ['Coeficiente de variación celular (CV)', o => `${o.CV}%`],
    ['Densidad celular (CD)', o => `${o.CD} célula/mm²`],
    ['Hexagonalidad (HEX)', o => `${o.HEX}%`],
    ['Grosor corneal (CT)', o => `${o.CT} µm`]
];

const FILAS_PARACENTRAL = [
    ['Número de células (NUM)', p => `${p.NUM} células`],
    ['Densidad celular (CD)', p => `${p.CD} célula/mm²`],
    ['Coeficiente de variación celular (CV)', p => `${p.CV}%`],
    ['Hexagonalidad (HEX)', p => `${p.HEX}%`]
];

/** Encabezado compacto: título en la línea del logo y datos del paciente en una sola fila. */
const ENCABEZADO = { titulo: 40, paciente: 84, seccion: 118, tabla: 132 };

/**
 * Posiciones del bloque de anillos (mismas medidas del informe original).
 * `normal` = solo tabla central; `conParacentral` = con la tabla de la zona paracentral.
 */
const LAYOUT = {
    normal: {
        titulo: 306, unidad: 322.6, nombreOjo: 350.4, grado90: 380, cy: 473.4, R: 78.6, r: 39.3,
        grado270: 564.8, divisor: [344.4, 577.4], firma: 696.2
    },
    conParacentral: {
        tituloTabla: 302, tabla: 317,
        titulo: 413, unidad: 429, nombreOjo: 452, grado90: 477, cy: 572, R: 78.6, r: 39.3,
        grado270: 666, divisor: [446, 676], firma: 700
    }
};

function fechaLarga(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${MESES[m - 1]} ${y}`;
}

/** Texto centrado verticalmente en `y` (baseline middle). */
function texto(doc, t, x, y, { tam = 10, bold = false, ancho, align = 'left', color = '#000' } = {}) {
    doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(tam).fillColor(color);
    const opc = { lineBreak: false, baseline: 'middle' };
    if (ancho) { opc.width = ancho; opc.align = align; }
    const xi = !ancho ? x : align === 'center' ? x - ancho / 2 : align === 'right' ? x - ancho : x;
    doc.text(t, xi, y, opc);
}

function logo(doc) {
    if (LOGO && fs.existsSync(LOGO)) {
        doc.image(LOGO, 26, 24.5, { fit: [154, 31], valign: 'center' });
        return;
    }
    // Aproximación del logo (configure GEM_INFORME_LOGO con la imagen real)
    const cx = 38.6, cy = 40;
    doc.lineWidth(0.7).strokeColor(TEAL);
    for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2, largo = i % 2 ? 10 : 15;
        doc.moveTo(cx + 3 * Math.cos(a), cy + 3 * Math.sin(a)).lineTo(cx + largo * Math.cos(a), cy + largo * Math.sin(a)).stroke();
    }
    let x = 54;
    for (const [t, color] of [['CENTR', NAVY], ['O', TEAL], ['VISION', NAVY]]) {
        doc.font('Helvetica-Bold').fontSize(15).fillColor(color).text(t, x, 26, { lineBreak: false });
        x += doc.widthOfString(t);
    }
    doc.lineWidth(0.6).strokeColor(TEAL).moveTo(54, 43).lineTo(x, 43).stroke();
    texto(doc, 'O F T A L M O L O G I A   D E   A V A N Z A D A', 55, 49, { tam: 5.2, color: NAVY });
}

function pie(doc) {
    doc.lineWidth(0.8).strokeColor('#000').moveTo(19.3, 749).lineTo(588, 749).stroke();
    texto(doc, PIE_TITULO, 21.9, 758.5, { tam: 8.9, bold: true });
    texto(doc, PIE_DIRECCION, 21.9, 774, { tam: 9.2 });
}

/** Tabla con cabecera celeste "Ojo Derecho | Ojo Izquierdo" (sin borde en la esquina); `null` = "—". */
function tabla(doc, top, filas, od, oi) {
    const n = filas.length + 1;
    const cx1 = (COL[1] + COL[2]) / 2, cx2 = (COL[2] + COL[3]) / 2, w = COL[2] - COL[1] - 4;
    const medio = i => top + ALTO_FILA * i + ALTO_FILA / 2 + 0.5;
    doc.rect(COL[1], top, COL[3] - COL[1], ALTO_FILA).fill(CELESTE_CABECERA);
    texto(doc, 'Ojo Derecho', cx1, medio(0), { ancho: w, align: 'center' });
    texto(doc, 'Ojo Izquierdo', cx2, medio(0), { ancho: w, align: 'center' });
    filas.forEach(([etiqueta, valor], i) => {
        const y = medio(i + 1);
        texto(doc, etiqueta, COL[0] + 4.5, y);
        texto(doc, od ? valor(od) : '—', cx1, y, { ancho: w, align: 'center' });
        texto(doc, oi ? valor(oi) : '—', cx2, y, { ancho: w, align: 'center' });
    });
    doc.lineWidth(0.7).strokeColor('#000');
    for (let i = 0; i <= n; i++) {
        doc.moveTo(i === 0 ? COL[1] : COL[0], top + ALTO_FILA * i).lineTo(COL[3], top + ALTO_FILA * i).stroke();
    }
    COL.forEach((x, i) => doc.moveTo(x, i === 0 ? top + ALTO_FILA : top).lineTo(x, top + ALTO_FILA * n).stroke());
}

/** Sector de anillo como path SVG (ángulos en grados, 0° a la derecha, antihorario). */
function sector(cx, cy, R, r, desde, hasta) {
    const p = (rad, g) => {
        const a = -g * Math.PI / 180;
        return `${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
    };
    return `M ${p(R, desde)} A ${R} ${R} 0 0 0 ${p(R, hasta)} L ${p(r, hasta)} A ${r} ${r} 0 0 1 ${p(r, desde)} Z`;
}

function anillo(doc, cx, ojo, nombre, L) {
    const { cy, R, r } = L;
    texto(doc, nombre, cx - 4.5, L.nombreOjo, { ancho: 120, align: 'center' });
    texto(doc, '90°', cx, L.grado90, { ancho: 40, align: 'center' });
    texto(doc, '270°', cx, L.grado270, { ancho: 40, align: 'center' });
    texto(doc, '180°', cx - R - 23, cy, { ancho: 40, align: 'center' });
    texto(doc, '0°', cx + R + 19, cy, { ancho: 40, align: 'center' });
    const tam = R > 70 ? 10 : 8.5;
    for (const z of ZONAS) {
        const g = Number(z);
        // Relleno con degradado radial (como el informe original)
        const grad = doc.radialGradient(cx, cy, r, cx, cy, R);
        grad.stop(0, '#b9cdf7').stop(1, '#97b2ef');
        doc.path(sector(cx, cy, R, r, g - 22.5, g + 22.5)).fill(grad);
        doc.path(sector(cx, cy, R, r, g - 22.5, g + 22.5)).lineWidth(0.8).strokeColor('#000').stroke();
        if (ojo) {
            const a = -g * Math.PI / 180, rm = (R + r) / 2;
            texto(doc, String(ojo.zonas[z]), cx + rm * Math.cos(a), cy + rm * Math.sin(a), { tam, ancho: 40, align: 'center' });
        }
    }
    texto(doc, ojo ? String(ojo.CD) : 'No examinado', cx, cy, { tam: ojo ? tam : 7.5, ancho: 60, align: 'center' });
}

function paginaResultados(doc, { paciente, fechaInforme, ojos, incluirParacentral }) {
    const E = ENCABEZADO;
    logo(doc);
    texto(doc, 'Recuento de células endoteliales', 306, E.titulo, { tam: 14, bold: true, ancho: 260, align: 'center' });
    texto(doc, fechaLarga(fechaInforme), 567, E.titulo, { tam: 10, ancho: 140, align: 'right' });

    // Datos del paciente en una fila
    texto(doc, 'Nombre:', 50, E.paciente, { bold: true });
    doc.font('Helvetica').fontSize(10).fillColor('#000')
        .text(paciente.nombre, 95.3, E.paciente, { lineBreak: false, baseline: 'middle', width: 250, ellipsis: true, height: 14 });
    texto(doc, 'RUN:', 360, E.paciente, { bold: true });
    texto(doc, paciente.run, 388, E.paciente);
    texto(doc, 'Edad:', 480, E.paciente, { bold: true });
    texto(doc, paciente.edad != null ? `${paciente.edad} años` : '—', 511, E.paciente);

    texto(doc, 'Análisis endotelio corneal zona central', 306, E.seccion, { tam: 11.5, bold: true, ancho: 420, align: 'center' });
    tabla(doc, E.tabla, FILAS, ojos.OD, ojos.OI);

    let L = LAYOUT.normal;
    if (incluirParacentral) {
        L = LAYOUT.conParacentral;
        texto(doc, 'Análisis de endotelio en el total de la zona paracentral', 306, L.tituloTabla, { tam: 11.5, bold: true, ancho: 460, align: 'center' });
        tabla(doc, L.tabla, FILAS_PARACENTRAL, ojos.OD && ojos.OD.paracentral, ojos.OI && ojos.OI.paracentral);
    }

    texto(doc, 'Densidad celular en zona central y paracentral de la córnea', 306, L.titulo, { tam: 12, bold: true, ancho: 460, align: 'center' });
    texto(doc, '(cél/mm²)', 306, L.unidad, { tam: 12, bold: true, ancho: 100, align: 'center' });
    anillo(doc, 170, ojos.OD, 'Ojo Derecho', L);
    anillo(doc, 440.5, ojos.OI, 'Ojo Izquierdo', L);
    doc.lineWidth(0.8).strokeColor('#000').moveTo(307, L.divisor[0]).lineTo(307, L.divisor[1]).stroke();

    doc.moveTo(424.4, L.firma).lineTo(552.6, L.firma).stroke();
    texto(doc, 'Tecnólogo médico', 494, L.firma + 11.6, { ancho: 130, align: 'center' });
    pie(doc);
}

function paginaImagenes(doc, nombreOjo, imagenes) {
    logo(doc);
    texto(doc, 'Imágenes de Células Endoteliales', 306, ENCABEZADO.titulo, { tam: 14, bold: true, ancho: 260, align: 'center' });
    texto(doc, nombreOjo, 306, 80, { tam: 11.5, ancho: 200, align: 'center' });
    const W = 100.5, H = 189;
    const filas = [
        { y: 135, etiqueta: 118, xs: [22.5, 139, 254.4, 370.3, 489.4], pos: POSICIONES.slice(0, 5) },
        { y: 375, etiqueta: 358, xs: [56.7, 188, 319.4, 454.7], pos: POSICIONES.slice(5) }
    ];
    for (const fila of filas) {
        fila.pos.forEach((pos, i) => {
            const x = fila.xs[i];
            texto(doc, pos === 'Central' ? 'Central' : `${pos}°`, x + W / 2, fila.etiqueta, { tam: 11.5, ancho: W, align: 'center' });
            const buffer = imagenes[pos];
            if (buffer) {
                try {
                    doc.image(buffer, x, fila.y, { fit: [W, H], align: 'center', valign: 'center' });
                } catch (e) {
                    texto(doc, 'Imagen no legible', x + W / 2, fila.y + H / 2, { tam: 7.5, ancho: W, align: 'center' });
                }
            } else {
                texto(doc, 'Sin imagen', x + W / 2, fila.y + H / 2, { tam: 7.5, ancho: W, align: 'center' });
            }
            doc.lineWidth(0.7).strokeColor('#000').rect(x, fila.y, W, H).stroke();
        });
    }
    pie(doc);
}

/**
 * @param {{paciente: {nombre: string, run: string, edad: number|null}, fechaInforme: string,
 *          incluirImagenes?: boolean, incluirParacentral?: boolean,
 *          ojos: {OD: object|null, OI: object|null}, imagenes: {OD: Object<string, Buffer>, OI: Object<string, Buffer>}}} datos
 * @returns {Promise<Buffer>}
 */
function generarInformeCem530(datos) {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: [ANCHO, ALTO], margin: 0, info: { Title: 'Recuento de células endoteliales' } });
        const partes = [];
        doc.on('data', b => partes.push(b));
        doc.on('end', () => resolve(Buffer.concat(partes)));
        doc.on('error', reject);
        try {
            paginaResultados(doc, datos);
            if (datos.incluirImagenes !== false) {
                if (datos.ojos.OD) { doc.addPage(); paginaImagenes(doc, 'Ojo Derecho', datos.imagenes.OD || {}); }
                if (datos.ojos.OI) { doc.addPage(); paginaImagenes(doc, 'Ojo Izquierdo', datos.imagenes.OI || {}); }
            }
            doc.end();
        } catch (e) {
            reject(e);
        }
    });
}

module.exports = { generarInformeCem530, POSICIONES };
