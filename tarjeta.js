// Tarjeta PNG de 1080 × 1350 para compartir. Usa svgFigura, max, esRob y pesos de app.js.
window.crearTarjeta = async (d, { svgFigura, max, esRob, pesos }) => {
  const F = "'Bricolage Grotesque', sans-serif";
  await Promise.all([document.fonts.load(`800 80px ${F}`), document.fonts.load(`500 30px ${F}`)]).catch(() => {});
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1350;
  const x = c.getContext('2d');
  const caja = (color, ...r) => { x.fillStyle = color; x.fillRect(...r); };
  const texto = (t, px, y, tam, peso = 800, color = '#1c1410') => {
    x.font = `${peso} ${tam}px ${F}`; x.fillStyle = color; x.fillText(t, px, y);
    return x.measureText(t).width;
  };
  const partir = (t, ancho) => t.split(' ').reduce((l, p) => {
    const junto = l.length ? `${l.at(-1)} ${p}` : p;
    if (l.length && x.measureText(junto).width <= ancho) l[l.length - 1] = junto; else l.push(p);
    return l;
  }, []);

  caja('#ffc52b', 0, 0, 1080, 930);
  caja('#f0a913', 0, 840, 1080, 90);
  caja('#fff8e6', 0, 930, 1080, 420);
  texto('¿La IA me quitará el trabajo?', 70, 105, 42, 700);

  let tam = 92, lineas;
  do { tam -= 4; x.font = `800 ${tam}px ${F}`; lineas = partir(d.n, 940); }
  while (tam > 48 && (lineas.length > 2 || lineas.some(l => x.measureText(l).width > 940)));
  lineas.forEach((l, i) => texto(l, 70, 195 + i * tam * 1.02, tam));

  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgFigura(d, false));
  await img.decode();
  x.drawImage(img, 192, 290, 696, 660);

  const n = max(d), maq = esRob(d) ? '#d92f16' : '#1c1410';
  const px = 70 + texto(`${n}%`, 62, 1130, 210, 800, maq) + 30;
  texto('de este trabajo ya está', px, 1040, 40, 700);
  texto(`al alcance de ${esRob(d) ? 'los robots' : 'la IA'}`, px, 1092, 40, 700);
  const juez = d.o?.f === 'pjud';
  if (d.y || d.o) {
    const w = texto(pesos(d.y ? d.y[1] : d.o.p[1]), 70, 1235, 64);
    texto(d.y ? 'sueldo líquido mediano' : juez ? 'sueldo bruto al mes,' : 'sueldo bruto mediano al mes,', 70 + w + 26, 1205, 30, 500);
    texto(d.y ? 'al mes en Chile' : juez ? 'capital de provincia, Chile' : 'al 5.º año de titularse en Chile', 70 + w + 26, 1240, 30, 500);
  }
  texto(`Datos: Anthropic Economic Index${d.y ? ' y encuesta Casen 2024' : juez ? ' y Poder Judicial de Chile' : d.o ? ' y MiFuturo (Mineduc)' : ''}. No predice despidos.`, 70, 1305, 25, 500, '#5e4f40');
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error('sin imagen')), 'image/png'));
};
