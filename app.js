/* Panel de dirección EvelynA — un panel por cliente.
   ENDPOINT: URL /exec del Apps Script (apps-script/Code.gs). Vacío = modo prueba (solo este navegador).
   La clave de acceso viaja en el link (#k=...), nunca en el repo. */
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbxK60FaJNqngzKdUXRHYL-sBCVF7efisalJ9yL_XmHWlfi7MMqRLVd0q2bhpaAOStOhCg/exec';
{
const P = window.PANEL;
const M = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
const K = [['f','Facturación'],['c','Consultas'],['n','Clientes nuevos'],['r','Clientes fidelizados']];
const QN = ['1er','2do','3er','4to'];
const vacio = () => ({f:Array(12).fill(null),c:Array(12).fill(null),n:Array(12).fill(null),r:Array(12).fill(null)});
const nuevo = () => ({mode:'mes',m:vacio(),t:{f:null,c:null,n:null,r:null},a27:vacio(),gN:10,gR:10,pr:25,cv:20,sc:'m',lev:['c','c','c','c'],cvSet:false});
let D = nuevo();
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const sum = a => a.reduce((s, v) => s + (+v || 0), 0);
const f = n => Math.round(n).toLocaleString('es-AR');
const fm = n => '$ ' + (Math.round(n * 10) / 10).toLocaleString('es-AR') + ' M';
const fp = n => '$ ' + (Math.round(n * 1e6 / 1000) * 1000).toLocaleString('es-AR');
const val = (k, n) => k === 'f' ? fm(n) : f(n);
const pc = n => (n * 100).toFixed(1).replace('.', ',') + '%';
const sg = n => (n >= 0 ? '+' : '') + Math.round(n * 100) + '%';
const num = v => v === null || v === '' || v === undefined ? '' : String(v).replace('.', ',');

/* ---------- clave y guardado ---------- */
const LK = 'pd-k-' + P.slug, LD = 'pd-d-' + P.slug;
let KEY = (location.hash.match(/k=([\w-]+)/) || [])[1] || '';
try { if (KEY) localStorage.setItem(LK, KEY); else KEY = localStorage.getItem(LK) || ''; } catch (e) {}
const st = (t, err) => { const s = $('save'); s.textContent = t; s.classList.toggle('err', !!err); };
let timer = null, guardando = false, otraVez = false;
function guardar() {
  try { localStorage.setItem(LD, JSON.stringify(D)); } catch (e) {}
  clearTimeout(timer); st('Guardando…');
  timer = setTimeout(enviar, 1200);
}
async function enviar() {
  if (!ENDPOINT) { st('Modo prueba: guardado en este navegador'); return; }
  if (guardando) { otraVez = true; return; }
  guardando = true;
  try {
    const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'save', c: P.slug, k: KEY, datos: D, resumen: resumen() }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'error');
    st('Guardado ' + new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) { st('No se pudo guardar. Reintento en unos segundos…', true); setTimeout(enviar, 8000); }
  guardando = false;
  if (otraVez) { otraVez = false; enviar(); }
}
async function cargar() {
  if (!ENDPOINT) { try { const l = JSON.parse(localStorage.getItem(LD) || 'null'); if (l) D = Object.assign(nuevo(), l); } catch (e) {} st('Modo prueba'); return true; }
  st('Cargando…');
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(ENDPOINT + '?action=read&cl=' + encodeURIComponent(P.slug) + '&k=' + encodeURIComponent(KEY), { cache: 'no-store' });
      const j = await r.json();
      if (!j.ok) { if (j.error === 'clave') return false; throw new Error(j.error); }
      if (j.datos) D = Object.assign(nuevo(), j.datos);
      st(j.actualizado ? 'Guardado ' + j.actualizado : 'Listo para cargar');
      return true;
    } catch (e) { await new Promise(r => setTimeout(r, 1500)); }
  }
  try { const l = JSON.parse(localStorage.getItem(LD) || 'null'); if (l) D = Object.assign(nuevo(), l); } catch (e) {}
  st('Sin conexión con el Sheet: mostrando lo último de este navegador', true);
  return true;
}

/* ---------- cuentas ---------- */
const tot = k => D.mode === 'mes' ? sum(D.m[k]) : (+D.t[k] || 0);
const hay = () => tot('f') > 0 && (tot('n') + tot('r')) > 0;
const mensual = () => D.mode === 'mes' && [0,1,2,3].every(q => sum(D.m.f.slice(q*3, q*3+3)) > 0);
const share = (k, q) => mensual() && sum(D.m[k]) > 0 ? sum(D.m[k].slice(q*3, q*3+3)) / sum(D.m[k]) : .25;
const upto = (k, m) => mensual() && sum(D.m[k]) > 0 ? sum(D.m[k].slice(0, m)) / sum(D.m[k]) : m / 12;
const cargados = () => { let m = 0; D.a27.f.forEach((v, i) => { if (v !== null && v !== '') m = i + 1; }); return m; };
const SC = { p: ['Prudente', 5, 5], m: ['Moderado', 10, 10], a: ['Ambicioso', 20, 15] };
function goals() {
  const F26 = tot('f'), C26 = tot('c'), N26 = tot('n'), R26 = tot('r');
  const N = N26 * (1 + D.gN/100), R = R26 * (1 + D.gR/100), cv = D.cv/100, C = cv ? N/cv : 0;
  const t26 = F26 / ((N26 + R26) || 1), t27 = t26 * (1 + D.pr/100), F = t27 * (N + R);
  return { F26, C26, N26, R26, F, N, C, R, cv, cv26: C26 ? N26/C26 : 0, t26, t27, G: { f: F, c: C, n: N, r: R } };
}
function resumen() {
  if (!hay()) return null;
  const g = goals(), rows = [];
  rows.push(['Panel de dirección · ' + P.cliente, '', '', '', '', '']);
  rows.push(['2026', 'Facturación ($M)', 'Consultas', 'Clientes nuevos', 'Clientes fidelizados', '']);
  if (D.mode === 'mes') M.forEach((m, i) => rows.push([m, D.m.f[i] ?? '', D.m.c[i] ?? '', D.m.n[i] ?? '', D.m.r[i] ?? '', '']));
  rows.push(['Total 2026', tot('f'), tot('c'), tot('n'), tot('r'), '']);
  rows.push(['', '', '', '', '', '']);
  rows.push(['Objetivo 2027', 'Facturación ($M)', 'Consultas', 'Clientes nuevos', 'Clientes fidelizados', 'Palanca']);
  const L = { c: 'Consultas', n: 'Clientes nuevos', r: 'Clientes fidelizados' };
  [0,1,2,3].forEach(q => rows.push([QN[q] + ' trimestre', +(g.F*share('f',q)).toFixed(1), Math.round(g.C*share('c',q)), Math.round(g.N*share('n',q)), Math.round(g.R*share('r',q)), L[D.lev[q]]]));
  rows.push(['Total 2027', +g.F.toFixed(1), Math.round(g.C), Math.round(g.N), Math.round(g.R), '']);
  rows.push(['Supuestos', 'Nuevos ' + sg(D.gN/100), 'Fidelizados ' + sg(D.gR/100), 'Precios ' + sg(D.pr/100), 'Conversión ' + D.cv + '%', '']);
  rows.push(['', '', '', '', '', '']);
  rows.push(['Seguimiento 2027', 'Facturación ($M)', 'Consultas', 'Clientes nuevos', 'Clientes fidelizados', '']);
  M.forEach((m, i) => rows.push([m, D.a27.f[i] ?? '', D.a27.c[i] ?? '', D.a27.n[i] ?? '', D.a27.r[i] ?? '', '']));
  return rows;
}

/* ---------- pantalla ---------- */
const TABS = [['historia','1 · Lo que pasó'],['proyeccion','2 · Proyección 2027'],['seguimiento','Seguimiento 2027'],['palanca','Palanca → tablero de trabajo']];
let TAB = 'historia';
try { TAB = localStorage.getItem('pd-tab-' + P.slug) || TAB; } catch (e) {}
function showTab(k) {
  TAB = TABS.some(t => t[0] === k) ? k : 'historia';
  try { localStorage.setItem('pd-tab-' + P.slug, TAB); } catch (e) {}
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === TAB));
  document.querySelectorAll('[data-tab]').forEach(s => s.hidden = s.dataset.tab !== TAB);
  hero();
}
const inp = (y, k, i, v) => `<input inputmode="decimal" data-y="${y}" data-k="${k}" data-i="${i}" value="${esc(num(v))}" aria-label="${k} ${y} ${i}">`;
const HEAD = `<thead><tr><th>Mes</th><th>Facturación ($M)</th><th>Consultas</th><th>Clientes nuevos</th><th>Conversión</th><th>Clientes fidelizados</th></tr></thead>`;
function tablaMes(y, src) {
  const body = M.map((m, i) => { const c = src.c[i], n = src.n[i]; const cv = (+c && n !== null && n !== '') ? pc(n/c) : '';
    return `<tr><td>${m}</td><td>${inp(y,'f',i,src.f[i])}</td><td>${inp(y,'c',i,c)}</td><td>${inp(y,'n',i,n)}</td><td>${cv}</td><td>${inp(y,'r',i,src.r[i])}</td></tr>`; }).join('');
  const C = sum(src.c), N = sum(src.n);
  return HEAD + `<tbody>${body}</tbody><tfoot><tr><td>Total</td><td>${fm(sum(src.f))}</td><td>${f(C)}</td><td>${f(N)}</td><td>${C ? pc(N/C) : ''}</td><td>${f(sum(src.r))}</td></tr></tfoot>`;
}
function tablaAnio() {
  const t = D.t;
  return `<thead><tr><th>Total 2026</th><th>Valor</th></tr></thead><tbody>` + K.map(([k, n]) => `<tr><td>${n}${k === 'f' ? ' ($M)' : ''}</td><td>${inp('2026',k,'t',t[k])}</td></tr>`).join('') + `<tr><td>Conversión</td><td>${+t.c ? pc(t.n/t.c) : ''}</td></tr></tbody>`;
}
function hero() {
  const H = TAB === 'historia', g = goals(), ok = hay();
  $('big3').style.gridTemplateColumns = '';
  if (H || !ok) {
    $('kick').textContent = 'Lo que facturó ' + P.cliente;
    $('h1').textContent = ok ? `${fm(g.F26)} en 2026` : 'Empecemos por 2026';
    $('hp').textContent = ok ? `${f(g.N26)} clientes nuevos de ${f(g.C26)} consultas (${Math.round(g.cv26*100)} de cada 100) y ${f(g.R26)} compras de clientes fidelizados. Ticket promedio: ${fp(g.t26)}.` : 'Cargá la facturación, las consultas y los clientes de 2026. Con eso el panel arma la proyección de 2027.';
    $('big3').innerHTML = ok ? [[g.C26,'consultas'],[g.N26,'clientes nuevos'],[g.R26,'clientes fidelizados']].map(([v, x]) => `<div><b>${f(v)}</b><span>${x} en 2026</span></div>`).join('') : '';
    $('hnote').textContent = ok ? 'Datos cargados de 2026.' : '';
    return;
  }
  $('kick').textContent = 'Objetivo anual 2027 · ' + P.cliente;
  $('h1').textContent = `Facturar ${fm(g.F)} en 2027`;
  $('hp').textContent = `${sg(g.F/g.F26 - 1)} sobre 2026. Sale de ${f(g.N)} clientes nuevos y ${f(g.R)} compras de clientes fidelizados, con un ticket promedio de ${fp(g.t27)}.`;
  $('big3').innerHTML = [[g.C,'consultas'],[g.N,'clientes nuevos'],[g.R,'clientes fidelizados']].map(([v, x]) => `<div><b>${f(v)}</b><span>${x}</span></div>`).join('');
  $('hnote').textContent = 'Sale de lo que pasó en 2026 y de la proyección elegida.';
}
function render() {
  const g = goals(), ok = hay();
  document.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === D.mode));
  $('t26').innerHTML = D.mode === 'mes' ? tablaMes('2026', D.m) : tablaAnio();
  [['gN','oN',1],['gR','oR',1],['pr','oP',1],['cv','oC',0]].forEach(([i, o, s]) => { $(i).value = D[i]; $(o).textContent = (s && D[i] >= 0 ? '+' : '') + D[i] + '%'; });
  $('scen').innerHTML = Object.entries(SC).map(([k, [n, a, b]]) => `<button data-s="${k}" aria-pressed="${D.sc === k}">${n} · ${sg(a/100)} nuevos, ${sg(b/100)} fidelizados</button>`).join('') + `<button data-s="x" aria-pressed="${D.sc === 'x'}">A mano</button>`;
  const vacioTxt = '<div class="empty">Primero cargá 2026 en el paso 1.</div>';
  $('res').innerHTML = ok ? `<span>Facturación 2027 propuesta</span><b>${fm(g.F)}</b><span>${sg(g.F/g.F26 - 1)} sobre 2026 (${fm(g.F26)}) · ticket ${fp(g.t26)} → ${fp(g.t27)}</span>` : vacioTxt;
  $('chain').innerHTML = ok ? `<div><small>Clientes nuevos 2027</small><b>${f(g.N)}</b><small>2026: ${f(g.N26)}</small></div><div><small>de cada 100 consultas</small><b>${D.cv}</b><small>se vuelven clientes · 2026: ${Math.round(g.cv26*100)}</small></div><div><small>= consultas necesarias</small><b>${f(g.C)}</b><small>2026: ${f(g.C26)}</small></div>` : '';
  $('chain').hidden = !ok;
  $('qLead').textContent = mensual() ? 'La meta se reparte según cómo se movió cada trimestre de 2026, así respeta la estacionalidad del negocio.' : 'La meta se reparte en partes iguales, porque 2026 no está cargado mes a mes.';
  $('qs').innerHTML = ok ? [0,1,2,3].map(q => `<div class="q"><h3>${QN[q]} trimestre · ${M[q*3]}–${M[q*3+2]}</h3><dl><dt>Facturación</dt><dd>${fm(g.F*share('f',q))}</dd><dt>Consultas</dt><dd>${f(g.C*share('c',q))}</dd><dt>Clientes nuevos</dt><dd>${f(g.N*share('n',q))}</dd><dt>Fidelizados</dt><dd>${f(g.R*share('r',q))}</dd></dl></div>`).join('') : vacioTxt;
  $('t27').innerHTML = tablaMes('2027', D.a27);
  const m = cargados();
  $('segT').textContent = `Cómo vamos en 2027 · ${m} de 12 meses cargados`;
  const real = { f: sum(D.a27.f), c: sum(D.a27.c), n: sum(D.a27.n), r: sum(D.a27.r) }, conv = real.c ? real.n/real.c : 0;
  $('bars').innerHTML = !ok ? vacioTxt : !m ? '<div class="empty">En enero se carga el primer mes y acá aparece cómo vamos.</div>' :
    K.map(([k, x]) => { const goal = g.G[k], e = upto(k, m), r = real[k], q = r / (goal*e || 1); const [s, l] = q >= 1 ? ['ok','Adelante'] : q >= .9 ? ['mid','Justo'] : ['bad','Atrás'];
      return `<div class="bar"><div class="h"><b>${x} <span class="pill ${s}">${l}</span></b><span>${val(k,r)} de ${val(k,goal)} · ${pc(goal ? r/goal : 0)}</span></div><div class="track"><i style="width:${Math.min(100, goal ? r/goal*100 : 0)}%"></i><u style="left:${e*100}%"></u></div></div>`; }).join('')
    + `<div class="bar"><div class="h"><b>Conversión <span class="pill ${conv >= g.cv ? 'ok' : conv >= g.cv*.9 ? 'mid' : 'bad'}">${conv >= g.cv ? 'En meta' : 'Bajo la meta'}</span></b><span>${Math.round(conv*100)} de cada 100 · meta ${D.cv}</span></div><div class="track"><i style="width:${Math.min(100, g.cv ? conv/g.cv*100 : 0)}%"></i><u style="left:100%"></u></div></div>`;
  const L = { c: ['Consultas','Que nos encuentren más'], n: ['Clientes nuevos','Convertir más consultas'], r: ['Clientes fidelizados','Que los clientes vuelvan'] };
  $('levs').innerHTML = !ok ? vacioTxt : [0,1,2,3].map(q => { const k = D.lev[q], [lt, pt] = L[k], meta = g.G[k]*share(k,q), real = sum(D.a27[k].slice(q*3, q*3+3));
    return `<div class="qlev"><h3>${QN[q]} trimestre · ${M[q*3]}–${M[q*3+2]}</h3><div class="pick" data-q="${q}">${Object.entries(L).map(([kk, [x]]) => `<button data-k="${kk}" aria-pressed="${k === kk}">${x}</button>`).join('')}</div>
      <div class="p1"><b>P1 · ${pt}</b><br>${lt}: ${f(meta)} en el trimestre</div>
      <div class="bar"><div class="h"><span>${f(real)} de ${f(meta)}</span><span>${meta ? Math.round(real/meta*100) : 0}%</span></div><div class="track"><i style="width:${Math.min(100, meta ? real/meta*100 : 0)}%"></i></div></div></div>`; }).join('');
  hero();
}

/* ---------- eventos ---------- */
$('tabs').innerHTML = TABS.map(([k, t]) => `<button role="tab" data-k="${k}">${t}</button>`).join('');
$('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showTab(b.dataset.k); });
$('mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { D.mode = b.dataset.m; guardar(); render(); } });
$('scen').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; D.sc = b.dataset.s; if (SC[D.sc]) { D.gN = SC[D.sc][1]; D.gR = SC[D.sc][2]; } guardar(); render(); });
['gN','gR','pr','cv'].forEach(k => $(k).addEventListener('input', e => { D[k] = +e.target.value; if (k === 'gN' || k === 'gR') D.sc = 'x'; if (k === 'cv') D.cvSet = true; guardar(); render(); }));
$('levs').addEventListener('click', e => { const b = e.target.closest('button'), p = e.target.closest('[data-q]'); if (b && p) { D.lev[+p.dataset.q] = b.dataset.k; guardar(); render(); } });
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches('td input')) return;
  const raw = t.value.trim(), v = raw.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(raw) ? raw.replace(/\./g, '').replace(',', '.') : raw, n = v === '' ? null : Math.max(0, +v || 0), { y, k, i } = t.dataset;
  if (y === '2027') D.a27[k][+i] = n; else if (i === 't') D.t[k] = n; else D.m[k][+i] = n;
  if (!D.cvSet && tot('c') > 0) D.cv = Math.max(5, Math.min(50, Math.round(tot('n')/tot('c')*100) || 20));
  guardar(); render();
});

(async () => {
  if (ENDPOINT && !KEY) { $('gate').hidden = false; return; }
  const ok = await cargar();
  if (!ok) { $('gate').hidden = false; st(''); return; }
  $('app').hidden = false; render(); showTab(TAB);
})();
}
