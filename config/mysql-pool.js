const mysql = require('mysql2')

const poolAdmin = mysql.createPool({
    connectionLimit: 15,
    host     : process.env.GEM_MYSQL_HOST,
    port     : process.env.GEM_MYSQL_PORT,
    user     : process.env.GEM_MYSQL_USER,
    password : process.env.GEM_MYSQL_PASSWORD,
    database : process.env.GEM_MYSQL_DBNAME,
    // mysql2 devuelve DECIMAL (ej. SUM()) como string por defecto; el driver
    // anterior (mysql) los devolvía como number. Se conserva ese comportamiento.
    decimalNumbers: true
});

module.exports = {
    poolAdmin
}
