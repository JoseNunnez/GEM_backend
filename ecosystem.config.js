// Configuración de PM2. En Docker se usa con: pm2-runtime ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'gem-backend',
      script: '/app/server.js',
      // La app escribe logs, CSV y ZIP en el directorio de trabajo (volumen /data)
      cwd: '/data',
      // fork + 1 instancia: la app guarda estado en memoria y archivos locales
      exec_mode: 'fork',
      instances: 1,
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      max_memory_restart: '512M',
      // Tiempo para que cleanup.js cierre el pool de MySQL antes de SIGKILL
      kill_timeout: 5000,
      time: true,
    },
  ],
};
