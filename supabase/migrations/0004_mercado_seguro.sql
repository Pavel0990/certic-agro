-- CERTIC AGRO · Migración 0004 · Permisos finos del mercado
-- 0002 daba insert/update de la fila completa a comprador y vendedor. Llamando a la
-- API sin pasar por la app, el comprador podía aceptar su propio pedido, cambiarle la
-- publicación o crear el envío ya "cotizado" en RD$ 0. Aquí se cierra. Solo aditiva.

-- ============ Pedidos ============
revoke insert, update on mercado_pedidos from authenticated;
grant insert (id, publicacion_id, comprador_id, cantidad, precio_ofrecido, mensaje, quiere_logistica)
  on mercado_pedidos to authenticated;
grant update (estado, revision) on mercado_pedidos to authenticated;

-- Quién puede mover cada estado. Rechazado, cancelado y completado son finales.
create or replace function mercado_mover_pedido() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.estado = old.estado or auth.uid() is null then return new; end if;
  if (auth.uid() = old.vendedor_id and (old.estado, new.estado) in
        (('pendiente','aceptado'), ('pendiente','rechazado'), ('aceptado','completado')))
     or (auth.uid() = old.comprador_id and (old.estado, new.estado) = ('pendiente','cancelado')) then
    return new;
  end if;
  raise exception 'Ese cambio no está permitido en este pedido';
end; $$;
create trigger mercado_pedido_estado before update on mercado_pedidos
  for each row execute function mercado_mover_pedido();

-- La cantidad pedida no puede pasar de la disponible.
create or replace function mercado_revisar_cantidad() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from mercado_publicaciones
             where id = new.publicacion_id and cantidad_disponible < new.cantidad) then
    raise exception 'No hay tanta cantidad disponible';
  end if;
  return new;
end; $$;
create trigger mercado_pedido_cantidad before insert on mercado_pedidos
  for each row execute function mercado_revisar_cantidad();

-- Un toque viejo en otro teléfono no pisa un estado más nuevo (igual que en 0001).
create trigger a_mercado_pedido_revision before update on mercado_pedidos
  for each row execute function chequear_revision();
create trigger a_mercado_pub_revision before update on mercado_publicaciones
  for each row execute function chequear_revision();

-- ============ Envíos ============
revoke insert, update on mercado_logistica from authenticated;
revoke update (estado, notas) on mercado_logistica from authenticated;
grant insert (id, pedido_id, origen, destino, notas) on mercado_logistica to authenticated;
grant update (estado, notas) on mercado_logistica to authenticated;

-- El comprador solo cancela, y solo antes de que salga; lo demás es del equipo Certic.
create or replace function mercado_mover_envio() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.estado = old.estado or auth.uid() is null or es_admin() then return new; end if;
  if new.estado = 'cancelada' and old.estado in ('solicitada','cotizada') then return new; end if;
  raise exception 'Solo el equipo Certic puede cambiar el estado del envío';
end; $$;
create trigger mercado_logistica_estado before update on mercado_logistica
  for each row execute function mercado_mover_envio();

-- Sin pedido no hay envío: rechazarlo o cancelarlo lo saca de la cola de Certic.
create or replace function mercado_cancelar_envio() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update mercado_logistica set estado = 'cancelada'
  where pedido_id = new.id and estado in ('solicitada','cotizada');
  return null;
end; $$;
create trigger mercado_pedido_sin_envio after update on mercado_pedidos
  for each row when (new.estado in ('rechazado','cancelado') and old.estado = 'pendiente')
  execute function mercado_cancelar_envio();
