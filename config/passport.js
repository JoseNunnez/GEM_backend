const passport = require('passport');
const passportJWT = require("passport-jwt");
const ExtractJWT = passportJWT.ExtractJwt;
const LocalStrategy = require('passport-local').Strategy;
const JWTStrategy = passportJWT.Strategy;
const User = require('../modelos/usuario');

// RUN con permiso para regenerar CEM530 (claim `superadmin` del JWT)
function esSuperadmin(run) {
    const lista = (process.env.GEM_SUPERADMIN_RUNS || '')
        .split(',').map(r => r.trim().toUpperCase()).filter(Boolean);
    return lista.includes(String(run).toUpperCase());
}

passport.use(new LocalStrategy({
    usernameField: 'run',
    passwordField: 'contrasenia'
},
    function (run, contrasenia, done) {
        User.getUsuarioByRun(run, (err, user) => {
            if (err) { console.log(err);
                return done(err);}
            
            User.verificarContrasenia(run, contrasenia, (error, response) => {
                if (error) {
                    console.log(error);
                    return done(null, false, { code: "LOGIN_FAILED", message: error.message });
                }
                if (!response) {
                    return done(null, false, { code: "LOGIN_FAILED", message: "Login erroneo" });
                }
                User.getDebeCambiarContrasenia(user.run, (errFlag, debeCambiar) => {
                    if (errFlag) {
                        return done(errFlag);
                    }
                    return done(null, {
                        run: user.run,
                        nombre: user.nombre,
                        apellido_p: user.apellido_p,
                        apellido_m: user.apellido_m,
                        tipo: user.tipo,
                        superadmin: esSuperadmin(user.run),
                        debe_cambiar_contrasenia: debeCambiar
                    });
                });

            });
        });
    }
));

passport.use(new JWTStrategy({
    jwtFromRequest: ExtractJWT.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.GEM_JWT_SECRET
},
    function (jwtPayload, done) {
        done(null, true);
    }
))