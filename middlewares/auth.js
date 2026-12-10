// Middlewares de autorización. express-jwt deja el payload del token en req.auth.

const ROLES = {
    ADMIN: 'admin',
    ADMIN2: 'admin2',
    TECNOLOGO: 'tecnologo',
    DOC: 'doc'
};

// Roles que pueden escribir datos clínicos/archivos (todos menos doc)
const ROLES_ESCRITURA = [ROLES.ADMIN, ROLES.ADMIN2, ROLES.TECNOLOGO];
const ROLES_ADMIN = [ROLES.ADMIN, ROLES.ADMIN2];

/**
 * Permite el acceso a los roles indicados. admin y admin2 tienen acceso a todos
 * los endpoints, por lo que siempre pasan aunque no estén en la lista.
 */
function requireRole(...roles) {
    return (req, res, next) => {
        const tipo = req.auth && req.auth.tipo;
        if (!tipo || !(ROLES_ADMIN.includes(tipo) || roles.includes(tipo))) {
            return res.status(403).json({ code: 403, message: 'No tiene permisos para esta acción' });
        }
        next();
    };
}

function requireSuperadmin(req, res, next) {
    if (!req.auth || req.auth.superadmin !== true) {
        return res.status(403).json({ code: 403, message: 'No tiene permisos para esta acción' });
    }
    next();
}

function esAdmin(req) {
    return !!req.auth && ROLES_ADMIN.includes(req.auth.tipo);
}

// Rutas permitidas mientras el usuario tenga pendiente el cambio de contraseña inicial
const RUTAS_PERMITIDAS_CAMBIO_PENDIENTE = new Set([
    '/usuario/actualizarContrasenia',
    '/usuario/verificarContrasenia',
    '/logout'
]);

/**
 * Si el token indica debe_cambiar_contrasenia, solo se permiten las rutas de cambio de contraseña.
 */
function exigirCambioContrasenia(req, res, next) {
    if (req.auth && req.auth.debe_cambiar_contrasenia === true
        && !RUTAS_PERMITIDAS_CAMBIO_PENDIENTE.has(req.path)) {
        return res.status(403).json({
            code: 'DEBE_CAMBIAR_CONTRASENIA',
            message: 'Debe cambiar su contraseña antes de continuar'
        });
    }
    next();
}

/**
 * Rate limiting simple en memoria (la API corre en una sola instancia, ver ecosystem.config.js).
 * @param {{ventanaMs: number, max: number, clave: (req) => string}} opciones
 */
function rateLimit({ ventanaMs, max, clave }) {
    const intentos = new Map();
    setInterval(() => {
        const ahora = Date.now();
        for (const [k, v] of intentos) {
            if (v.reinicio <= ahora) intentos.delete(k);
        }
    }, ventanaMs).unref();

    return (req, res, next) => {
        const k = clave(req);
        const ahora = Date.now();
        let entrada = intentos.get(k);
        if (!entrada || entrada.reinicio <= ahora) {
            entrada = { cuenta: 0, reinicio: ahora + ventanaMs };
            intentos.set(k, entrada);
        }
        entrada.cuenta++;
        if (entrada.cuenta > max) {
            res.set('Retry-After', Math.ceil((entrada.reinicio - ahora) / 1000));
            return res.status(429).json({ code: 429, message: 'Demasiados intentos, espere unos minutos' });
        }
        next();
    };
}

module.exports = {
    ROLES,
    ROLES_ESCRITURA,
    ROLES_ADMIN,
    requireRole,
    requireSuperadmin,
    esAdmin,
    exigirCambioContrasenia,
    rateLimit
};
