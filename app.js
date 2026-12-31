{
const D = window.DATOS;
const $ = id => document.getElementById(id);
const limpia = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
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

function bloque(color, x, y, extra = '') {
  return `<g class="b" style="transform:translate(${x}px,${y}px)"><path d="M0 0l${P} -${P}h${L}l-${P} ${P}z" fill="${color}"/><path d="M0 0l${P} -${P}h${L}l-${P} ${P}z" fill="#fff" opacity=".35"/>`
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
  const fuera = new Set([...celdas].sort((a, b) => b.o - a.o).slice(0, n));
  const pinta = [...celdas].sort((a, b) => b.y - a.y || a.x - b.x);
  const y0 = PISO - 16 * L;
  let s = pinta.filter(b => fuera.has(b)).map(b =>
    `<rect x="${b.x * L + 10}" y="${b.y * L + y0}" width="${L}" height="${L}" fill="#e9a915" fill-opacity=".45" stroke="#a86f00" stroke-dasharray="4 4"/>`).join('');
  s += pinta.filter(b => !fuera.has(b)).map(b => bloque(col[b.c], b.x * L + 10, b.y * L + y0,
    b.c === 'E' ? `<rect x="9" y="8" width="12" height="15" fill="#1c1410"/>` : '')).join('');
  // Los bloques perdidos se apilan a la derecha, 7 por piso.
  let pila = '';
  for (let i = 0; i < n; i++) pila += bloque(maq, 355 + (i % 7) * L, PISO - L * (1 + Math.floor(i / 7)));
  const alto = PISO - L * Math.ceil(n / 7) - 24;
  const que = esRob(d) ? 'robots' : 'IA';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="580" height="550" viewBox="0 0 580 550" role="img" aria-label="${esc(d.n)}: ${n} de 100 bloques pasaron a la pila de ${que}">
    <path d="M10 ${PISO}h300l40 20H50z" fill="#000" opacity=".16"/>${n ? `<path d="M355 ${PISO}h210l14 20H395z" fill="#000" opacity=".16"/>` : ''}
    ${s}${pila}${conTexto ? `<text x="355" y="${alto}" font-family="'Bricolage Grotesque',sans-serif" font-weight="800" font-size="34" fill="${maq}">${n ? `${n} de ${que}` : 'Intacto'}</text>` : ''}</svg>`;
}
const dibujar = d => { $('figura').innerHTML = svgFigura(d); };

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
    ${cerca.length ? `<div class="acc"><b>Trabajos del mismo rubro, menos expuestos:</b>${cerca.map(x => `<button class="claro" data-id="${x.id}">${esc(x.n)}, ${max(x)}%</button>`).join('')}</div>` : ''}
    <div class="acc"><button id="imagen">Crear imagen</button><button class="claro" id="copiar">Copiar mi resultado</button><a class="boton claro" target="_blank" rel="noopener" href="https://x.com/intent/post?text=${encodeURIComponent(msj)}${enlace && `&url=${encodeURIComponent(enlace)}`}">Publicar en X</a></div>`;
  $('imagen').onclick = () => abrirTarjeta(d);
  $('copiar').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(enlace ? `${msj} ${enlace}` : msj); b.textContent = 'Copiado'; }
    catch { b.textContent = 'No se pudo copiar'; }
    setTimeout(() => { b.textContent = 'Copiar mi resultado'; }, 1800);
  };
  comparar();
  // En el teléfono el resultado queda bajo el buscador: se baja hasta él cuando el teclado ya se cerró.
  if (deslizar && telefono.matches) setTimeout(() => $('figura').scrollIntoView(), 300);
  else if (deslizar) $('portada').scrollIntoView();
}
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
