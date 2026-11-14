const passport = require('passport');
const passportJWT = require("passport-jwt");
const ExtractJWT = passportJWT.ExtractJwt;
const LocalStrategy = require('passport-local').Strategy;
const JWTStrategy = passportJWT.Strategy;
const User = require('../modelos/usuario');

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
                return done(null, {
                    run: user.run,
                    nombre: user.nombre,
                    apellido_p: user.apellido_p,
                    apellido_m: user.apellido_m,
                    tipo: user.tipo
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