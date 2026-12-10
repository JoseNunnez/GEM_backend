-- Cambios de seguridad (noviembre 2026)

-- 5. Contraseña inicial temporal: obliga a cambiarla en el primer ingreso.
--    Los usuarios existentes quedan en 0 (no se les fuerza el cambio).
ALTER TABLE usuario
    ADD COLUMN debe_cambiar_contrasenia TINYINT(1) NOT NULL DEFAULT 0;

-- 7. Limpieza opcional de valores guardados como texto 'undefined'/'null' por el front anterior.
UPDATE examen SET observacion = NULL WHERE observacion IN ('undefined', 'null', '');
UPDATE examen SET nota = NULL WHERE nota IN ('undefined', 'null', '');
