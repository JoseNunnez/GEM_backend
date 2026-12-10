-- Valores editables del informe de recuento de células endoteliales (Nidek CEM-530).
-- Un registro por examen; se sobrescribe cada vez que el tecnólogo regenera el informe.
-- `datos` guarda el JSON validado por la API (ver modelos/informeCem530.js).

CREATE TABLE IF NOT EXISTS informe_cem530 (
    examen_id      INT          NOT NULL PRIMARY KEY,
    datos          JSON         NOT NULL,
    actualizado_por VARCHAR(12) NOT NULL,
    actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_informe_cem530_examen FOREIGN KEY (examen_id) REFERENCES examen (id) ON DELETE CASCADE
);
