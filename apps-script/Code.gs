/**
 * Paneles de dirección EvelynA — guarda los datos del panel de cada cliente.
 *
 * Va en un proyecto de Apps Script creado DESDE el Sheet "EvelynA I Paneles de dirección"
 * (Extensiones → Apps Script). Implementar → Aplicación web, "Ejecutar como: yo",
 * "Quién tiene acceso: cualquier persona". La URL /exec va en ENDPOINT, dentro de app.js.
 *
 * OJO: en el GET el cliente va en "cl": Apps Script reserva el parámetro "c" y responde 400.
 * Hoja "Claves": columnas Cliente | Clave. Una fila por cliente (weber, gulli, noctis).
 *   Las claves NO están en el repo: viven solo en el Sheet y en el link de cada cliente (#k=...).
 * Hoja "Datos": Cliente | Actualizado | JSON. La escribe el script.
 * Una hoja visible por cliente ("Panel · weber", etc.) con el resumen legible.
 */

function doGet(e) {
  const p = e.parameter || {};
  if (p.action !== 'read') return json_({ ok: false, error: 'acción' });
  if (!claveOk_(p.cl, p.k)) return json_({ ok: false, error: 'clave' });
  const fila = filaDatos_(p.cl);
  if (!fila) return json_({ ok: true, datos: null });
  return json_({ ok: true, datos: JSON.parse(fila.json || 'null'), actualizado: fila.actualizado });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (d.action !== 'save') return json_({ ok: false, error: 'acción' });
    if (!claveOk_(d.c, d.k)) return json_({ ok: false, error: 'clave' });
    const ss = SpreadsheetApp.getActive();
    const sh = hoja_(ss, 'Datos', ['Cliente', 'Actualizado', 'JSON']);
    const ahora = Utilities.formatDate(new Date(), 'America/Argentina/Buenos_Aires', 'dd/MM/yyyy HH:mm');
    const json = JSON.stringify(d.datos || {});
    const f = filaDatos_(d.c);
    if (f) sh.getRange(f.fila, 2, 1, 2).setValues([[ahora, json]]);
    else sh.appendRow([d.c, ahora, json]);
    if (d.resumen && d.resumen.length) {
      const r = hoja_(ss, 'Panel · ' + d.c, null);
      r.clearContents();
      r.getRange(1, 1, d.resumen.length, d.resumen[0].length).setValues(d.resumen);
    }
    return json_({ ok: true, actualizado: ahora });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function claveOk_(c, k) {
  if (!c || !k) return false;
  const sh = SpreadsheetApp.getActive().getSheetByName('Claves');
  if (!sh) return false;
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]).trim() === c && String(v[i][1]).trim() === k) return true;
  return false;
}

function filaDatos_(c) {
  const sh = SpreadsheetApp.getActive().getSheetByName('Datos');
  if (!sh) return null;
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] === c) return { fila: i + 1, actualizado: String(v[i][1]), json: v[i][2] };
  return null;
}

function hoja_(ss, nombre, titulos) {
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    if (titulos) sh.appendRow(titulos);
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
