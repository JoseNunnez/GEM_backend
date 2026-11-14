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
                    res.send(err);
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


app.get('/logout', function (req, res) {
    req.logout();
    res.status(200).end();
});

module.exports = app;