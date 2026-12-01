-- CERTIC AGRO · Catálogos iniciales (v5). Sin datos personales.
insert into cultivos (nombre) values ('banano'),('plátano'),('arroz'),('cacao'),('otro')
on conflict (nombre) do nothing;

-- Labores del banano: frecuencias EN BLANCO hasta validarlas con bananeros (etapa 0, D3)
insert into tipos_labor (cultivo_id, nombre, orden)
select c.id, l.nombre, l.orden
from cultivos c,
     (values ('deshije',1),('deshoje',2),('desflore',3),('embolse',4),('apuntalamiento',5),
             ('fertilización',6),('fumigación',7),('control de malezas',8),('riego',9),
             ('drenaje',10),('cosecha',11),('otro',99)) as l(nombre, orden)
where c.nombre = 'banano'
on conflict (cultivo_id, nombre) do nothing;

-- Labores generales (cualquier cultivo)
insert into tipos_labor (cultivo_id, nombre, orden)
values (null,'siembra',1),(null,'fertilización',2),(null,'fumigación',3),(null,'riego',4),
       (null,'control de malezas',5),(null,'cosecha',6),(null,'otro',99);

insert into unidades (id, nombre, tipo) values
  ('caja','Caja','conteo'),('racimo','Racimo','conteo'),
  ('quintal','Quintal','peso'),('libra','Libra','peso'),('kg','Kilogramo','peso')
on conflict (id) do nothing;

insert into app_config (clave, valor) values
  ('version_minima','1.0.0'),
  ('terminos_version_vigente','2026-12'),
  ('qr_activo','true'),
  ('dias_acceso_offline','7')
on conflict (clave) do nothing;
