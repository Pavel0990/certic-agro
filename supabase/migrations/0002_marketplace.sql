-- CERTIC AGRO · Migración 0002 · Marketplace (fase futura)
-- Vender/comprar: productos agrícolas, agroquímicos y fincas.
-- Modelo de transacción: PUBLICACIÓN + PEDIDO (sin pago en la app).
-- Logística: el equipo Certic (rol admin) COTIZA MANUALMENTE y gestiona el envío
-- entre el productor (vendedor) y el comprador final.
--
-- A diferencia del resto del esquema (privado por productor), la VITRINA es
-- pública: cualquiera puede leer las publicaciones activas. Los datos de
-- contacto del vendedor se guardan en la propia publicación, así no hay que
-- abrir la RLS de `perfiles`.

-- ============ Tipos ============
create type mercado_tipo          as enum ('producto','agroquimico','finca');
create type mercado_operacion     as enum ('venta','alquiler');
create type mercado_estado_pub    as enum ('activa','pausada','vendida','archivada');
create type mercado_estado_pedido as enum ('pendiente','aceptado','rechazado','cancelado','completado');
create type mercado_estado_log    as enum ('solicitada','cotizada','en_ruta','entregada','cancelada');

-- ¿El usuario actual es del equipo Certic (admin)?  SECURITY DEFINER para
-- poder consultar `perfiles` desde las políticas sin chocar con su RLS.
create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin');
$$;

-- ============ Publicaciones (vitrina) ============
create table mercado_publicaciones (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references perfiles(id),
  tipo mercado_tipo not null,
  operacion mercado_operacion not null default 'venta',   -- fincas pueden ser alquiler
  titulo text not null check (length(trim(titulo)) > 0),
  descripcion text,
  categoria text,                       -- subcategoría libre (abono, fungicida, banano…)
  precio numeric(14,2) check (precio is null or precio >= 0),  -- null = a convenir
  moneda text not null default 'DOP',
  unidad text,                          -- saco, galón, caja, quintal, tarea…
  cantidad_disponible numeric check (cantidad_disponible is null or cantidad_disponible >= 0),
  provincia text,
  municipio text,
  contacto_nombre text,
  contacto_whatsapp text,
  detalles jsonb not null default '{}', -- campos específicos por tipo (ver abajo)
  estado mercado_estado_pub not null default 'activa',
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
-- `detalles` sugerido por tipo (no obligatorio, flexible):
--   agroquimico: { ingrediente_activo, registro_sanitario, presentacion, organico, vence }
--   producto:    { cultivo, variedad, calidad, fecha_cosecha, organico }
--   finca:       { area_tareas, tiene_riego, cultivo_actual, titulo_propiedad }

create index mercado_pub_vitrina on mercado_publicaciones (tipo, created_at desc)
  where deleted_at is null and estado = 'activa';

alter table mercado_publicaciones enable row level security;
-- Vitrina pública: cualquiera ve publicaciones activas
create policy pub_ver_activas on mercado_publicaciones for select to anon, authenticated
  using (deleted_at is null and estado = 'activa');
-- El vendedor ve TODAS las suyas (aunque estén pausadas/vendidas)
create policy pub_ver_propias on mercado_publicaciones for select to authenticated
  using (vendedor_id = (select auth.uid()));
create policy pub_insertar on mercado_publicaciones for insert to authenticated
  with check (vendedor_id = (select auth.uid()));
create policy pub_actualizar on mercado_publicaciones for update to authenticated
  using (vendedor_id = (select auth.uid())) with check (vendedor_id = (select auth.uid()));

revoke all on mercado_publicaciones from anon, authenticated;
grant select on mercado_publicaciones to anon, authenticated;
grant insert, update on mercado_publicaciones to authenticated;  -- borrado = soft (deleted_at)

create trigger mercado_pub_updated_at before update on mercado_publicaciones
  for each row execute function set_updated_at();

-- ============ Pedidos (publicación + pedido, sin pago) ============
create table mercado_pedidos (
  id uuid primary key default gen_random_uuid(),
  publicacion_id uuid not null references mercado_publicaciones(id),
  vendedor_id uuid not null references perfiles(id),   -- lo fija el trigger (no el cliente)
  comprador_id uuid not null references perfiles(id),
  cantidad numeric not null check (cantidad > 0),
  precio_ofrecido numeric(14,2) check (precio_ofrecido is null or precio_ofrecido >= 0),
  mensaje text,
  estado mercado_estado_pedido not null default 'pendiente',
  quiere_logistica boolean not null default false,
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (comprador_id <> vendedor_id)
);

-- El vendedor sale de la publicación (no de lo que mande el cliente) y se valida
-- que la publicación esté activa.
create or replace function mercado_set_pedido() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_vendedor uuid; v_estado mercado_estado_pub;
begin
  select vendedor_id, estado into v_vendedor, v_estado
  from mercado_publicaciones where id = new.publicacion_id and deleted_at is null;
  if not found then raise exception 'La publicación no existe'; end if;
  if v_estado <> 'activa' then raise exception 'La publicación no está activa'; end if;
  if new.comprador_id = v_vendedor then raise exception 'No puedes pedir tu propia publicación'; end if;
  new.vendedor_id := v_vendedor;
  return new;
end; $$;
create trigger mercado_pedido_set before insert on mercado_pedidos
  for each row execute function mercado_set_pedido();

alter table mercado_pedidos enable row level security;
-- Ven el pedido: su comprador, su vendedor y el equipo Certic
create policy ped_ver on mercado_pedidos for select to authenticated
  using (comprador_id = (select auth.uid()) or vendedor_id = (select auth.uid()) or es_admin());
create policy ped_insertar on mercado_pedidos for insert to authenticated
  with check (comprador_id = (select auth.uid()));
-- Comprador y vendedor pueden mover estados (aceptar/rechazar/cancelar/completar)
create policy ped_actualizar on mercado_pedidos for update to authenticated
  using (comprador_id = (select auth.uid()) or vendedor_id = (select auth.uid()))
  with check (comprador_id = (select auth.uid()) or vendedor_id = (select auth.uid()));

revoke all on mercado_pedidos from anon, authenticated;
grant select, insert, update on mercado_pedidos to authenticated;

create trigger mercado_pedido_updated_at before update on mercado_pedidos
  for each row execute function set_updated_at();

-- ============ Logística (equipo Certic cotiza y gestiona) ============
create table mercado_logistica (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null unique references mercado_pedidos(id),
  comprador_id uuid not null references perfiles(id),  -- lo fija el trigger
  vendedor_id uuid not null references perfiles(id),   -- lo fija el trigger
  origen text not null,                 -- recogida (finca del vendedor)
  destino text not null,                -- entrega (comprador)
  notas text,
  estado mercado_estado_log not null default 'solicitada',
  costo_estimado numeric(14,2) check (costo_estimado is null or costo_estimado >= 0),
  gestionada_por uuid references perfiles(id),   -- admin que atiende
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Solo el comprador del pedido puede solicitar; comprador/vendedor salen del pedido.
create or replace function mercado_set_logistica() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_comprador uuid; v_vendedor uuid;
begin
  select comprador_id, vendedor_id into v_comprador, v_vendedor
  from mercado_pedidos where id = new.pedido_id;
  if not found then raise exception 'El pedido no existe'; end if;
  if v_comprador <> auth.uid() then raise exception 'Solo el comprador solicita la logística'; end if;
  new.comprador_id := v_comprador;
  new.vendedor_id := v_vendedor;
  return new;
end; $$;
create trigger mercado_logistica_set before insert on mercado_logistica
  for each row execute function mercado_set_logistica();

alter table mercado_logistica enable row level security;
create policy log_ver on mercado_logistica for select to authenticated
  using (comprador_id = (select auth.uid()) or vendedor_id = (select auth.uid()) or es_admin());
create policy log_insertar on mercado_logistica for insert to authenticated
  with check (comprador_id = (select auth.uid()));
-- El comprador puede cancelar su solicitud; el costo/estado lo mueve el admin por RPC.
create policy log_actualizar_comprador on mercado_logistica for update to authenticated
  using (comprador_id = (select auth.uid())) with check (comprador_id = (select auth.uid()));
create policy log_actualizar_admin on mercado_logistica for update to authenticated
  using (es_admin()) with check (es_admin());

revoke all on mercado_logistica from anon, authenticated;
grant select, insert on mercado_logistica to authenticated;
grant update (estado, notas) on mercado_logistica to authenticated;  -- cancelar/ajustar notas

create trigger mercado_logistica_updated_at before update on mercado_logistica
  for each row execute function set_updated_at();

-- El equipo Certic cotiza (y mueve estado) por función con privilegios, no por UPDATE directo.
create or replace function cotizar_logistica(
  p_id uuid, p_costo numeric, p_estado mercado_estado_log default 'cotizada'
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo el equipo Certic puede cotizar'; end if;
  update mercado_logistica
    set costo_estimado = p_costo, estado = p_estado, gestionada_por = auth.uid()
  where id = p_id;
end; $$;
revoke execute on function cotizar_logistica(uuid, numeric, mercado_estado_log) from public;
grant execute on function cotizar_logistica(uuid, numeric, mercado_estado_log) to authenticated;
