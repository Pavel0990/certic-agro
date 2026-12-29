import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alternarLabor,
  dinero,
  fechaCorta,
  hoyRD,
  leerNumero,
  leerTelefono,
  lunesDe,
  resumenSemana,
  sumarDias,
  textoLabor,
} from '../src/lib/reglas.ts';

const base = (o = {}) => ({
  version: 1,
  finca_activa_id: 'f',
  fincas: [],
  lotes: [],
  tareas: [],
  costos: [],
  cosechas: [],
  ventas: [],
  ...o,
});
const fila = (o) => ({ finca_id: 'f', deleted_at: null, fecha: '2026-12-09', ...o });

const labor = (o = {}) => ({
  id: 'a',
  serie_id: 'a',
  titulo: 'Deshoje',
  recurrencia_dias: 14,
  fecha_programada: '2026-12-01',
  estado: 'pendiente',
  completada_at: null,
  descripcion: null,
  created_at: 't0',
  updated_at: 't0',
  deleted_at: null,
  ...o,
});
const ctx = (ahora, nuevoId = 'b') => ({ ahora, hoy: '2026-12-07', nuevoId });

test('fechas en hora de RD, sin importar la zona del teléfono', () => {
  assert.equal(hoyRD(Date.parse('2026-12-08T03:59:00Z')), '2026-12-07');
  assert.equal(hoyRD(Date.parse('2026-12-08T04:00:00Z')), '2026-12-08');
  assert.equal(fechaCorta('2026-12-07'), 'lun 7 dic');
  assert.equal(sumarDias('2026-12-28', 14), '2027-01-11');
  assert.equal(lunesDe('2026-12-13'), '2026-12-07');
  assert.equal(lunesDe('2026-12-07'), '2026-12-07');
});

test('números con comas y puntos; lo dudoso se rechaza', () => {
  assert.equal(leerNumero('1,500.00'), 1500);
  assert.equal(leerNumero('RD$ 20,000'), 20000);
  assert.equal(leerNumero('12.5'), 12.5);
  for (const malo of ['', '1,5', '1.500', '1.500,00', '-3', 'abc', '99999999999']) {
    assert.equal(leerNumero(malo), null, malo);
  }
  assert.equal(dinero(1500), 'RD$ 1,500');
  assert.equal(dinero(-0.5), '−RD$ 0.50');
});

test('teléfonos dominicanos', () => {
  assert.equal(leerTelefono('809 555 0142'), '8095550142');
  assert.equal(leerTelefono('+1 (829) 555-0142'), '8295550142');
  assert.equal(leerTelefono('555 0142'), null);
});

test('la labor recurrente sigue desde la fecha real', () => {
  const r = alternarLabor([labor()], 'a', ctx('t1'));
  assert.equal(r.siguiente.fecha_programada, '2026-12-21');
  assert.equal(r.labores.length, 2);
  assert.equal(r.labores[0].estado, 'hecha');
});

test('marcar, desmarcar y marcar no duplica la siguiente', () => {
  const uno = alternarLabor([labor()], 'a', ctx('t1')).labores;
  const dos = alternarLabor(uno, 'a', ctx('t2')).labores;
  assert.equal(dos.filter((l) => !l.deleted_at).length, 1);
  const tres = alternarLabor(dos, 'a', ctx('t3', 'c')).labores;
  assert.equal(tres.filter((l) => !l.deleted_at && l.estado === 'pendiente').length, 1);
});

test('si la siguiente fue editada, desmarcar la respeta y no se crea otra', () => {
  const uno = alternarLabor([labor()], 'a', ctx('t1')).labores;
  uno[1] = { ...uno[1], asignado_a: 'Juan', updated_at: 't1b' };
  const dos = alternarLabor(uno, 'a', ctx('t2')).labores;
  assert.equal(dos.filter((l) => !l.deleted_at).length, 2);
  assert.equal(alternarLabor(dos, 'a', ctx('t3', 'c')).siguiente, null);
});

test('una labor sin repetición no crea otra', () => {
  const r = alternarLabor([labor({ recurrencia_dias: null })], 'a', ctx('t1'));
  assert.equal(r.labores.length, 1);
});

test('ejemplo del contrato: 100 cajas, 60 vendidas a 500, 20,000 cobrados', () => {
  const r = resumenSemana(
    base({
      cosechas: [fila({ id: 'c', cantidad: 100, unidad_id: 'caja' })],
      ventas: [
        fila({
          id: 'v',
          cosecha_id: 'c',
          cantidad: 60,
          unidad_id: 'caja',
          precio_unitario: 500,
          monto_cobrado: 20000,
        }),
      ],
      costos: [fila({ monto: 18000 }), fila({ monto: 999, deleted_at: 'x' })],
    }),
    'f',
    '2026-12-07'
  );
  assert.equal(r.vendido, 30000);
  assert.equal(r.cobrado, 20000);
  assert.equal(r.porCobrar, 10000);
  assert.equal(r.resultado, 2000);
  assert.equal(r.siCobrasTodo, 12000);
  assert.deepEqual(r.sinValorar, [{ unidad_id: 'caja', cantidad: 40 }]);
});

test('no se suman unidades distintas, ni otra finca, ni otra semana', () => {
  const r = resumenSemana(
    base({
      cosechas: [
        fila({ id: '1', cantidad: 10, unidad_id: 'caja' }),
        fila({ id: '2', cantidad: 5, unidad_id: 'caja' }),
        fila({ id: '3', cantidad: 3, unidad_id: 'quintal' }),
        fila({ id: '4', cantidad: 7, unidad_id: 'caja', finca_id: 'g' }),
        fila({ id: '5', cantidad: 7, unidad_id: 'caja', fecha: '2026-12-14' }),
      ],
      ventas: [
        fila({ fecha: '2026-11-30', cantidad: 3, precio_unitario: 0.1, monto_cobrado: 0.1 }),
      ],
    }),
    'f',
    '2026-12-07'
  );
  assert.deepEqual(r.produccion, [
    { unidad_id: 'caja', cantidad: 15 },
    { unidad_id: 'quintal', cantidad: 3 },
  ]);
  assert.equal(r.vendido, 0);
  assert.equal(r.porCobrarOtras, 0.2);
});

test('el texto de WhatsApp sale completo', () => {
  assert.equal(
    textoLabor(
      labor({ fecha_programada: '2026-12-07', descripcion: 'Con guantes' }),
      'La Esperanza',
      'Lote Norte'
    ),
    '🍌 Labor: Deshoje · Finca La Esperanza · Lote Norte · lun 7 dic · Instrucciones: Con guantes'
  );
});
