"""Calcula datos/sueldos.csv desde Casen 2024 (Ministerio de Desarrollo Social y Familia).
Uso: python3 herramientas/sueldos.py casen_2024.RData
Ingreso líquido mensual de la ocupación principal (yoprcor) de quienes trabajan 30 horas o más
por semana (o10). Percentiles 25, 50 y 75 ponderados por factor de expansión (expr).
Solo usa la biblioteca estándar: incluye un lector mínimo del formato RData (XDR).
"""
import array, csv, gzip, struct, sys
from pathlib import Path

MINIMO = 60  # casos en la muestra; con menos no se publica
CAMPOS = ('oficio4_08', 'yoprcor', 'o10', 'expr')

class Lector:
    def __init__(s, ruta, guardar=()):
        s.f = gzip.open(ruta); s.refs = []; s.guardar = set(guardar); s.cols = {}; s.nombres = None
        assert s.f.read(7) == b'RDX3\nX\n'
        s.i(), s.i(), s.i(); s.f.read(s.i())
    def i(s): return struct.unpack('>i', s.f.read(4))[0]
    def saltar(s, n):
        while n: n -= len(s.f.read(min(n, 1 << 22)))
    def largo(s):
        n = s.i()
        return n if n >= 0 else (s.i() << 32) + s.i()
    def item(s, prof=0):
        fl = s.i(); t = fl & 255; atr = fl & 512; tag = fl & 1024
        if t in (254, 253, 251, 242, 241): return None
        if t == 255: return s.refs[(fl >> 8 or s.i()) - 1]
        if t == 1: v = s.item(); s.refs.append(v); return v
        if t == 238: s.item(); est = s.item(); s.item(); return est
        if t in (2, 6):
            d = {}
            while True:
                if atr: s.item()
                k = s.item() if tag else None
                d[k if isinstance(k, str) else len(d)] = s.item(prof)
                fl = s.i(); t = fl & 255; atr = fl & 512; tag = fl & 1024
                if t == 254: return d
                assert t in (2, 6), t
        if t == 9:
            n = s.i(); return None if n < 0 else s.f.read(n).decode('utf-8', 'replace')
        n = s.largo()
        if t in (10, 13): v = s.leer(n, 4, 'i')
        elif t == 14: v = s.leer(n, 8, 'd')
        elif t == 16: v = [s.item() for _ in range(n)] if n < 5000 else [s.item() for _ in range(n)] and None
        elif t == 19:
            v = None
            for k in range(n):
                s.actual = k; x = s.item(prof + 1)
                if k in s.guardar: s.cols[k] = x
        else: raise ValueError(f'tipo {t}')
        if atr:
            a = s.item()
            if t == 19 and 'names' in a: s.nombres = a['names']
        return v
    def leer(s, n, b, c):
        if n > 5000 and getattr(s, 'actual', None) not in s.guardar: s.saltar(n * b); return None
        a = array.array(c); a.frombytes(s.f.read(n * b)); a.byteswap(); return a

def cargar(ruta):
    l = Lector(ruta); l.item()
    ix = [l.nombres.index(c) for c in CAMPOS]
    l = Lector(ruta, ix); l.item()
    return zip(*(l.cols[k] for k in ix))

def percentil(pares, p):
    tot = sum(w for _, w in pares); ac = 0
    for y, w in pares:
        ac += w
        if ac >= tot * p: return y

if __name__ == '__main__':
    raiz = Path(__file__).resolve().parent.parent
    por = {}; n = 0; sinresp = 0
    for c, y, h, w in cargar(sys.argv[1]):
        n += y > 0; sinresp += c == -99
        if y > 0 and h >= 30 and h < 200: por.setdefault(int(c), []).append((y, w))
    todos = sorted(x for v in por.values() for x in v)
    print('Control: ingresos válidos', n, '| oficio sin respuesta', sinresp)
    print('Total', len(todos), [percentil(todos, p) for p in (.25, .5, .75)])
    with open(raiz / 'datos' / 'sueldos.csv', 'w', newline='') as f:
        o = csv.writer(f); o.writerow(['codigo', 'casos', 'p25', 'mediana', 'p75'])
        for l in (raiz / 'datos' / 'ciuo.txt').read_text(encoding='utf-8').splitlines():
            cod, ciuo, _ = l.split('|')
            pares = sorted(x for k in ciuo.split(',') for x in por.get(int(k), []))
            if len(pares) < MINIMO: print('Pocos casos:', cod, ciuo, len(pares)); continue
            o.writerow([cod, len(pares)] + [round(percentil(pares, p)) for p in (.25, .5, .75)])
