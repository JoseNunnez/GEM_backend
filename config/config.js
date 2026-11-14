
process.env.GEM_JWT_SECRET = process.env.GEM_JWT_SECRET || 'MgfAFkLcR8byg'
process.env.GEM_PORT = process.env.GEM_PORT || 4500;
process.env.GEM_KEY_AES = process.env.GEM_KEY_AES || 'mYq3t6w9z$C&F)J@NcRfUjXnZr4u7x!A';

// MySQL Configuration
process.env.GEM_MYSQL_HOST = process.env.GEM_MYSQL_HOST || 'localhost';
process.env.GEM_MYSQL_PORT = process.env.GEM_MYSQL_PORT || '3306';
process.env.GEM_MYSQL_USER = process.env.GEM_MYSQL_USER || 'root';
process.env.GEM_MYSQL_PASSWORD = process.env.GEM_MYSQL_PASSWORD || 'G?7Vq>9}a!nAYR3eA';
process.env.GEM_MYSQL_DBNAME = process.env.GEM_MYSQL_DBNAME || 'sysbd';
process.env.GEM_SFTP_USERS = process.env.GEM_SFTP_USERS || ["15592643-0", "17082857-7", "17187140-9",
"17199269-9", "18155789-3", "18388293-7", "18611390-K", "19088766-9", "19263060-6", "19267462-K",
"19299047-5", "19357582-K", "19332933-0", "12213541-1"];

//SFTP Config
process.env.GEM_SFTP_HOST = process.env.GEM_SFTP_HOST || '192.168.5.130';
process.env.GEM_SFTP_PORT = process.env.GEM_SFTP_PORT || 2222;
process.env.GEM_SFTP_USER = process.env.GEM_SFTP_USER || 'FTPCV2';
process.env.GEM_SFTP_PASSWORD = process.env.GEM_SFTP_PASSWORD || ']woTfE4Ab^u6|J';

// Rutas de archivos locales
// Carpeta raíz de los exámenes usada por /files/getZip
process.env.GEM_EXAMENES_DIR = process.env.GEM_EXAMENES_DIR || 'F:/Sistema MD';
// Archivo XML generado por /files/sendXML
process.env.GEM_XML_OUTPUT_PATH = process.env.GEM_XML_OUTPUT_PATH || 'C:/Users/Administrador/Desktop/CX-1/archivo.xml';

//BCRYPT
process.env.GEM_BCRYPT_SALT = process.env.GEM_BCRYPT_SALT || 10;
