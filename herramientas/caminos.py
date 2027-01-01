"""Genera datos/caminos.js: trabajos cercanos y menos expuestos para cada profesión.
Uso: python3 herramientas/caminos.py CARPETA   (después de generar.py)
CARPETA debe contener, de O*NET 30.3 en formato de texto (onetcenter.org):
  related.txt    Related Occupations
  zones.txt      Job Zones
  skills.txt     Essential Skills
  knowledge.txt  Knowledge
"""
import collections, csv, json, statistics, sys
from pathlib import Path

fuente, raiz = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
MAX, BAJA = 10, 10  # candidatos por profesión y puntos de exposición que debe bajar
MINIMO = {True: .35, False: .5}  # puntaje mínimo si O*NET los considera cercanos, y si no
# O*NET no publica habilidades de estas ocupaciones: se usa la más parecida que sí las tiene.
SUSTITUTO = {'13-2051': '13-2052', '53-3054': '53-3053'}
NOMBRES = {
    '2.A.1.a': 'Comprensión de lectura', '2.A.1.b': 'Escucha activa', '2.A.1.c': 'Redacción', '2.A.1.d': 'Expresión oral',
    '2.A.1.e': 'Matemáticas', '2.A.1.f': 'Método científico', '2.A.2.a': 'Pensamiento crítico', '2.A.2.b': 'Aprendizaje continuo',
    '2.A.2.c': 'Técnicas para enseñar y aprender', '2.A.2.d': 'Seguimiento de resultados', '2.C.1.a': 'Gestión y administración',
    '2.C.1.b': 'Trabajo administrativo', '2.C.1.c': 'Economía y contabilidad', '2.C.1.d': 'Ventas y marketing',
    '2.C.1.e': 'Servicio al cliente', '2.C.1.f': 'Recursos humanos', '2.C.10': 'Transporte', '2.C.2.a': 'Procesos de producción',
    '2.C.2.b': 'Producción de alimentos', '2.C.3.a': 'Computación y electrónica', '2.C.3.b': 'Ingeniería y tecnología',
    '2.C.3.c': 'Diseño técnico', '2.C.3.d': 'Construcción', '2.C.3.e': 'Mecánica', '2.C.4.a': 'Matemáticas', '2.C.4.b': 'Física',
    '2.C.4.c': 'Química', '2.C.4.d': 'Biología', '2.C.4.e': 'Psicología', '2.C.4.f': 'Sociología y antropología',
    '2.C.4.g': 'Geografía', '2.C.5.a': 'Medicina y odontología', '2.C.5.b': 'Terapia y orientación', '2.C.6': 'Educación y capacitación',
    '2.C.7.a': 'Lenguaje y redacción', '2.C.7.b': 'Idiomas', '2.C.7.c': 'Bellas artes', '2.C.7.d': 'Historia',
    '2.C.7.e': 'Filosofía', '2.C.8.a': 'Seguridad', '2.C.8.b': 'Leyes y normas', '2.C.9.a': 'Telecomunicaciones',
    '2.C.9.b': 'Comunicación y medios'}

abrir = lambda n: csv.DictReader(open(fuente / n, encoding='utf-8'), delimiter='\t')
lineas = lambda n: [l.split('|') for l in (raiz / 'datos' / n).read_text(encoding='utf-8').splitlines() if l]
datos = json.loads((raiz / 'datos' / 'datos.js').read_text(encoding='utf-8').split('window.DATOS = ')[1].rstrip().rstrip(';'))
codigos = [l[0] for l in lineas('profesiones.txt')]
assert len(codigos) == len(datos), 'Ejecuta generar.py primero'
prof = dict(zip(codigos, datos))
pide = {c: (t, x) for c, t, x in lineas('requisitos.txt')}
assert not pide.keys() - prof.keys(), 'Requisitos sin profesión'
norma = {c: [n, u] for c, n, u in lineas('requisitos_fuentes.txt')}
assert not norma.keys() - pide.keys(), 'Fuentes sin requisito'
expo = lambda c: max(prof[c]['ia'], prof[c]['rob'])

# Nivel e importancia de cada habilidad. Si hay varias ocupaciones detalladas se prefiere la general (.00).
crudo = collections.defaultdict(list)
for n in ('skills.txt', 'knowledge.txt'):
    for r in abrir(n):
        o = r['O*NET-SOC Code']
        crudo[o[:7], r['Scale ID'], r['Element ID']].append((not o.endswith('.00'), float(r['Data Value'])))
def medida(c, escala):
    c, v = SUSTITUTO.get(c, c), {}
    for e in NOMBRES:
        x = sorted(crudo.get((c, escala, e), []))
        if x: v[e] = x[0][1] if not x[0][0] else statistics.mean(y for _, y in x)
    return v
nivel = {c: medida(c, 'LV') for c in codigos}
importa = {c: medida(c, 'IM') for c in codigos}
con = [c for c in codigos if len(nivel[c]) == len(NOMBRES)]
print('Sin habilidades en O*NET:', [prof[c]['n'] for c in codigos if c not in con])

zona = {}
for r in abrir('zones.txt'):
    if r['O*NET-SOC Code'].endswith('.00') or r['O*NET-SOC Code'][:7] not in zona: zona[r['O*NET-SOC Code'][:7]] = int(r['Job Zone'])
rel = {(r['O*NET-SOC Code'][:7], r['Related O*NET-SOC Code'][:7]) for r in abrir('related.txt')}
cercanas = lambda a, b: (a, b) in rel or (b, a) in rel

# Perfil: cada habilidad se compara con el resto de las profesiones y luego con el nivel general de la propia,
# para que dos trabajos no se parezcan solo por pedir poco (o mucho) de todo.
media = {e: statistics.mean(nivel[c][e] for c in con) for e in NOMBRES}
desvio = {e: statistics.pstdev(nivel[c][e] for c in con) for e in NOMBRES}
perfil = {c: [(nivel[c][e] - media[e]) / desvio[e] for e in NOMBRES] for c in con}
parecido = lambda a, b: statistics.correlation(perfil[a], perfil[b])

def puntaje(a, b):
    return parecido(a, b) + .4 * cercanas(a, b) + .1 * (a[:2] == b[:2]) - .1 * abs(zona[a] - zona[b])
def posible(a, b):
    tipo = pide.get(b, ('',))[0]
    if a == b or tipo == 'no' or expo(b) > expo(a) - BAJA or zona[b] > zona[a] + 1: return False
    # Un título nuevo es otra carrera: solo se sugiere desde un trabajo profesional que O*NET considera cercano.
    return tipo != 'titulo' or (zona[a] >= 4 and cercanas(a, b))
def unicos(es):
    return list(dict.fromkeys(NOMBRES[e] for e in es))[:3]

sal = {}
for a in con:
    op = sorted(((puntaje(a, b), b) for b in con if posible(a, b)), reverse=True)
    ficha = []
    # Primero los que O*NET relaciona; los demás solo completan hasta cinco.
    si = [x for x in op if cercanas(a, x[1]) and x[0] >= MINIMO[True]][:MAX]
    resto = [x for x in op if not cercanas(a, x[1]) and x[0] >= MINIMO[False]]
    for p, b in sorted(si + resto[:max(0, 5 - len(si))], reverse=True):
        pesan = [e for e in NOMBRES if importa[b][e] >= 3]
        brecha = {e: nivel[b][e] - nivel[a][e] for e in pesan}
        propio = dict(zip(NOMBRES, perfil[b]))  # lo que distingue a ese trabajo de los demás
        ficha.append(dict(id=prof[b]['id'], p=round(p, 2),
            si=unicos(sorted((e for e in pesan if brecha[e] <= .3), key=lambda e: -propio[e])),
            no=unicos(sorted((e for e in pesan if brecha[e] >= .7), key=lambda e: -brecha[e])),
            r=pide[b][1] if b in pide else '', z=zona[b] - zona[a]))
        if '-v' in sys.argv: print(f"{prof[a]['n']} {expo(a)} -> {prof[b]['n']} {expo(b)} {p:.2f}", ficha[-1]['si'], ficha[-1]['no'])
    if ficha: sal[prof[a]['id']] = ficha
usados = {x['id'] for f in sal.values() for x in f}
(raiz / 'datos' / 'caminos.js').write_text('// Generado por herramientas/caminos.py; no editar a mano.\nwindow.CAMINOS = {\n' + ',\n'.join(
    f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in sal.items()) + '\n};\n// Norma o página oficial de la que sale cada requisito.\nwindow.NORMAS = ' + json.dumps({i: norma[c] for c in norma if (i := prof[c]['id']) in usados}, ensure_ascii=False) + ';\n', encoding='utf-8')
print(len(sal), 'profesiones con caminos')
print('Muy expuestas con menos de 3:', [(d['n'], len(sal.get(d['id'], []))) for d in datos if max(d['ia'], d['rob']) >= 20 and len(sal.get(d['id'], [])) < 3])
