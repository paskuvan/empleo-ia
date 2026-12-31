// Fondo de la portada: gente de bloques que camina; cada tanto alguien se desarma y se vuelve a armar.
(() => {
  const PLANOS = [['...HHHH...', '..HHHHHH..', '..HSSSSH..', '..SESSES..', '..SSSSSS..', '...SSSS...',
    '.CCCCCCCC.', 'CCCCCCCCCC', 'CCCCCCCCCC', 'SCCCCCCCCS', 'S.CCCCCC.S', '..PPPPPP..', '..PP..PP..', '..PP..PP..', '..PP..PP..', '..ZZ..ZZ..']];
  // Segundo paso de la caminata: piernas juntas.
  PLANOS.push([...PLANOS[0].slice(0, 12), '...PPPP...', '...PPPP...', '...PPPP...', '...ZZZZ...']);
  const ROPA = ['#2b59c3', '#6a3fb5', '#e2622a', '#17734a', '#d6457a', '#28a6a6', '#f7f4ee', '#3b4a63'];
  const PIEL = ['#e8b48a', '#b9764a', '#8a5433', '#f0c8a2'], PELO = ['#3a241a', '#1f1713', '#7a4320'];
  const LADO = 5, ANCHO = 10 * LADO, ALTO = 16 * LADO, FILA = 128, PASO = 134, CICLO = 6.5;
  const lienzo = document.getElementById('fondo'), portada = document.getElementById('portada'), boton = document.getElementById('pausa');
  const c = lienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const suave = x => (x = Math.min(1, Math.max(0, x)), x * x * (3 - 2 * x));
  let W = 0, H = 0, t = 3, antes = 0, visible = true, pausado = quieto.matches, pedido = 0;

  const colores = s => ({ H: PELO[Math.floor(azar(s) * 3)], S: PIEL[Math.floor(azar(s + 1) * 4)], E: '#1c1410',
    C: ROPA[Math.floor(azar(s + 2) * 8)], P: '#33415c', Z: '#1c1410' });
  // Detrás del texto y de la figura principal la gente se atenúa para no estorbar.
  let calma = [];
  const tenue = (x, y) => calma.reduce((m, [a, b, d, e]) => {
    const px = x + ANCHO / 2, py = y + ALTO / 2;
    const lejos = Math.hypot(Math.max(a - px, 0, px - d), Math.max(b - py, 0, py - e));
    return Math.min(m, .42 + .58 * suave(lejos / 90));
  }, 1);
  const guardados = new Map();
  function dibujo(s, paso) {
    const k = s * 2 + paso;
    if (!guardados.has(k)) {
      const o = document.createElement('canvas'), r = Math.min(devicePixelRatio || 1, 2), col = colores(s);
      o.width = ANCHO * r; o.height = ALTO * r;
      const x = o.getContext('2d'); x.scale(r, r);
      PLANOS[paso].forEach((f, j) => [...f].forEach((q, i) => {
        if (q === '.') return;
        x.fillStyle = col[q]; x.fillRect(i * LADO, j * LADO, LADO, LADO);
        x.fillStyle = '#0000001f'; x.fillRect((i + 1) * LADO - 1, j * LADO, 1, LADO); x.fillRect(i * LADO, (j + 1) * LADO - 1, LADO, 1);
      }));
      guardados.set(k, o);
    }
    return guardados.get(k);
  }

  function desarmar(s, x, y, f, dir) {
    // f va de 0 a 1: se suelta, flota convertido en máquina y vuelve.
    const col = colores(s), maq = azar(s + 5) < .3 ? '#d92f16' : '#1c1410';
    PLANOS[0].forEach((fila, j) => [...fila].forEach((q, i) => {
      if (q === '.') return;
      const a = azar(s * 7 + i * 16 + j), inicio = j / 16 * .16 + a * .1;
      const v = suave((f - inicio) / .3) * (1 - suave((f - .68 - a * .08) / .22));
      c.fillStyle = v > .25 ? maq : col[q];
      c.fillRect(x + i * LADO + v * ((a - .5) * 90 + dir * 26), y + j * LADO - v * (18 + azar(a * 99) * 62), LADO - v, LADO - v);
    }));
  }

  function pintar() {
    c.clearRect(0, 0, W, H);
    const filas = Math.ceil(H / FILA) + 1, n = Math.ceil(W / PASO) + 2, vuelta = n * PASO;
    for (let r = 0; r < filas; r++) {
      const dir = r % 2 ? -1 : 1, vel = 11 + azar(r + 40) * 9, y0 = H - ALTO - 10 - r * FILA;
      // En cada fila se desarma una persona por ciclo, con desfase entre filas.
      const reloj = t / CICLO + azar(r + 70), turno = Math.floor(reloj), elegido = Math.floor(azar(turno * 13 + r) * n);
      for (let i = 0; i < n; i++) {
        const s = r * 31 + i;
        const x = ((i * PASO + azar(s) * 40 + dir * vel * t) % vuelta + vuelta) % vuelta - PASO;
        if (x > W + 60) continue;
        const andar = t * 2.4 + azar(s + 9) * 2, paso = Math.floor(andar) % 2;
        if (i === elegido) { c.globalAlpha = .5 * tenue(x, y0); desarmar(s, x, y0, reloj - turno, dir); }
        else { c.globalAlpha = .32 * tenue(x, y0); c.drawImage(dibujo(s, paso), x, y0 - paso * 2, ANCHO, ALTO); }
      }
    }
    c.globalAlpha = 1;
  }

  function cuadro(ahora) {
    pedido = 0;
    if (pausado || !visible || document.hidden) return;
    const dt = ahora - antes;
    if (dt >= 30) { t += Math.min(dt, 100) / 1000; antes = ahora; pintar(); }
    pedido = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(cuadro); } };
  function medir() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth; H = portada.offsetTop + portada.offsetHeight - 74;
    lienzo.style.height = H + 'px';
    lienzo.width = W * r; lienzo.height = H * r; c.setTransform(r, 0, 0, r, 0, 0);
    calma = [...portada.querySelectorAll('h1, .texto > p, #figura svg')].map(e => {
      const q = e.getBoundingClientRect(); return [q.left + scrollX, q.top + scrollY, q.right + scrollX, q.bottom + scrollY];
    });
    pintar();
  }
  function rotular() { boton.textContent = pausado ? 'Mover fondo' : 'Pausar fondo'; }
  boton.onclick = () => { pausado = !pausado; rotular(); seguir(); };
  quieto.addEventListener('change', () => { pausado = quieto.matches; rotular(); seguir(); });
  document.addEventListener('visibilitychange', seguir);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; seguir(); }).observe(lienzo);
  new ResizeObserver(medir).observe(portada);
  rotular(); medir(); seguir();
})();
