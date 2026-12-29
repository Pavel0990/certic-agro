-- CERTIC AGRO · Migración inicial · v5.1 MVP (1-dic-2026)
-- v5.1: fincas y lotes pueden existir SIN dibujo (metodo_captura = 'declarada').
--       El mapa se activa después sin migrar datos: basta con mandar el polígono.
-- Fuente única del esquema. Ver certic-agro-estructura.md para el porqué de cada decisión.
-- Requiere: Supabase (auth.users, auth.uid(), roles anon/authenticated) + PostGIS.
create extension if not exists postgis;

-- ============ Tipos ============
create type rol_usuario    as enum ('productor','suplidor','comprador','admin');
create type estado_tarea   as enum ('pendiente','en_proceso','hecha');
create type categoria_costo as enum ('insumo','mano_obra','transporte','maquinaria','otro');

-- ============ Funciones comunes ============
create or replace function set_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end; $$;

-- Valida el GeoJSON, llena geom y recalcula el área en el servidor
create or replace function set_geom_y_area() returns trigger
language plpgsql set search_path = public as $$
declare g geometry;
begin
  -- MVP: sin dibujo, el área sale de las tareas que declara el productor
  if new.poligono is null then
    new.geom := null;
    new.area_m2 := coalesce(round(new.area_declarada_tareas * 628.86, 2), 0);
    return new;
  end if;
  g := ST_SetSRID(ST_GeomFromGeoJSON(new.poligono::text), 4326);
  if GeometryType(g) <> 'POLYGON' or not ST_IsValid(g) then
    raise exception 'Polígono inválido';
  end if;
  new.geom := g::geography;
  new.area_m2 := round(ST_Area(new.geom)::numeric, 2);
  return new;
end; $$;

-- ============ Perfiles ============
create table perfiles (
  id uuid primary key references auth.users(id),   -- sin cascada a propósito
  nombre text not null default '',
  telefono text,
  provincia text,
  municipio text,
  rol rol_usuario not null default 'productor',
  verificado boolean not null default false,
  terminos_version text,               -- versión de términos/privacidad aceptada
  terminos_at timestamptz,
  cerrada_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- El perfil se crea una sola vez, en el alta
create or replace function crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, nombre, telefono)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre',''), new.phone);
  return new;
end; $$;

create trigger al_crear_usuario after insert on auth.users
for each row execute function crear_perfil();

alter table perfiles enable row level security;
create policy perfiles_ver_propio on perfiles for select to authenticated
  using (id = (select auth.uid()));
create policy perfiles_editar_propio on perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Permisos por columna: el productor NO puede tocar rol, verificado ni cerrada_at
revoke all on perfiles from anon, authenticated;
grant select on perfiles to authenticated;
grant update (nombre, telefono, provincia, municipio) on perfiles to authenticated;

create trigger perfiles_updated_at before update on perfiles
for each row execute function set_updated_at();

-- Consentimiento: el productor solo puede registrar SU aceptación, con fecha del servidor
create or replace function aceptar_terminos(p_version text) returns void
language sql security definer set search_path = public as $$
  update perfiles set terminos_version = p_version, terminos_at = now()
  where id = auth.uid();
$$;
revoke execute on function aceptar_terminos(text) from public;
grant execute on function aceptar_terminos(text) to authenticated;

-- ============ Configuración de la app (versión mínima, etc.) ============
create table app_config (
  clave text primary key,
  valor text not null
);
alter table app_config enable row level security;
create policy app_config_leer on app_config for select to anon, authenticated using (true);
revoke insert, update, delete on app_config from anon, authenticated;
grant select on app_config to anon, authenticated;

-- ============ Cultivos (catálogo) ============
create table cultivos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null unique
);
alter table cultivos enable row level security;
create policy cultivos_leer on cultivos for select to authenticated using (true);
revoke all on cultivos from anon;
revoke insert, update, delete on cultivos from authenticated;
grant select on cultivos to authenticated;

-- ============ Tipos de labor (tabla, no enum: se agregan sin migración) ============
create table tipos_labor (
  id uuid primary key default gen_random_uuid(),
  cultivo_id uuid references cultivos(id),   -- null = sirve para cualquier cultivo
  nombre text not null,
  frecuencia_sugerida_dias int,              -- se sugiere al crear la labor; el productor la ajusta
  orden int not null default 0,
  activo boolean not null default true,
  unique (cultivo_id, nombre)
);
alter table tipos_labor enable row level security;
create policy tipos_labor_leer on tipos_labor for select to authenticated using (true);
revoke all on tipos_labor from anon;
revoke insert, update, delete on tipos_labor from authenticated;
grant select on tipos_labor to authenticated;

-- ============ Unidades (catálogo: cajas y kilos nunca se suman) ============
create table unidades (
  id text primary key,                 -- 'caja', 'racimo', 'quintal', 'libra', 'kg'
  nombre text not null,
  tipo text not null check (tipo in ('conteo','peso'))
);
alter table unidades enable row level security;
create policy unidades_leer on unidades for select to authenticated using (true);
revoke all on unidades from anon;
revoke insert, update, delete on unidades from authenticated;
grant select on unidades to authenticated;

-- ============ Fincas ============
create table fincas (
  id uuid primary key,
  productor_id uuid not null references perfiles(id),
  nombre text not null,
  cultivo_id uuid references cultivos(id),
  poligono jsonb,                      -- GeoJSON; null = sin dibujar (MVP)
  area_declarada_tareas numeric check (area_declarada_tareas is null or area_declarada_tareas > 0),
  geom geography(Polygon,4326),
  area_m2 numeric not null default 0,
  area_tareas numeric generated always as (area_m2 / 628.86) stored,
  metodo_captura text not null check (metodo_captura in ('toque','gps','declarada')),
  precision_m numeric,                 -- precisión GPS promedio (null si fue por toque)
  revision int not null default 1,       -- control de conflictos (ver chequear_revision)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, productor_id),
  check ((metodo_captura = 'declarada') = (poligono is null)),
  check (poligono is not null or area_declarada_tareas is not null)   -- la finca siempre tiene área
);
-- Corre en TODO insert/update: aunque el cliente mande otro geom o area_m2, el servidor los reemplaza
create trigger fincas_geom before insert or update on fincas
for each row execute function set_geom_y_area();

-- ============ Lotes ============
create table lotes (
  id uuid primary key,
  productor_id uuid not null,
  finca_id uuid not null,
  nombre text not null,
  cultivo_id uuid references cultivos(id),
  poligono jsonb,                      -- GeoJSON; null = sin dibujar (MVP)
  area_declarada_tareas numeric check (area_declarada_tareas is null or area_declarada_tareas > 0),
  geom geography(Polygon,4326),
  area_m2 numeric not null default 0,
  metodo_captura text not null check (metodo_captura in ('toque','gps','declarada')),
  precision_m numeric,
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, finca_id),
  foreign key (finca_id, productor_id) references fincas(id, productor_id),
  check ((metodo_captura = 'declarada') = (poligono is null))   -- el área del lote es opcional en el MVP
);
-- Los triggers corren en orden alfabético: primero geometría, después la verificación
create trigger lotes_a_geom before insert or update on lotes
for each row execute function set_geom_y_area();

-- El lote debe quedar dentro de su finca (5 m de tolerancia por el GPS)
create or replace function verificar_lote_en_finca() returns trigger
language plpgsql set search_path = public as $$
declare g_finca geography;
begin
  if new.geom is null then return new; end if;   -- lote sin dibujo (MVP): no hay nada que comparar
  select geom into g_finca from fincas where id = new.finca_id;
  if g_finca is null then
    raise exception 'Dibuja primero el lindero de la finca para dibujar lotes';
  end if;
  if not ST_CoveredBy(new.geom, ST_Buffer(g_finca, 5)) then
    raise exception 'El lote se sale de la finca';
  end if;
  return new;
end; $$;

create trigger lotes_b_dentro_de_finca before insert or update on lotes
for each row execute function verificar_lote_en_finca();

-- ============ Tareas (agenda) ============
create table tareas (
  id uuid primary key,
  productor_id uuid not null,
  finca_id uuid not null,
  lote_id uuid,
  tipo_labor_id uuid not null references tipos_labor(id),
  titulo text not null,
  -- Recurrencia simple: al marcar "hecha", la app crea la siguiente (offline) con la misma serie
  recurrencia_dias int check (recurrencia_dias is null or recurrencia_dias between 1 and 365),
  serie_id uuid,
  descripcion text,
  fecha_programada date not null,
  estado estado_tarea not null default 'pendiente',
  asignado_a text,
  notas text,
  completada_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, finca_id),
  foreign key (finca_id, productor_id) references fincas(id, productor_id),
  foreign key (lote_id, finca_id) references lotes(id, finca_id)  -- el lote debe ser de ESA finca
);

-- ============ Costos ============
create table costos (
  id uuid primary key,
  productor_id uuid not null,
  finca_id uuid not null,
  lote_id uuid,
  tarea_id uuid,
  categoria categoria_costo not null,
  descripcion text,
  monto numeric(12,2) not null check (monto >= 0),   -- RD$
  fecha date not null,
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (finca_id, productor_id) references fincas(id, productor_id),
  foreign key (lote_id, finca_id) references lotes(id, finca_id),
  foreign key (tarea_id, finca_id) references tareas(id, finca_id)  -- la tarea debe ser de ESA finca
);

-- ============ Cosechas (lo que salió de la finca) ============
create table cosechas (
  id uuid primary key,
  productor_id uuid not null,
  finca_id uuid not null,
  lote_id uuid,
  fecha date not null,
  cantidad numeric not null check (cantidad > 0),
  unidad_id text not null references unidades(id),   -- nunca se suman unidades distintas
  cinta text,                          -- color de cinta de la semana (banano), opcional
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (id, finca_id),
  foreign key (finca_id, productor_id) references fincas(id, productor_id),
  foreign key (lote_id, finca_id) references lotes(id, finca_id)
);

-- ============ Ventas (lo vendido y cuánto se ha cobrado) ============
create table ventas (
  id uuid primary key,
  productor_id uuid not null,
  finca_id uuid not null,
  cosecha_id uuid,
  comprador text not null,             -- exportadora, asociación, etc.
  cantidad numeric not null check (cantidad > 0),
  unidad_id text not null references unidades(id),
  precio_unitario numeric(12,2) not null check (precio_unitario >= 0),
  total numeric(14,2) generated always as (cantidad * precio_unitario) stored,
  fecha date not null,
  -- Cobro parcial: por cobrar = total - monto_cobrado
  monto_cobrado numeric(14,2) not null default 0,
  fecha_ultimo_cobro date,
  revision int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  foreign key (finca_id, productor_id) references fincas(id, productor_id),
  foreign key (cosecha_id, finca_id) references cosechas(id, finca_id),
  check (monto_cobrado >= 0 and monto_cobrado <= cantidad * precio_unitario),
  check (monto_cobrado = 0 or fecha_ultimo_cobro is not null)
);

-- ============ Conflictos (concurrencia optimista) ============
-- Regla del cliente: CADA edición local sube `revision` en 1 (también archivar).
-- Servidor: acepta solo revisión = actual + 1. Reintento idéntico = no-op.
-- Cualquier otra cosa = conflicto → "Requiere revisión" con las dos versiones.
create or replace function chequear_revision() returns trigger
language plpgsql set search_path = public as $$
declare
  ignorar text[] := array['updated_at','geom','area_m2','area_tareas','total','revision'];
begin
  -- Caso normal: el teléfono sube cada cambio local con revisión + 1
  if new.revision = old.revision + 1 then
    return new;
  end if;
  -- Reintento idéntico (se perdió el acuse): no se aplica dos veces ni deja doble auditoría
  if new.revision = old.revision
     and (to_jsonb(new) - ignorar) = (to_jsonb(old) - ignorar) then
    return null;
  end if;
  raise exception 'Conflicto: este registro cambió en otro teléfono (llegó revisión %, el servidor tiene %)',
    new.revision, old.revision using errcode = '40001';
end; $$;

-- ============ Costo ligado a una labor: hereda el lote de la labor ============
create or replace function costo_hereda_lote() returns trigger
language plpgsql set search_path = public as $$
declare v_lote uuid;
begin
  if new.tarea_id is not null then
    select lote_id into v_lote from tareas where id = new.tarea_id;
    if new.lote_id is not null and new.lote_id is distinct from v_lote then
      raise exception 'El lote del gasto no coincide con el lote de la labor';
    end if;
    new.lote_id := v_lote;
  end if;
  return new;
end; $$;

create trigger costos_lote_de_tarea before insert or update on costos
for each row execute function costo_hereda_lote();

-- ============ Archivado firme ============
-- Una edición vieja (upsert desde un teléfono atrasado) no puede "desarchivar" nada
create or replace function impedir_reactivacion() returns trigger
language plpgsql set search_path = public as $$
begin
  if old.deleted_at is not null and new.deleted_at is null then
    raise exception 'Registro archivado: no se puede reactivar desde la app';
  end if;
  return new;
end; $$;

create or replace function rechazar_si_finca_archivada() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.deleted_at is null
     and exists (select 1 from fincas where id = new.finca_id and deleted_at is not null) then
    raise exception 'La finca está archivada';
  end if;
  return new;
end; $$;

-- ============ RLS, permisos y updated_at para todas las tablas de datos ============
do $$
declare t text;
begin
  foreach t in array array['fincas','lotes','tareas','costos','cosechas','ventas'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy %I on %I for select to authenticated using (productor_id = (select auth.uid()))', t||'_ver', t);
    execute format('create policy %I on %I for insert to authenticated with check (productor_id = (select auth.uid()))', t||'_crear', t);
    execute format('create policy %I on %I for update to authenticated using (productor_id = (select auth.uid())) with check (productor_id = (select auth.uid()))', t||'_editar', t);
    -- Sin política de delete: solo archivado con deleted_at
    execute format('revoke all on %I from anon', t);
    execute format('revoke delete, truncate on %I from authenticated', t);
    -- La RLS restringe las filas; el grant de tabla es necesario para PostgREST
    execute format('grant select, insert, update on %I to authenticated', t);
    execute format('create trigger %I before update on %I for each row execute function set_updated_at()', t||'_updated_at', t);
    execute format('create trigger %I before update on %I for each row execute function impedir_reactivacion()', t||'_no_reactivar', t);
  end loop;
  -- Nada nuevo cuelga de una finca archivada
  foreach t in array array['lotes','tareas','costos','cosechas','ventas'] loop
    execute format('create trigger %I before insert or update on %I for each row execute function rechazar_si_finca_archivada()', t||'_finca_activa', t);
  end loop;
end $$;

-- Conflictos detectados en linderos y dinero. "r_" para que corra antes de updated_at
do $$
declare t text;
begin
  foreach t in array array['fincas','lotes','costos','cosechas','ventas'] loop
    execute format('create trigger %I before update on %I for each row execute function chequear_revision()', 'r_'||t||'_revision', t);
  end loop;
end $$;

-- ============ Historial de cambios (auditoría simple) ============
-- Se escribe en la MISMA transacción que el cambio: si falla, el cambio también se revierte
create table auditoria (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),       -- hora del servidor (UTC)
  actor uuid,                                  -- auth.uid() de quien hizo el cambio
  tabla text not null,
  registro_id uuid not null,
  accion text not null check (accion in ('crear','editar')),
  antes jsonb,
  despues jsonb
);
alter table auditoria enable row level security;   -- sin políticas: la app no la lee ni la edita
revoke all on auditoria from anon, authenticated;

create or replace function registrar_auditoria() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into auditoria (actor, tabla, registro_id, accion, antes, despues)
  values (
    auth.uid(), tg_table_name, new.id,
    case when tg_op = 'INSERT' then 'crear' else 'editar' end,
    case when tg_op = 'UPDATE' then to_jsonb(old) - 'geom' end,
    to_jsonb(new) - 'geom'
  );
  return new;
end; $$;

-- Cambios críticos: linderos, dinero y ventas. "z_" para que corra después de los demás triggers
do $$
declare t text;
begin
  foreach t in array array['fincas','lotes','costos','cosechas','ventas'] loop
    execute format('create trigger %I after insert or update on %I for each row execute function registrar_auditoria()', 'z_'||t||'_auditoria', t);
  end loop;
end $$;

-- ============ Enlaces públicos de labores (QR) ============
-- Se emiten EN EL SERVIDOR (compartir por WhatsApp ya requiere internet).
-- Solo se guarda el HASH del token; el token completo se ve una sola vez.
create table enlaces_tarea (
  id uuid primary key default gen_random_uuid(),
  productor_id uuid not null,
  finca_id uuid not null,
  tarea_id uuid not null,
  token_hash bytea not null unique,
  expira_at timestamptz not null,
  revocado_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (tarea_id, finca_id) references tareas(id, finca_id),
  foreign key (finca_id, productor_id) references fincas(id, productor_id)
);
alter table enlaces_tarea enable row level security;
create policy enlaces_ver_propios on enlaces_tarea for select to authenticated
  using (productor_id = (select auth.uid()));
-- La app solo lee (para mostrar "Enlace activo hasta…"); emitir y revocar van por RPC
revoke all on enlaces_tarea from anon, authenticated;
grant select (id, productor_id, finca_id, tarea_id, expira_at, revocado_at, created_at)
  on enlaces_tarea to authenticated;   -- nunca token_hash

create or replace function emitir_enlace(p_tarea uuid, p_dias int default 7)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_tarea tareas%rowtype;
  v_token text;
begin
  if p_dias not between 1 and 30 then raise exception 'Vencimiento entre 1 y 30 días'; end if;
  if coalesce((select valor from app_config where clave = 'qr_activo'), 'true') <> 'true' then
    raise exception 'Compartir está pausado temporalmente';
  end if;

  select t.* into v_tarea from tareas t
  join fincas f on f.id = t.finca_id
  left join lotes l on l.id = t.lote_id
  where t.id = p_tarea
    and t.productor_id = auth.uid()
    and t.deleted_at is null and f.deleted_at is null
    and (l.id is null or l.deleted_at is null);
  if not found then raise exception 'Labor no disponible para compartir'; end if;

  -- Un solo enlace activo por labor: emitir uno nuevo revoca el anterior
  update enlaces_tarea set revocado_at = now()
  where tarea_id = p_tarea and revocado_at is null;

  -- ~244 bits aleatorios sin depender de extensiones
  v_token := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');

  insert into enlaces_tarea (productor_id, finca_id, tarea_id, token_hash, expira_at)
  values (v_tarea.productor_id, v_tarea.finca_id, p_tarea,
          sha256(convert_to(v_token,'UTF8')), now() + make_interval(days => p_dias));

  return v_token;   -- la app arma https://<dominio>/t#<token>
end; $$;

create or replace function revocar_enlace(p_tarea uuid) returns void
language sql security definer set search_path = public as $$
  update enlaces_tarea set revocado_at = now()
  where tarea_id = p_tarea and productor_id = auth.uid() and revocado_at is null;
$$;

-- Vista pública: proyección FIJA, sin el nombre del colaborador ni datos del productor
create or replace function tarea_por_token(p_token text)
returns table (labor text, titulo text, instrucciones text, fecha_programada date,
               estado estado_tarea, finca text, lote text, vence timestamptz)
language sql stable security definer set search_path = public as $$
  select tl.nombre, t.titulo, t.descripcion, t.fecha_programada, t.estado,
         f.nombre, l.nombre, e.expira_at
  from enlaces_tarea e
  join tareas t on t.id = e.tarea_id
  join tipos_labor tl on tl.id = t.tipo_labor_id
  join fincas f on f.id = t.finca_id
  left join lotes l on l.id = t.lote_id
  where e.token_hash = sha256(convert_to(p_token,'UTF8'))
    and coalesce((select valor from app_config where clave = 'qr_activo'), 'true') = 'true'
    and e.revocado_at is null
    and e.expira_at > now()
    and t.deleted_at is null
    and f.deleted_at is null
    and (l.id is null or l.deleted_at is null);
$$;

revoke execute on function emitir_enlace(uuid,int), revocar_enlace(uuid), tarea_por_token(text) from public;
grant execute on function emitir_enlace(uuid,int), revocar_enlace(uuid) to authenticated;
grant execute on function tarea_por_token(text) to anon, authenticated;
