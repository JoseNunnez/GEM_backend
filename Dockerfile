# syntax=docker/dockerfile:1

# ---- Dependencias de producción ----
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ---- Imagen final ----
FROM node:24-slim
ENV NODE_ENV=production \
    GEM_PORT=4500 \
    TZ=America/Santiago

# PM2 como gestor de procesos (pm2-runtime corre en primer plano, apto para Docker)
RUN npm install -g pm2@7.1.1 && npm cache clean --force

WORKDIR /app
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

# La app escribe logs (Logs<mes>.txt), CSV y ZIP de reportes en el directorio
# de trabajo. Se usa /data (volumen) para que persistan fuera del contenedor.
RUN mkdir -p /data && chown node:node /data
WORKDIR /data
VOLUME ["/data"]

USER node
EXPOSE 4500

# docker stop envía SIGINT a pm2-runtime, que detiene la app con SIGINT
# (cleanup.js cierra el pool de MySQL) y espera kill_timeout antes de forzar.
STOPSIGNAL SIGINT

# Cualquier respuesta HTTP (aunque sea 400/401 por falta de token) indica que la API está viva.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.GEM_PORT+'/').then(()=>process.exit(0)).catch(()=>process.exit(1))"

CMD ["pm2-runtime", "start", "/app/ecosystem.config.js"]
