const mysql = require('mysql')

let connection = mysql.createConnection({
    host     : process.env.GEM_MYSQL_HOST,
    port     : process.env.GEM_MYSQL_PORT,
    user     : process.env.GEM_MYSQL_USER,
    password : process.env.GEM_MYSQL_PASSWORD,
    database : process.env.GEM_MYSQL_DBNAME
});

const poolAdmin = mysql.createPool({
    connectionLimit: 15,
    host     : process.env.GEM_MYSQL_HOST,
    port     : process.env.GEM_MYSQL_PORT,
    user     : process.env.GEM_MYSQL_USER,
    password : process.env.GEM_MYSQL_PASSWORD,
    database : process.env.GEM_MYSQL_DBNAME
});

module.exports = {
    connection,
    poolAdmin
}