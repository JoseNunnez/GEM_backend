const express = require('express');
const app = express();

const jwt = require('jsonwebtoken');
const passport = require('passport');


/* POST login. */
app.post('/login', function (req, res) {
    passport.authenticate('local', {
            session: false
        }, (err, user, info) => {
            if (err || !user) {
                return res.status(400).json({
                    code: info ? info.code: 409, 
                    message: info ? info.message : 'Ingreso fallido',
                    user: user
                });
            }

            req.login(user, {
                session: false
            }, (err) => {
                if (err) {
                    return res.status(500).json({ code: 500, message: 'Ingreso fallido' });
                }
                console.log(user.run);
                let token = jwt.sign(user,
                    process.env.GEM_JWT_SECRET, {
                        expiresIn: 60 * 60 * 12
                    }
                ); 
                if (user.run == "12213541-1" || user.run == "00000000-0") {
                    token = jwt.sign(user,
                        process.env.GEM_JWT_SECRET, {
                            expiresIn: 60 * 60 * 24 * 31
                        }
                    ); 
                }
                return res.json({
                    token
                });
            });
        })
        (req, res);

});


app.get('/logout', function (req, res, next) {
    // La API usa JWT sin sesión: el logout real ocurre en el cliente al descartar el token.
    // passport >= 0.5 solo define req.logout tras passport.initialize()/authenticate(),
    // y desde 0.6 exige callback.
    if (typeof req.logout !== 'function') {
        return res.status(200).end();
    }
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        res.status(200).end();
    });
});

module.exports = app;