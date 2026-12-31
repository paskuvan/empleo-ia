"""Genera datos/datos.js.
Uso: python3 herramientas/generar.py CARPETA
CARPETA debe contener, del repositorio Anthropic/EconomicIndex en Hugging Face:
  ai.csv           labor_market_impacts/2026_12/job_exposure.csv
  robot_tasks.csv  robot_exposure/robot_exposure_tasks.csv
"""
import collections, csv, json, re, sys, unicodedata
from pathlib import Path

csv.field_size_limit(10**9)
fuente, raiz = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
abrir = lambda n: csv.DictReader(open(fuente / n, encoding='utf-8'))
ia = {r['occ_code']: float(r['observed_exposure']) for r in abrir('ai.csv')}
rob = collections.Counter()
for r in abrir('robot_tasks.csv'):
    # E2 y E3: el robot trabaja en espacios humanos, no en una celda industrial.
    if r['exposure_tier'] in ('E2', 'E3'):
        rob[r['onetsoc_code']] += float(r['time_share'] or 0)

lineas = lambda n: [l.split('|') for l in (raiz / 'datos' / n).read_text(encoding='utf-8').splitlines() if l]
lista = lambda s: [x for x in s.split(';') if x]
tareas = {c: dict(ia=lista(a), rob=lista(r), hum=lista(h)) for c, a, r, h in lineas('tareas.txt')}
def ident(s):
    s = unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
sueldo = {r['codigo']: [int(r[k]) for k in ('p25', 'mediana', 'p75')] for r in csv.DictReader(open(raiz / 'datos' / 'sueldos.csv'))}
otros = {r['codigo']: dict(f=r['fuente'], p=[int(r[k]) for k in ('p25', 'mediana', 'p75')], n=r['detalle'])
         for r in csv.DictReader(open(raiz / 'datos' / 'sueldos_otros.csv', encoding='utf-8'))}
assert not otros.keys() & sueldo.keys()
grupo = {l[0]: l[2] for l in lineas('ciuo.txt')}
sal = []
for c, n, s in lineas('profesiones.txt'):
    d = dict(id=ident(n), n=n, s=s.split(','), g=int(c[:2]), ia=round(ia[c] * 100), rob=round(rob[c + '.00'] * 100), t=tareas.pop(c), y=sueldo.get(c), yg=grupo.get(c, ''), o=otros.get(c))
    for k in ('ia', 'rob'):
        if d[k] == 0: d['t'][k] = []
    sal.append(d)
assert not tareas, f'Tareas sin profesión: {list(tareas)}'
assert len({d['id'] for d in sal}) == len(sal)
(raiz / 'datos' / 'datos.js').write_text('// Generado por herramientas/generar.py; no editar a mano.\nwindow.DATOS = [\n' + ',\n'.join(json.dumps(d, ensure_ascii=False) for d in sal) + '\n];\n', encoding='utf-8')
print(len(sal), 'profesiones')
for d in sorted(sal, key=lambda d: -max(d['ia'], d['rob']))[:12]: print(d['n'], d['ia'], d['rob'])
