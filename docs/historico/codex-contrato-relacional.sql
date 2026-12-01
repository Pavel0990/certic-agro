-- CERTIC AGRO | Ensayo de contrato para PostgreSQL.
-- Ejecutar el archivo completo en una base de prueba. Sólo usa objetos
-- temporales y termina con ROLLBACK. Las claves enteras simplifican los
-- ejemplos de parentesco. Las entidades de producto usarán UUID.
BEGIN;
SET LOCAL search_path = pg_temp, pg_catalog;

CREATE TEMP TABLE qa_resultados (
    caso text PRIMARY KEY,
    descripcion text NOT NULL
);
CREATE TEMP TABLE qa_fincas (id integer PRIMARY KEY, productor integer NOT NULL);
CREATE TEMP TABLE qa_lotes (
    id integer PRIMARY KEY,
    finca_id integer NOT NULL REFERENCES qa_fincas
);
CREATE TEMP TABLE qa_ciclos (
    id integer PRIMARY KEY,
    finca_id integer REFERENCES qa_fincas,
    lote_id integer REFERENCES qa_lotes,
    inicio date NOT NULL,
    cierre date,
    CHECK (num_nonnulls(finca_id, lote_id) = 1),
    CHECK (cierre IS NULL OR cierre >= inicio)
);
CREATE TEMP TABLE qa_tareas (
    id integer PRIMARY KEY,
    finca_id integer REFERENCES qa_fincas,
    lote_id integer REFERENCES qa_lotes,
    ciclo_id integer REFERENCES qa_ciclos,
    CHECK (num_nonnulls(finca_id, lote_id, ciclo_id) = 1)
);
CREATE TEMP TABLE qa_costos (
    id integer PRIMARY KEY,
    finca_id integer REFERENCES qa_fincas,
    lote_id integer REFERENCES qa_lotes,
    ciclo_id integer REFERENCES qa_ciclos,
    tarea_id integer REFERENCES qa_tareas,
    monto numeric(12,2) NOT NULL CHECK (monto > 0 AND monto < 'Infinity'::numeric),
    CHECK (num_nonnulls(finca_id, lote_id, ciclo_id, tarea_id) = 1)
);
CREATE TEMP TABLE qa_cosechas (
    id integer PRIMARY KEY,
    finca_id integer REFERENCES qa_fincas,
    lote_id integer REFERENCES qa_lotes,
    ciclo_id integer REFERENCES qa_ciclos,
    cantidad numeric NOT NULL CHECK (cantidad > 0 AND cantidad < 'Infinity'::numeric),
    CHECK (num_nonnulls(finca_id, lote_id, ciclo_id) = 1)
);
CREATE TEMP TABLE qa_operaciones (
    cuenta integer NOT NULL,
    operacion integer NOT NULL,
    contenido text NOT NULL,
    PRIMARY KEY (cuenta, operacion)
);
CREATE TEMP TABLE qa_eventos (
    cuenta integer NOT NULL,
    operacion integer NOT NULL,
    tipo text NOT NULL,
    PRIMARY KEY (cuenta, operacion, tipo),
    FOREIGN KEY (cuenta, operacion) REFERENCES qa_operaciones
);

-- Las vistas siguen el único camino válido hacia la finca. UNION ALL es
-- intencional: al duplicar un destino, el control de cardinalidad fallaría.
CREATE TEMP VIEW qa_finca_de_ciclo AS
    SELECT id, finca_id FROM qa_ciclos WHERE finca_id IS NOT NULL
    UNION ALL
    SELECT c.id, l.finca_id FROM qa_ciclos c JOIN qa_lotes l ON l.id = c.lote_id;
CREATE TEMP VIEW qa_finca_de_tarea AS
    SELECT id, finca_id FROM qa_tareas WHERE finca_id IS NOT NULL
    UNION ALL
    SELECT t.id, l.finca_id FROM qa_tareas t JOIN qa_lotes l ON l.id = t.lote_id
    UNION ALL
    SELECT t.id, c.finca_id FROM qa_tareas t JOIN qa_finca_de_ciclo c ON c.id = t.ciclo_id;
CREATE TEMP VIEW qa_finca_de_costo AS
    SELECT id, finca_id, monto FROM qa_costos WHERE finca_id IS NOT NULL
    UNION ALL
    SELECT g.id, l.finca_id, g.monto FROM qa_costos g JOIN qa_lotes l ON l.id = g.lote_id
    UNION ALL
    SELECT g.id, c.finca_id, g.monto FROM qa_costos g JOIN qa_finca_de_ciclo c ON c.id = g.ciclo_id
    UNION ALL
    SELECT g.id, t.finca_id, g.monto FROM qa_costos g JOIN qa_finca_de_tarea t ON t.id = g.tarea_id;

CREATE FUNCTION pg_temp.comprobar(caso text, descripcion text, cumple boolean)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF cumple IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'Fallo en % (%)', caso, descripcion;
    END IF;
    INSERT INTO qa_resultados VALUES (caso, descripcion);
END;
$$;

-- Las sentencias son casos fijos del ensayo y se ejecutan en una
-- subtransacción. Se comprueba la clase de restricción que las rechaza.
CREATE FUNCTION pg_temp.esperar_rechazo(caso text, descripcion text, sentencia text, estado text)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    BEGIN
        EXECUTE sentencia;
    EXCEPTION WHEN integrity_constraint_violation THEN
        PERFORM pg_temp.comprobar(caso, descripcion, SQLSTATE = estado);
        RETURN;
    END;
    RAISE EXCEPTION 'El caso % debia rechazarse: %', caso, descripcion;
END;
$$;

INSERT INTO qa_fincas VALUES (10, 1), (20, 2);
INSERT INTO qa_lotes VALUES (11, 10), (21, 20);
INSERT INTO qa_ciclos VALUES
    (101, NULL, 11, DATE '2026-01-01', DATE '2026-06-30'),
    (102, NULL, 11, DATE '2026-07-01', NULL),
    (201, 20, NULL, DATE '2026-01-01', NULL);
INSERT INTO qa_tareas VALUES
    (501, NULL, NULL, 101), (502, 10, NULL, NULL), (503, NULL, 21, NULL);
INSERT INTO qa_costos VALUES
    (1, 10, NULL, NULL, NULL, 100), (2, NULL, 11, NULL, NULL, 200),
    (3, NULL, NULL, 102, NULL, 300), (4, NULL, NULL, NULL, 501, 400),
    (5, NULL, NULL, 201, NULL, 500);
SELECT pg_temp.comprobar('R01', 'Un contexto por costo, sin multiplicar filas',
    (SELECT count(*) = 5 AND count(DISTINCT id) = 5 FROM qa_finca_de_costo));
SELECT pg_temp.comprobar('R02', 'Cuatro destinos validos concilian por finca',
    (SELECT sum(monto) FILTER (WHERE finca_id=10) = 1000
        AND sum(monto) FILTER (WHERE finca_id=20) = 500 FROM qa_finca_de_costo));
SELECT pg_temp.comprobar('R03', 'Dos ciclos en el mismo lote conservan identidad',
    (SELECT count(DISTINCT id) = 2 FROM qa_finca_de_ciclo WHERE finca_id = 10));
SELECT pg_temp.esperar_rechazo('R04', 'Costo sin destino',
    'INSERT INTO qa_costos (id,monto) VALUES (6,10)', '23514');
SELECT pg_temp.esperar_rechazo('R05', 'Costo con finca y tarea de distinta finca',
    'INSERT INTO qa_costos (id,finca_id,tarea_id,monto) VALUES (6,20,501,10)', '23514');
SELECT pg_temp.esperar_rechazo('R06', 'Destino inexistente',
    'INSERT INTO qa_costos (id,tarea_id,monto) VALUES (6,999,10)', '23503');
SELECT pg_temp.esperar_rechazo('R07', 'Ciclo con fechas invertidas',
    $q$INSERT INTO qa_ciclos VALUES (103,10,NULL,DATE '2026-02-01',DATE '2026-01-01')$q$, '23514');
SELECT pg_temp.esperar_rechazo('R08', 'Labor con dos destinos',
    'INSERT INTO qa_tareas VALUES (504,10,11,NULL)', '23514');
SELECT pg_temp.esperar_rechazo('R09', 'Monto negativo en un gasto ordinario',
    'INSERT INTO qa_costos (id,finca_id,monto) VALUES (6,10,-1)', '23514');
SELECT pg_temp.esperar_rechazo('R10', 'Cosecha con cantidad indeterminada',
    $q$INSERT INTO qa_cosechas VALUES (40,10,NULL,NULL,'NaN')$q$, '23514');
SELECT pg_temp.esperar_rechazo('R11', 'Cosecha con cantidad infinita',
    $q$INSERT INTO qa_cosechas VALUES (40,10,NULL,NULL,'Infinity')$q$, '23514');
INSERT INTO qa_cosechas VALUES (40,10,NULL,NULL,100);
UPDATE qa_cosechas SET finca_id=NULL, ciclo_id=101 WHERE id=40;
SELECT pg_temp.comprobar('R12', 'Clasificar la cosecha conserva ID y cantidad',
    (SELECT count(*)=1 AND min(id)=40 AND sum(cantidad)=100 AND min(ciclo_id)=101 FROM qa_cosechas));
INSERT INTO qa_operaciones VALUES (1,77,'costo 4 revision 1');
INSERT INTO qa_eventos VALUES (1,77,'costo.corregido');
SELECT pg_temp.esperar_rechazo('R13', 'Clave de operacion unica en su cuenta',
    $q$INSERT INTO qa_operaciones VALUES (1,77,'otro contenido')$q$, '23505');
INSERT INTO qa_operaciones VALUES (2,77,'costo 5 revision 1');
SELECT pg_temp.comprobar('R14', 'Dos cuentas pueden usar el mismo ID de operacion',
    (SELECT count(*)=2 FROM qa_operaciones WHERE operacion=77));
SELECT pg_temp.esperar_rechazo('R15', 'Un unico evento de ese tipo por operacion',
    $q$INSERT INTO qa_eventos VALUES (1,77,'costo.corregido')$q$, '23505');
DO $$
BEGIN
    BEGIN
        UPDATE qa_costos SET monto=777 WHERE id=4;
        INSERT INTO qa_eventos VALUES (1,999,'costo.corregido');
        RAISE EXCEPTION 'Se esperaba una FK de auditoria invalida';
    EXCEPTION WHEN foreign_key_violation THEN
        PERFORM pg_temp.comprobar('R16', 'El fallo de auditoria revierte la correccion',
            (SELECT monto=400 FROM qa_costos WHERE id=4));
    END;
END;
$$;
SELECT caso, descripcion FROM qa_resultados ORDER BY caso;
DO $$
BEGIN
    IF (SELECT count(*) FROM qa_resultados) <> 16 THEN
        RAISE EXCEPTION 'La bateria relacional requiere los 16 resultados';
    END IF;
END;
$$;
SELECT count(*) AS casos_aprobados FROM qa_resultados;
ROLLBACK;
