-- CERTIC AGRO · Migración 0003 · Panel admin de logística
-- El equipo Certic (rol 'admin') necesita ver las publicaciones enlazadas a los
-- pedidos con logística, aunque ya no estén 'activas' (pausadas/vendidas), para
-- dar contexto al envío. Las solicitudes de logística y los pedidos ya son
-- visibles para es_admin() (políticas log_ver / ped_ver de 0002).

create policy pub_ver_admin on mercado_publicaciones for select to authenticated
  using (es_admin());

-- La app consulta si el usuario es admin para mostrar el panel.
grant execute on function es_admin() to authenticated;
