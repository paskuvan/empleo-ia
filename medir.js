// Cuenta usos del plan de reconversión en GoatCounter, sin cookies.
// Solo envía el nombre de la acción: nunca la profesión ni lo que se escribe en el buscador.
// Sin CODIGO no se envía nada, y la pregunta y el aviso quedan ocultos.
{
const CODIGO = 'paskuvan'; // la parte que va antes de .goatcounter.com
const SITIO = 'empleo-ia-nine.vercel.app';
const ACCIONES = ['plan-visto', 'prioridad-corto', 'prioridad-sueldo', 'prioridad-seguro', 'plan-ficha', 'plan-fuente', 'plan-copiado', 'plan-90-si', 'plan-90-no'];
const noQuiere = navigator.globalPrivacyControl || navigator.doNotTrack === '1';
const hechas = new Set();
window.MIDE = !!CODIGO && location.hostname === SITIO;
window.contar = accion => {
  if (!window.MIDE || noQuiere || !ACCIONES.includes(accion) || hechas.has(accion)) return;
  hechas.add(accion); // una vez por visita a la página
  const url = `https://${CODIGO}.goatcounter.com/count?p=${accion}&e=true&rnd=${Math.random().toString(36).slice(2, 7)}`;
  try { navigator.sendBeacon(url); } catch { /* medir nunca debe romper el sitio */ }
};
}
