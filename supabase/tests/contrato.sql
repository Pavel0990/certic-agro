-- CERTIC AGRO · Pruebas de contrato sobre la MIGRACIÓN REAL (v5.1 MVP)
--
-- Cómo correrlo (base de pruebas con 0001_init.sql + seed.sql ya aplicados):
--   psql -X -v ON_ERROR_STOP=1 -d <base> -f supabase/tests/contrato.sql
-- Control negativo (DEBE fallar en T19):
--   psql -X -v ON_ERROR_STOP=1 -v control_negativo=1 -d <base> -f supabase/tests/contrato.sql
--
-- Todo corre en una transacción que termina en ROLLBACK: no deja datos.
-- Productores ficticios: A = aaaa…0001, B = bbbb…0002.

\if :{?control_negativo}
\else
  \set control_negativo 0
\endif

begin;

create schema qa;
create table qa.resultados (caso text primary key, descripcion text not null);
grant usage on schema qa to anon, authenticated;
grant insert, select on qa.resultados to anon, authenticated;

create function qa.comprobar(p_caso text, p_desc text, p_cumple boolean) returns void
language plpgsql as $$
begin
  if p_cumple is distinct from true then
    raise exception 'FALLÓ % · %', p_caso, p_desc;
  end if;
  insert into qa.resultados values (p_caso, p_desc);
end $$;

-- Ejecuta la sentencia con el ROL ACTUAL y exige un error cuyo mensaje contenga p_patron
create function qa.esperar_error(p_caso text, p_desc text, p_sql text, p_patron text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm ilike '%' || p_patron || '%' then
      insert into qa.resultados values (p_caso, p_desc);
      return;
    end if;
    raise exception 'FALLÓ % · error inesperado: %', p_caso, sqlerrm;
  end;
  raise exception 'FALLÓ % · debía rechazarse: %', p_caso, p_desc;
end $$;

create function qa.como(p_rol text, p_sub text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when p_sub is null then '' else json_build_object('sub', p_sub)::text end, true);
end $$;
grant execute on all functions in schema qa to anon, authenticated;

-- ---------- Datos base ----------
insert into auth.users (id, phone, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '+10000000001', '{"nombre":"Productor A"}'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '+10000000002', '{"nombre":"Productor B"}');

select qa.comprobar('T01', 'El perfil se crea solo, uno por cuenta',
  (select count(*) = 2 from perfiles));

-- ========== Productor A ==========
set local role authenticated;
select qa.como('authenticated', 'aaaaaaaa-0000-0000-0000-000000000001');

insert into fincas (id, productor_id, nombre, poligono, metodo_captura, area_m2) values
('11111111-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','La Esperanza',
 '{"type":"Polygon","coordinates":[[[-71.000,19.550],[-70.999,19.550],[-70.999,19.551],[-71.000,19.551],[-71.000,19.550]]]}','toque', 999);
select qa.comprobar('T02', 'El área la calcula el servidor (ignora la del teléfono)',
  (select area_m2 between 11000 and 12500 from fincas));

insert into lotes (id, productor_id, finca_id, nombre, poligono, metodo_captura) values
('22222222-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','Lote 1',
 '{"type":"Polygon","coordinates":[[[-71.000,19.550],[-70.9995,19.550],[-70.9995,19.5505],[-71.000,19.5505],[-71.000,19.550]]]}','toque'),
('22222222-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','Lote 2',
 '{"type":"Polygon","coordinates":[[[-70.9995,19.550],[-70.999,19.550],[-70.999,19.5505],[-70.9995,19.5505],[-70.9995,19.550]]]}','toque');
select qa.comprobar('T03', 'Lotes dentro de la finca (con borde compartido) se aceptan',
  (select count(*) = 2 from lotes));

select qa.esperar_error('T04', 'Lote fuera de la finca rechazado', $q$
  insert into lotes (id, productor_id, finca_id, nombre, poligono, metodo_captura) values
  ('22222222-0000-0000-0000-000000000009','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','Fuera',
   '{"type":"Polygon","coordinates":[[[-71.010,19.550],[-71.009,19.550],[-71.009,19.551],[-71.010,19.551],[-71.010,19.550]]]}','toque')
$q$, 'se sale de la finca');

select qa.esperar_error('T05', 'Polígono que se cruza rechazado', $q$
  insert into fincas (id, productor_id, nombre, poligono, metodo_captura) values
  ('11111111-0000-0000-0000-000000000009','aaaaaaaa-0000-0000-0000-000000000001','Mala',
   '{"type":"Polygon","coordinates":[[[-71,19.55],[-70.999,19.551],[-70.999,19.55],[-71,19.551],[-71,19.55]]]}','toque')
$q$, 'inválido');

select qa.esperar_error('T06', 'El productor no puede cambiarse el rol',
  $q$ update perfiles set rol = 'admin' where id = auth.uid() $q$, 'permission denied');

update perfiles set nombre = 'Ramón' where id = auth.uid();
select qa.comprobar('T07', 'El productor sí puede editar su nombre',
  (select nombre = 'Ramón' from perfiles));

select qa.esperar_error('T08', 'Sin borrado físico',
  $q$ delete from fincas $q$, 'permission denied');

select aceptar_terminos('2026-12');
select qa.comprobar('T09', 'aceptar_terminos registra la versión del productor',
  (select terminos_version = '2026-12' and terminos_at is not null from perfiles));

select qa.esperar_error('T10', 'terminos_at no se escribe directo',
  $q$ update perfiles set terminos_at = now() where id = auth.uid() $q$, 'permission denied');

insert into tareas (id, productor_id, finca_id, lote_id, tipo_labor_id, titulo, fecha_programada, asignado_a, descripcion) values
('33333333-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',
 '22222222-0000-0000-0000-000000000001',
 (select id from tipos_labor where nombre = 'fertilización' and cultivo_id is null),
 'Fertilizar lote 1','2026-12-07','Juan Pérez','Al pie de la mata');

insert into costos (id, productor_id, finca_id, tarea_id, categoria, monto, fecha) values
('66666666-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',
 '33333333-0000-0000-0000-000000000001','insumo',18000,'2026-12-01');
select qa.comprobar('T11', 'Un gasto ligado a una labor hereda el lote de la labor',
  (select lote_id = '22222222-0000-0000-0000-000000000001' from costos where id = '66666666-0000-0000-0000-000000000001'));

select qa.esperar_error('T12', 'Gasto con lote distinto al de su labor rechazado', $q$
  insert into costos (id, productor_id, finca_id, lote_id, tarea_id, categoria, monto, fecha) values
  ('66666666-0000-0000-0000-000000000002','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',
   '22222222-0000-0000-0000-000000000002','33333333-0000-0000-0000-000000000001','insumo',1,'2026-12-01')
$q$, 'no coincide');

-- Conflictos: cada edición local sube revision en 1
update fincas set nombre = 'La Esperanza I', revision = 2 where id = '11111111-0000-0000-0000-000000000001';
update fincas set nombre = 'La Esperanza II', revision = 3 where id = '11111111-0000-0000-0000-000000000001';
select qa.comprobar('T13', 'Dos ediciones seguidas del mismo teléfono se aceptan',
  (select nombre = 'La Esperanza II' and revision = 3 from fincas));

update fincas set nombre = 'La Esperanza II', revision = 3 where id = '11111111-0000-0000-0000-000000000001';
select qa.comprobar('T14', 'Reintento idéntico (acuse perdido) no cambia nada',
  (select nombre = 'La Esperanza II' and revision = 3 from fincas));

select qa.esperar_error('T15', 'Edición desde una revisión vieja = conflicto', $q$
  update fincas set nombre = 'Otro teléfono', revision = 2 where id = '11111111-0000-0000-0000-000000000001'
$q$, 'Conflicto');

select qa.esperar_error('T16', 'Edición sin subir la revisión = conflicto', $q$
  update fincas set nombre = 'Sin revisión' where id = '11111111-0000-0000-0000-000000000001'
$q$, 'Conflicto');

-- QR
select emitir_enlace('33333333-0000-0000-0000-000000000001', 7) as token \gset
select qa.comprobar('T17', 'A ve su enlace activo (sin el hash)',
  (select count(*) = 1 from (select id, expira_at from enlaces_tarea where revocado_at is null) x));
select qa.esperar_error('T18', 'Nadie lee token_hash',
  $q$ select token_hash from enlaces_tarea $q$, 'permission denied');

-- Economía: el ejemplo de QA
insert into cosechas (id, productor_id, finca_id, lote_id, fecha, cantidad, unidad_id) values
('44444444-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',
 '22222222-0000-0000-0000-000000000001','2026-12-01',100,'caja');
insert into ventas (id, productor_id, finca_id, cosecha_id, comprador, cantidad, unidad_id, precio_unitario, fecha, monto_cobrado, fecha_ultimo_cobro) values
('55555555-0000-0000-0000-000000000001','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001',
 '44444444-0000-0000-0000-000000000001','Exportadora (ficticia)',60,'caja',500,'2026-12-01',20000,'2026-12-01');
select qa.comprobar('T19', 'Vendido 30,000 · cobrado 20,000 · por cobrar 10,000',
  (select total = 30000 and monto_cobrado = 20000
          and total - monto_cobrado = 10000 + :control_negativo from ventas));

select qa.esperar_error('T20', 'Cobrar más que lo vendido rechazado', $q$
  update ventas set monto_cobrado = 40000, revision = 2 where id = '55555555-0000-0000-0000-000000000001'
$q$, 'check constraint');

-- ========== Productor B ==========
select qa.como('authenticated', 'bbbbbbbb-0000-0000-0000-000000000002');

select qa.comprobar('T21', 'B no ve nada de A',
  (select (select count(*) from fincas) + (select count(*) from lotes) + (select count(*) from tareas)
        + (select count(*) from costos) + (select count(*) from cosechas) + (select count(*) from ventas)
        + (select count(*) from (select id from enlaces_tarea) e) = 0));

update fincas set nombre = 'hack', revision = 4;
select qa.esperar_error('T23', 'B no puede colgar una labor en la finca de A', $q$
  insert into tareas (id, productor_id, finca_id, tipo_labor_id, titulo, fecha_programada) values
  ('33333333-0000-0000-0000-000000000009','bbbbbbbb-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000001',
   (select id from tipos_labor limit 1),'x','2026-12-07')
$q$, 'foreign key');

select qa.esperar_error('T24', 'B no puede emitir enlaces de labores de A',
  $q$ select emitir_enlace('33333333-0000-0000-0000-000000000001', 7) $q$, 'no disponible');

select revocar_enlace('33333333-0000-0000-0000-000000000001');   -- B intenta revocar: no debe tener efecto

-- ========== Visitante del QR (anon) ==========
select qa.como('anon', null);
set local role anon;

select qa.esperar_error('T25', 'anon no lee tablas',
  $q$ select count(*) from fincas $q$, 'permission denied');

select qa.comprobar('T26', 'El QR muestra solo los campos fijos y sigue vivo tras el intento de B',
  (select count(*) = 1 and min(labor) = 'fertilización' and min(lote) = 'Lote 1'
   from tarea_por_token(:'token')));
select qa.comprobar('T27', 'Token falso no devuelve nada',
  (select count(*) = 0 from tarea_por_token('token-falso')));

-- ========== A revoca y archiva ==========
set local role authenticated;
select qa.como('authenticated', 'aaaaaaaa-0000-0000-0000-000000000001');
select qa.comprobar('T22', 'El update de B no tocó la finca de A',
  (select nombre = 'La Esperanza II' and revision = 3 from fincas));
select revocar_enlace('33333333-0000-0000-0000-000000000001');

set local role anon;
select qa.comprobar('T28', 'Enlace retirado no muestra nada',
  (select count(*) = 0 from tarea_por_token(:'token')));

set local role authenticated;
update fincas set deleted_at = now(), revision = 4 where id = '11111111-0000-0000-0000-000000000001';
select qa.esperar_error('T29', 'Un upsert viejo no reactiva una finca archivada', $q$
  update fincas set deleted_at = null, revision = 5 where id = '11111111-0000-0000-0000-000000000001'
$q$, 'archivado');
select qa.esperar_error('T30', 'Nada nuevo cuelga de una finca archivada', $q$
  insert into costos (id, productor_id, finca_id, categoria, monto, fecha) values
  ('66666666-0000-0000-0000-000000000003','aaaaaaaa-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000001','insumo',1,'2026-12-01')
$q$, 'archivada');
select qa.esperar_error('T31', 'La app no lee la auditoría',
  $q$ select count(*) from auditoria $q$, 'permission denied');

-- ========== Servidor ==========
reset role;
select qa.comprobar('T32', 'Auditoría: 1 alta + 3 ediciones de la finca (el reintento no duplica)',
  (select count(*) filter (where accion = 'crear') = 1 and count(*) filter (where accion = 'editar') = 3
   from auditoria where tabla = 'fincas'));
select qa.comprobar('T33', 'Cada auditoría guarda actor y hora del servidor',
  (select bool_and(actor = 'aaaaaaaa-0000-0000-0000-000000000001' and at is not null) from auditoria));

update app_config set valor = 'false' where clave = 'qr_activo';
set local role authenticated;
select qa.como('authenticated', 'bbbbbbbb-0000-0000-0000-000000000002');
insert into fincas (id, productor_id, nombre, poligono, metodo_captura) values
('11111111-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000002','Finca B',
 '{"type":"Polygon","coordinates":[[[-71.100,19.550],[-71.099,19.550],[-71.099,19.551],[-71.100,19.551],[-71.100,19.550]]]}','gps');
insert into tareas (id, productor_id, finca_id, tipo_labor_id, titulo, fecha_programada) values
('33333333-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000002',
 (select id from tipos_labor where nombre = 'riego' and cultivo_id is null),'Regar','2026-12-08');
select qa.esperar_error('T34', 'Con qr_activo = false nadie puede compartir',
  $q$ select emitir_enlace('33333333-0000-0000-0000-000000000003', 7) $q$, 'pausado');

-- ========== MVP: fincas y lotes sin dibujo (productor B) ==========
insert into fincas (id, productor_id, nombre, metodo_captura, area_declarada_tareas) values
('11111111-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000002','El Guanábano','declarada',20);
select qa.comprobar('T35', 'Finca sin dibujo: el área sale de las tareas declaradas',
  (select area_m2 = 12577.20 and geom is null and round(area_tareas, 2) = 20
   from fincas where id = '11111111-0000-0000-0000-000000000003'));

select qa.esperar_error('T36', 'Finca sin dibujo y sin tareas declaradas rechazada', $q$
  insert into fincas (id, productor_id, nombre, metodo_captura) values
  ('11111111-0000-0000-0000-000000000004','bbbbbbbb-0000-0000-0000-000000000002','Vacía','declarada')
$q$, 'check constraint');

insert into lotes (id, productor_id, finca_id, nombre, metodo_captura) values
('22222222-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000003','Lote Norte','declarada');
select qa.comprobar('T37', 'Lote con solo nombre se acepta (área opcional)',
  (select count(*) = 1 from lotes where id = '22222222-0000-0000-0000-000000000003'));

select qa.esperar_error('T38', 'No se dibuja un lote si la finca no tiene lindero', $q$
  insert into lotes (id, productor_id, finca_id, nombre, poligono, metodo_captura) values
  ('22222222-0000-0000-0000-000000000004','bbbbbbbb-0000-0000-0000-000000000002','11111111-0000-0000-0000-000000000003','Dibujado',
   '{"type":"Polygon","coordinates":[[[-71.100,19.550],[-71.099,19.550],[-71.099,19.551],[-71.100,19.551],[-71.100,19.550]]]}','toque')
$q$, 'Dibuja primero');

update fincas set metodo_captura = 'gps', revision = 2,
  poligono = '{"type":"Polygon","coordinates":[[[-71.200,19.550],[-71.199,19.550],[-71.199,19.551],[-71.200,19.551],[-71.200,19.550]]]}'
where id = '11111111-0000-0000-0000-000000000003';
select qa.comprobar('T39', 'Cuando llegue el mapa, la misma finca pasa a dibujada sin migrar datos',
  (select geom is not null and area_m2 between 11000 and 12500 from fincas where id = '11111111-0000-0000-0000-000000000003'));

reset role;
select caso, descripcion from qa.resultados order by caso;
do $$ begin
  if (select count(*) from qa.resultados) <> 39 then
    raise exception 'FALLÓ: se esperaban 39 casos, hubo %', (select count(*) from qa.resultados);
  end if;
end $$;
select count(*) as casos_aprobados from qa.resultados;

rollback;
