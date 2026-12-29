-- CERTIC AGRO · Pruebas del mercado (migraciones 0002 a 0004)
--   psql -X -v ON_ERROR_STOP=1 -d <base> -f supabase/tests/mercado.sql
-- Requiere todas las migraciones y seed.sql. Termina en ROLLBACK: no deja datos.
-- V = vende, C = compra, X = ajeno, E = equipo Certic.
begin;
create schema qa;
create table qa.resultados (caso text primary key, descripcion text not null);
grant usage on schema qa to anon, authenticated;
grant insert, select on qa.resultados to anon, authenticated;

create function qa.comprobar(p_caso text, p_desc text, p_cumple boolean) returns void
language plpgsql as $$
begin
  if p_cumple is distinct from true then raise exception 'FALLÓ % · %', p_caso, p_desc; end if;
  insert into qa.resultados values (p_caso, p_desc);
end $$;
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
create function qa.como(p_letra text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when p_letra is null then ''
    else json_build_object('sub', format('%s0000000-0000-0000-0000-000000000000', p_letra))::text end, true);
end $$;
grant execute on all functions in schema qa to anon, authenticated;

insert into auth.users (id, phone, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-000000000000', '+10000000011', '{"nombre":"Vende"}'),
  ('b0000000-0000-0000-0000-000000000000', '+10000000012', '{"nombre":"Compra"}'),
  ('c0000000-0000-0000-0000-000000000000', '+10000000013', '{"nombre":"Ajeno"}'),
  ('d0000000-0000-0000-0000-000000000000', '+10000000014', '{"nombre":"Equipo"}');
update perfiles set rol = 'admin' where id = 'd0000000-0000-0000-0000-000000000000';

set local role authenticated;
select qa.como('a');
insert into mercado_publicaciones (id, vendedor_id, tipo, titulo, precio, cantidad_disponible) values
  ('11111111-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000000', 'producto', 'Yuca', 100, 10);
select qa.esperar_error('M01', 'Nadie pide su propia publicación', $q$
  insert into mercado_pedidos (publicacion_id, comprador_id, cantidad) values
  ('11111111-0000-0000-0000-00000000000a', 'a0000000-0000-0000-0000-000000000000', 1)
$q$, 'propia');

select qa.como('b');
select qa.esperar_error('M02', 'No se pide más de lo disponible', $q$
  insert into mercado_pedidos (publicacion_id, comprador_id, cantidad) values
  ('11111111-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000000', 11)
$q$, 'disponible');
select qa.esperar_error('M03', 'El pedido no nace ya aceptado', $q$
  insert into mercado_pedidos (publicacion_id, comprador_id, cantidad, estado) values
  ('11111111-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-000000000000', 1, 'aceptado')
$q$, 'permission denied');
insert into mercado_pedidos (id, publicacion_id, comprador_id, cantidad, quiere_logistica) values
  ('22222222-0000-0000-0000-00000000000a', '11111111-0000-0000-0000-00000000000a',
   'b0000000-0000-0000-0000-000000000000', 3, true);
select qa.esperar_error('M04', 'Quien compra no acepta su propio pedido', $q$
  update mercado_pedidos set estado = 'aceptado', revision = 2
$q$, 'no está permitido');
select qa.esperar_error('M05', 'La cantidad de un pedido enviado no se cambia', $q$
  update mercado_pedidos set cantidad = 1, revision = 2
$q$, 'permission denied');
select qa.esperar_error('M06', 'El envío no nace cotizado', $q$
  insert into mercado_logistica (pedido_id, origen, destino, estado, costo_estimado) values
  ('22222222-0000-0000-0000-00000000000a', 'Mao', 'Santiago', 'cotizada', 0)
$q$, 'permission denied');
insert into mercado_logistica (id, pedido_id, origen, destino) values
  ('33333333-0000-0000-0000-00000000000a', '22222222-0000-0000-0000-00000000000a', 'Mao', 'Santiago');
select qa.esperar_error('M07', 'Quien compra no marca el envío como entregado', $q$
  update mercado_logistica set estado = 'entregada'
$q$, 'equipo Certic');
select qa.esperar_error('M08', 'Quien compra no cotiza', $q$
  select cotizar_logistica('33333333-0000-0000-0000-00000000000a', 1)
$q$, 'equipo Certic');

select qa.como('c');
select qa.comprobar('M09', 'Un tercero no ve pedidos ni envíos ajenos',
  (select count(*) from mercado_pedidos) + (select count(*) from mercado_logistica) = 0);
update mercado_publicaciones set titulo = 'hack', revision = 2;

select qa.como('a');
select qa.comprobar('M10', 'Un tercero no cambia una publicación ajena',
  (select titulo = 'Yuca' from mercado_publicaciones));
update mercado_pedidos set estado = 'aceptado', revision = 2;
select qa.esperar_error('M11', 'Un cambio con revisión vieja se rechaza', $q$
  update mercado_pedidos set estado = 'completado', revision = 2
$q$, 'Conflicto');
select qa.esperar_error('M12', 'Un pedido aceptado no se rechaza después', $q$
  update mercado_pedidos set estado = 'rechazado', revision = 3
$q$, 'no está permitido');

select qa.como('d');
select cotizar_logistica('33333333-0000-0000-0000-00000000000a', 2500, 'en_ruta');
select qa.comprobar('M13', 'El equipo cotiza y mueve el envío',
  (select costo_estimado = 2500 and estado = 'en_ruta' from mercado_logistica));

select qa.como('b');
select qa.esperar_error('M14', 'Un envío en ruta ya no se cancela', $q$
  update mercado_logistica set estado = 'cancelada'
$q$, 'equipo Certic');

select qa.como('a');
update mercado_publicaciones set estado = 'pausada', revision = 2;

select qa.como('c');
insert into mercado_publicaciones (id, vendedor_id, tipo, titulo) values
  ('11111111-0000-0000-0000-00000000000b', 'c0000000-0000-0000-0000-000000000000', 'producto', 'Ñame');
select qa.como('b');
insert into mercado_pedidos (id, publicacion_id, comprador_id, cantidad) values
  ('22222222-0000-0000-0000-00000000000b', '11111111-0000-0000-0000-00000000000b',
   'b0000000-0000-0000-0000-000000000000', 1);
insert into mercado_logistica (pedido_id, origen, destino) values
  ('22222222-0000-0000-0000-00000000000b', 'Mao', 'Santiago');
select qa.como('c');
update mercado_pedidos set estado = 'rechazado', revision = 2;
select qa.comprobar('M17', 'Rechazar el pedido cancela su envío',
  (select estado = 'cancelada' from mercado_logistica));
update mercado_publicaciones set estado = 'pausada', revision = 2
  where id = '11111111-0000-0000-0000-00000000000b';

select qa.como(null);
set local role anon;
select qa.comprobar('M15', 'La vitrina pública no muestra lo pausado',
  (select count(*) = 0 from mercado_publicaciones));
select qa.esperar_error('M16', 'Sin cuenta no se ven pedidos',
  $q$ select count(*) from mercado_pedidos $q$, 'permission denied');

reset role;
select caso, descripcion from qa.resultados order by caso;
do $$ begin
  if (select count(*) from qa.resultados) <> 17 then
    raise exception 'FALLÓ: se esperaban 17 casos, hubo %', (select count(*) from qa.resultados);
  end if;
end $$;
select count(*) as casos_aprobados from qa.resultados;
rollback;
