{
const D = window.DATOS;
const $ = id => document.getElementById(id);
const limpia = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CAMINOS = window.CAMINOS || {}, NORMAS = window.NORMAS || {};
const max = d => Math.max(d.ia, d.rob);
const esRob = d => d.rob > d.ia;
const porId = id => D.find(d => d.id === id);
for (const d of D) d.claves = [limpia(d.n), limpia(d.n.replace(/\/as?\b/g, '')), ...d.s.map(limpia)];

const pesos = n => '$' + String(Math.round(n / 1e4) * 1e4).replace(/\B(?=(\d{3})+$)/g, '.');
const NACIONAL = 600000; // mediana Casen 2024, 30 horas o más

// ---------- Buscador ----------
const telefono = matchMedia('(max-width:700px)');
function buscar(texto) {
  const q = limpia(texto);
  if (!q) return [];
  const puntos = k => k === q ? 4 : k.startsWith(q) ? 3 : k.split(/[ /]/).some(p => p.startsWith(q)) ? 2
    : q.length > 3 && k.includes(q) ? 1 : k.length > 3 && ` ${q} `.includes(` ${k} `) ? 1.5 : 0;
  return D.map(d => [Math.max(...d.claves.map(puntos)), d]).filter(x => x[0])
    .sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[1]);
}

function buscador(form, input, lista, elegir) {
  let ops = [], act = -1;
  const cerrar = () => { lista.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const pintar = () => {
    lista.innerHTML = ops.length
      ? ops.map((d, i) => `<li role="option" id="${lista.id}-${i}" data-i="${i}" aria-selected="${i === act}">${esc(d.n)}</li>`).join('')
      : '<li class="nada">No tenemos ese trabajo. Prueba con uno parecido o más general.</li>';
    lista.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (act >= 0) {
      input.setAttribute('aria-activedescendant', `${lista.id}-${act}`);
      lista.children[act].scrollIntoView({ block: 'nearest' });
    }
  };
  const listo = d => {
    input.value = d.n;
    cerrar();
    if (telefono.matches) input.blur(); // cierra el teclado, que tapa el resultado
    elegir(d);
  };
  input.addEventListener('input', () => { act = -1; ops = buscar(input.value); input.value.trim() ? pintar() : cerrar(); });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('blur', () => setTimeout(cerrar, 150));
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') cerrar();
    if (!/^Arrow(Up|Down)$/.test(e.key) || lista.hidden || !ops.length) return;
    e.preventDefault();
    act = (act + (e.key === 'ArrowDown' ? 1 : -1) + ops.length) % ops.length;
    pintar();
  });
  lista.addEventListener('pointerdown', e => {
    const li = e.target.closest('[data-i]');
    e.preventDefault();
    if (li) listo(ops[li.dataset.i]);
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!input.value.trim()) return input.focus();
    ops = buscar(input.value);
    ops.length ? listo(ops[Math.max(act, 0)]) : pintar();
  });
}

// ---------- Figura: exactamente 100 bloques ----------
const PLANO = ['...HHHH...', '..HHHHHH..', '..HSSSSH..', '..SESSES..', '..SSSSSS..', '...SSSS...',
  '.CCCCCCCC.', 'CCCCCCCCCC', 'CCCCCCCCCC', 'SCCCCCCCCS', 'S.CCCCCC.S',
  '..PPPPPP..', '..PP..PP..', '..PP..PP..', '..PP..PP..', '..ZZ..ZZ..'];
const ROPA = { 11: '#2b59c3', 13: '#2b59c3', 15: '#6a3fb5', 17: '#e2622a', 19: '#f4f1ea', 21: '#d6457a', 23: '#3b4a63', 25: '#17734a',
  27: '#d6457a', 29: '#28a6a6', 31: '#28a6a6', 33: '#2c4a7c', 35: '#f7f4ee', 37: '#4a8f3c', 39: '#d6457a', 41: '#2b59c3', 43: '#6a3fb5',
  45: '#4a8f3c', 47: '#e2622a', 49: '#3d6f8f', 51: '#3d6f8f', 53: '#2f7f5f' };
const PIEL = ['#e8b48a', '#b9764a', '#8a5433', '#f0c8a2'], PELO = ['#3a241a', '#1f1713', '#7a4320'];
const L = 30, P = 9, PISO = 16 * L + 30;
const semilla = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function bloque(color, x, y, extra = '', datos = '') {
  return `<g class="b"${datos} style="transform:translate(${x}px,${y}px)"><path d="M0 0l${P} -${P}h${L}l-${P} ${P}z" fill="${color}"/><path d="M0 0l${P} -${P}h${L}l-${P} ${P}z" fill="#fff" opacity=".35"/>`
    + `<path d="M${L} 0l${P} -${P}v${L}l-${P} ${P}z" fill="${color}"/><path d="M${L} 0l${P} -${P}v${L}l-${P} ${P}z" fill="#000" opacity=".28"/>`
    + `<rect width="${L}" height="${L}" fill="${color}" stroke="#000" stroke-opacity=".12"/>${extra}</g>`;
}

function svgFigura(d, conTexto = true) {
  const h = semilla(d.id), n = max(d), maq = esRob(d) ? '#d92f16' : '#1c1410';
  const col = { H: PELO[h % 3], S: PIEL[h % 4], E: PIEL[h % 4], C: ROPA[d.g] || '#2b59c3', P: '#33415c', Z: '#1c1410' };
  const celdas = [];
  PLANO.forEach((f, y) => [...f].forEach((c, x) => { if (c !== '.') celdas.push({ c, x, y }); }));
  // Se desarma desde arriba a la derecha, con algo de azar estable.
  celdas.forEach((b, i) => { b.o = b.x * 1.3 - b.y * .5 + ((h ^ (i * 2654435761)) >>> 0) % 1000 / 170 - (b.c === 'E' ? 6 : 0); });
  const salen = [...celdas].sort((a, b) => b.o - a.o).slice(0, n), fuera = new Set(salen);
  const pinta = [...celdas].sort((a, b) => b.y - a.y || a.x - b.x);
  const y0 = PISO - 16 * L;
  let s = pinta.filter(b => fuera.has(b)).map(b =>
    `<rect x="${b.x * L + 10}" y="${b.y * L + y0}" width="${L}" height="${L}" fill="#e9a915" fill-opacity=".45" stroke="#a86f00" stroke-dasharray="4 4"/>`).join('');
  s += pinta.filter(b => !fuera.has(b)).map(b => bloque(col[b.c], b.x * L + 10, b.y * L + y0,
    b.c === 'E' ? `<rect x="9" y="8" width="12" height="15" fill="#1c1410"/>` : '')).join('');
  // Los bloques perdidos se apilan a la derecha, 7 por piso.
  let pila = '';
  salen.forEach((b, i) => { pila += bloque(maq, 355 + (i % 7) * L, PISO - L * (1 + Math.floor(i / 7)), '',
    ` data-de="${b.x * L + 10},${b.y * L + y0},${col[b.c]}"`); });
  const alto = PISO - L * Math.ceil(n / 7) - 24;
  const que = esRob(d) ? 'robots' : 'IA';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="580" height="550" viewBox="0 0 580 550" role="img" aria-label="${esc(d.n)}: ${n} de 100 bloques pasaron a la pila de ${que}">
    <path d="M10 ${PISO}h300l40 20H50z" fill="#000" opacity=".16"/>${n ? `<path d="M355 ${PISO}h210l14 20H395z" fill="#000" opacity=".16"/>` : ''}
    ${s}${pila}${conTexto ? `<text x="355" y="${alto}" font-family="'Bricolage Grotesque',sans-serif" font-weight="800" font-size="34" fill="${maq}">${n ? `${n} de ${que}` : 'Intacto'}</text>` : ''}</svg>`;
}
const dibujar = d => { $('figura').innerHTML = svgFigura(d); };

// ---------- Animación: los bloques vuelan del cuerpo a la pila mientras sube el porcentaje ----------
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
let pase = 0;
function animar(d) {
  const mio = ++pase, n = max(d);
  $('resultado').removeAttribute('aria-busy');
  if (quieto.matches || !Element.prototype.animate) return;
  const espera = telefono.matches ? 750 : 300; // en el teléfono, primero baja la página
  const vuelo = 800, reparto = Math.min(900, n * 45), total = vuelo + reparto;
  $('figura').querySelectorAll('[data-de]').forEach((g, i) => {
    const [x, y, color] = g.dataset.de.split(',');
    const [, px, py] = g.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
    const delay = espera + reparto * i / n, fill = 'backwards';
    g.animate([
      { transform: `translate(${x}px,${y}px)`, easing: 'ease-out' },
      { transform: `translate(${(+x + +px) / 2}px,${Math.min(y, py) - 40}px)`, easing: 'ease-in' },
      { transform: `translate(${px}px,${py}px)` }], { duration: vuelo, delay, fill });
    // Sale con el color de la persona y llega con el de la máquina.
    const maq = g.querySelector('rect').getAttribute('fill');
    g.querySelectorAll(`[fill="${maq}"]`).forEach(c => c.animate([{ fill: color }, { fill: color, offset: .3 }, { fill: maq }], { duration: vuelo, delay, fill }));
  });
  $('resultado').querySelectorAll('.riel i').forEach(b => b.animate([{ width: 0 }, { width: b.style.width }],
    { duration: total, delay: espera, fill: 'backwards', easing: 'cubic-bezier(.3,0,.2,1)' }));
  if (!n) return;
  const num = $('resultado').querySelector('.num');
  const poner = v => { num.textContent = `${v}%`; };
  // El letrero de la pila aparece al final, cuando ya no lo cruzan bloques.
  $('figura').querySelector('text').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: espera + total - 200, fill: 'backwards' });
  $('resultado').setAttribute('aria-busy', 'true'); // el lector de pantalla espera la cifra final
  poner(0);
  const t0 = performance.now() + espera;
  const paso = t => {
    if (mio !== pase) return;
    const k = Math.min(1, Math.max(0, (t - t0) / total));
    poner(Math.round(n * k));
    if (k < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
  setTimeout(() => { if (mio === pase) { pase++; poner(n); $('resultado').removeAttribute('aria-busy'); } }, espera + total + 100);
}

// ---------- Resultado ----------
const barra = (txt, v, r) => `<div class="fila"><span>${txt}</span><span class="riel"><i class="${r ? 'r' : ''}" style="width:${v}%"></i></span><span>${v}%</span></div>`;
const barras = d => barra('IA<small>tareas de computador</small>', d.ia) + barra('Robots<small>tareas físicas</small>', d.rob, 1);
const lista = (t, a) => a && a.length ? `<section><h3>${t}</h3><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';

function sueldo(d) {
  if (!d.y && !d.o) return '<div class="sueldo"><h3>Sueldo en Chile</h3><p>No encontramos una cifra oficial confiable para este trabajo.</p></div>';
  if (d.o) {
    const [a, m, b] = d.o.p.map(pesos);
    const txt = d.o.f === 'pjud'
      ? `Antes de descuentos, para un juez o jueza de capital de provincia. Va de ${a} en una comuna a ${b} en una ciudad con Corte de Apelaciones, sin contar antigüedad. Fuente: escala del Poder Judicial, junio de 2026.`
      : `Antes de descuentos. Es la mediana al quinto año de titularse en ${esc(d.o.n)}; la mitad central gana entre ${a} y ${b}. Solo cuenta a quienes ganan al menos el sueldo mínimo. Fuente: MiFuturo, Mineduc.`;
    return `<div class="sueldo"><h3>Sueldo bruto en Chile</h3><strong>${m}</strong><p>${txt} No se compara directo con los sueldos líquidos del resto.</p></div>`;
  }
  const [a, m, b] = d.y;
  const rel = m > NACIONAL ? 'más que' : m < NACIONAL ? 'menos que' : 'igual que';
  return `<div class="sueldo"><h3>Sueldo líquido en Chile</h3><strong>${pesos(m)}</strong>
    <p>Mediana mensual, ${rel} la mediana nacional (${pesos(NACIONAL)}). ${a === b ? '' : `La mitad central gana entre ${pesos(a)} y ${pesos(b)}.`}${d.yg ? ` Corresponde a un grupo más amplio: ${esc(d.yg)}.` : ''}</p></div>`;
}

function veredicto(d) {
  const n = max(d);
  const quien = esRob(d) ? 'algún robot' : 'la IA';
  if (n >= 60) return `La mayor parte de este trabajo ya está al alcance de ${quien}.`;
  if (n >= 30) return `Una parte importante ya está al alcance de ${quien}, pero no la mayoría.`;
  if (n >= 10) return `${esRob(d) ? 'Los robots tocan' : 'La IA toca'} algunas tareas; el centro del trabajo sigue siendo tuyo.`;
  return 'Hoy, casi nada de este trabajo lo hace una máquina.';
}

// ---------- Tarjeta ----------
// En claude.ai la descarga pasa por window.claude; en un dominio propio, por un enlace normal.
const enClaude = !!window.claude?.use;
const descargas = enClaude ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
let tarjeta, urlTarjeta, turno = 0;
async function abrirTarjeta(d) {
  const mio = ++turno;
  tarjeta = null;
  $('bajar').disabled = true;
  $('vista').hidden = true;
  $('aviso').textContent = 'Creando la imagen…';
  $('dialogo').showModal();
  try {
    const blob = await crearTarjeta(d, { svgFigura, max, esRob, pesos });
    if (mio !== turno) return;
    if (urlTarjeta) URL.revokeObjectURL(urlTarjeta);
    urlTarjeta = URL.createObjectURL(blob);
    tarjeta = { blob, nombre: `ia-y-mi-trabajo-${d.id}.png` };
    $('vista').src = urlTarjeta;
    $('vista').alt = `Tarjeta: ${d.n}, ${max(d)}% al alcance de ${esRob(d) ? 'los robots' : 'la IA'}`;
    $('vista').hidden = false;
    $('bajar').disabled = false;
    $('aviso').textContent = 'En el celular también puedes mantener presionada la imagen para guardarla.';
  } catch { if (mio === turno) $('aviso').textContent = 'No se pudo crear la imagen. Cierra e inténtalo otra vez.'; }
}
$('bajar').onclick = async () => {
  if (!tarjeta) return;
  const { blob, nombre } = tarjeta;
  if (!enClaude) {
    const a = document.createElement('a');
    a.href = urlTarjeta; a.download = nombre; a.click();
    $('aviso').textContent = 'Descarga iniciada.';
    return;
  }
  const manual = 'Guárdala con clic derecho, o manteniéndola presionada en el celular.';
  try {
    const api = await Promise.race([descargas, new Promise(r => setTimeout(r, 4000, null))]);
    if (!api) { $('aviso').textContent = `Aquí no se puede descargar directo. ${manual}`; return; }
    await api.save({ filename: nombre, data: blob });
    $('aviso').textContent = 'Imagen guardada.';
  } catch { $('aviso').textContent = `La descarga no se completó. ${manual}`; }
};
$('cerrar').onclick = () => $('dialogo').close();
$('dialogo').onclick = e => { if (e.target === $('dialogo')) $('dialogo').close(); };

let actual, otro;
function mostrar(d, deslizar) {
  actual = d;
  dibujar(d);
  const n = max(d);
  // Misma familia ocupacional y claramente menos expuesto.
  const cerca = D.filter(x => x.g === d.g && x !== d && max(x) <= n - 10).sort((a, b) => max(a) - max(b)).slice(0, 4);
  const msj = `${d.n}: ${n}% de este trabajo ya está al alcance de ${esRob(d) ? 'los robots' : 'la IA'}. ¿Y el tuyo?`;
  const enlace = enClaude ? '' : `${location.origin}${location.pathname}#${d.id}`;
  $('resultado').innerHTML = `<div class="cab"><div class="num ${esRob(d) ? 'rob' : ''}">${n}%</div><div><h2>${esc(d.n)}</h2><p>${veredicto(d)}</p></div></div>
    <div class="barras">${barras(d)}</div>
    ${sueldo(d)}
    <div class="tareas">${lista('Donde ya se usa IA', d.t.ia)}${lista('Lo que algún robot ya puede hacer', d.t.rob)}${lista('Donde casi no hay máquinas todavía', d.t.hum)}</div>
    ${cerca.length && !CAMINOS[d.id] ? `<div class="acc"><b>Trabajos del mismo rubro, menos expuestos:</b>${cerca.map(x => `<button class="claro" data-id="${x.id}">${esc(x.n)}, ${max(x)}%</button>`).join('')}</div>` : ''}
    <div class="acc"><button id="imagen">Crear imagen</button><button class="claro" id="copiar">Copiar mi resultado</button><a class="boton claro" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(msj)}${enlace && `&url=${encodeURIComponent(enlace)}`}">Publicar en X</a></div>`;
  $('imagen').onclick = () => abrirTarjeta(d);
  $('copiar').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(enlace ? `${msj} ${enlace}` : msj); b.textContent = 'Copiado'; }
    catch { b.textContent = 'No se pudo copiar'; }
    setTimeout(() => { b.textContent = 'Copiar mi resultado'; }, 1800);
  };
  planear();
  comparar();
  if (deslizar) animar(d);
  // En el teléfono el resultado queda bajo el buscador: se baja hasta él cuando el teclado ya se cerró.
  if (deslizar && telefono.matches) setTimeout(() => $('figura').scrollIntoView(), 300);
  else if (deslizar) $('portada').scrollIntoView();
}

// ---------- Plan de reconversión: trabajos cercanos y menos expuestos ----------
let meta = 'corto';
// Solo se restan sueldos líquidos de Casen; los brutos no son comparables.
const alza = (d, x) => d.y && x.y ? x.y[1] - d.y[1] : null;
const ORDEN = {
  corto: (d, c) => c.p,
  sueldo: (d, c) => alza(d, c.x) > 0 ? c.p + alza(d, c.x) / d.y[1] : null,
  seguro: (d, c) => c.p + (max(d) - max(c.x)) / 50,
};
function elegidos(d) {
  return (CAMINOS[d.id] || []).map(c => ({ ...c, x: porId(c.id) })).map(c => [ORDEN[meta](d, c), c])
    .filter(v => v[0] !== null).sort((a, b) => b[0] - a[0]).slice(0, 3).map(v => v[1]);
}
function textoSueldo(d, x) {
  if (x.o) return `${pesos(x.o.p[1])} bruto, no comparable con los líquidos`;
  if (!x.y) return 'Sin dato de sueldo confiable';
  const dif = alza(d, x), cifra = `${pesos(x.y[1])} líquido`;
  return dif === null ? cifra : Math.abs(dif) < 2e4 ? `${cifra}, similar al tuyo` : `${cifra}, ${pesos(Math.abs(dif))} ${dif > 0 ? 'más' : 'menos'}`;
}
const estudios = c => c.r || (c.z > 0 ? 'Suele pedir más estudios que tu trabajo actual' : 'Suele pedir un nivel de estudios similar o menor');
function fuente(c) {
  if (!c.r) return '';
  const n = NORMAS[c.id];
  return n ? `<dd class="fuente">Fuente: <a target="_blank" rel="noopener" href="${esc(n[1])}">${esc(n[0])}</a></dd>`
    : '<dd class="fuente">Referencia nuestra, sin fuente oficial</dd>';
}
function planear() {
  const d = actual, hay = !!CAMINOS[d.id], tres = elegidos(d);
  $('metas').hidden = !hay;
  $('copiarplan').hidden = !tres.length;
  $('interes').hidden = !MIDE || !hay;
  $('planintro').textContent = hay ? `Trabajos parecidos al de ${d.n} y al menos 10 puntos menos expuestos.`
    : max(d) < 20 ? `${d.n} ya está entre los trabajos poco expuestos, así que no te sugerimos un cambio.`
    : `No encontramos un trabajo lo bastante parecido a ${d.n} y menos expuesto entre los ${D.length} del sitio. Preferimos decirlo antes que sugerir uno forzado.`;
  document.querySelectorAll('[data-meta]').forEach(b => b.setAttribute('aria-pressed', b.dataset.meta === meta));
  $('caminos').innerHTML = tres.map(c => `<li><h3>${esc(c.x.n)}</h3>
    <p class="baja"><b>${max(d)}%</b> <span aria-hidden="true">→</span><span class="oculto"> baja a </span> <b>${max(c.x)}%</b> <small>expuesto</small></p>
    <dl><dt>Sueldo</dt><dd>${textoSueldo(d, c.x)}</dd>
    ${c.si.length ? `<dt>Lo que ya trae tu trabajo</dt><dd>${esc(c.si.join(', '))}</dd>` : ''}
    <dt>Lo que tendrías que reforzar</dt><dd>${c.no.length ? esc(c.no.join(', ')) : 'Nada muy por encima de lo que ya haces'}</dd>
    <dt>Requisitos</dt><dd>${esc(estudios(c))}</dd>${fuente(c)}</dl>
    <button class="claro" data-id="${c.id}" aria-label="Ver ficha de ${esc(c.x.n)}">Ver ficha</button></li>`).join('')
    || (hay ? '<li>Ninguno de los trabajos cercanos tiene un sueldo mayor que podamos comparar con el tuyo. Prueba con otra prioridad.</li>' : '');
}
document.querySelectorAll('[data-meta]').forEach(b => { b.onclick = () => { meta = b.dataset.meta; planear(); contar(`prioridad-${meta}`); }; });
$('caminos').addEventListener('click', e => { if (e.target.closest('.fuente a')) contar('plan-fuente'); else if (e.target.closest('[data-id]')) contar('plan-ficha'); });
if (MIDE) {
  $('avisomedir').hidden = false;
  // Se cuenta cuando las tarjetas llegan al tercio central de la pantalla.
  const mira = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting) && $('caminos').querySelector('h3')) { contar('plan-visto'); mira.disconnect(); } }, { rootMargin: '-33% 0px' });
  mira.observe($('caminos'));
}
document.querySelectorAll('[data-interes]').forEach(b => { b.onclick = () => {
  contar(`plan-90-${b.dataset.interes}`);
  document.querySelectorAll('[data-interes]').forEach(x => { x.disabled = true; });
  $('gracias').textContent = 'Gracias, nos ayuda a decidir.';
}; });
$('vermetodo').onclick = () => { $('metodo-plan').open = true; };
$('copiarplan').onclick = async e => {
  const b = e.currentTarget, d = actual;
  const txt = [`Mi plan de reconversión desde ${d.n} (${max(d)}% expuesto):`, ...elegidos(d).map((c, i) =>
    `\n${i + 1}. ${c.x.n} (${max(c.x)}% expuesto)\nSueldo: ${textoSueldo(d, c.x)}\nReforzar: ${c.no.join(', ') || 'nada muy distinto'}\nRequisitos: ${estudios(c)}`),
    ...(enClaude ? [] : [`\n${location.origin}${location.pathname}#${d.id}`])].join('\n');
  try { await navigator.clipboard.writeText(txt); b.textContent = 'Copiado'; contar('plan-copiado'); }
  catch { b.textContent = 'No se pudo copiar'; }
  setTimeout(() => { b.textContent = 'Copiar mi plan'; }, 1800);
};

function comparar() {
  $('duo').innerHTML = [actual, otro].filter(Boolean).map(d => `<div><h3>${esc(d.n)}</h3><div class="barras" style="margin:0">${barras(d)}</div><p class="paga">${d.y ? `Sueldo líquido mediano: <b>${pesos(d.y[1])}</b>` : d.o ? `Sueldo bruto: <b>${pesos(d.o.p[1])}</b> (antes de descuentos)` : 'Sin dato de sueldo confiable'}</p></div>`).join('');
}
const ir = d => { if (location.hash === '#' + d.id) mostrar(d, true); else location.hash = d.id; };
const desdeHash = () => {
  const d = porId(location.hash.slice(1));
  if (d) { $('q1').value = d.n; mostrar(d, true); }
  return d;
};

buscador($('f1'), $('q1'), $('l1'), ir);
buscador($('f2'), $('q2'), $('l2'), d => { otro = d; comparar(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) { $('dmenos').close(); ir(porId(b.dataset.id)); } });
document.querySelectorAll('[data-menos]').forEach(b => { b.onclick = () => { $('dmenos').showModal(); $('dmenos').scrollTop = 0; }; });
$('cerrarmenos').onclick = () => $('dmenos').close();
$('dmenos').onclick = e => { if (e.target === $('dmenos')) $('dmenos').close(); };
addEventListener('hashchange', desdeHash);

$('chips').innerHTML = [['programador-a', 'Programadora'], ['profesor-a-de-basica', 'Profesora'], ['enfermero-a', 'Enfermero'], ['camionero-a', 'Camionera'], ['contador-a', 'Contador'], ['abogado-a', 'Abogada'], ['cajero-a', 'Cajera'], ['electricista', 'Electricista']]
  .filter(([id]) => porId(id)).map(([id, n]) => `<button data-id="${id}">${n}</button>`).join('');
const orden = [...D].sort((a, b) => max(b) - max(a));
const fila = d => `<li><button data-id="${d.id}"><b class="${esRob(d) ? 'rob' : ''}">${max(d)}%</b><span>${esc(d.n)}</span><small>${d.y ? pesos(d.y[1]) : d.o ? pesos(d.o.p[1]) + ' bruto' : 'sin dato'}</small></button></li>`;
$('mas').innerHTML = orden.slice(0, 12).map(fila).join('');
$('menos').innerHTML = orden.slice(-12).reverse().map(fila).join('');

$('ir').innerHTML = D.filter(d => d.y && max(d) < 15 && d.y[1] > NACIONAL).sort((a, b) => b.y[1] - a.y[1]).slice(0, 12).map(fila).join('');

otro = porId('electricista');
$('q2').value = otro ? otro.n : '';
if (!desdeHash()) mostrar(porId('programador-a'));
}
