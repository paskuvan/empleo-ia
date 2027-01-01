# ¿La IA me quitará el trabajo?

Escribe tu profesión y mira cuánto de tu trabajo ya está al alcance de la IA o de los robots, con sueldos de Chile.

**[Ver el sitio](https://empleo-ia-nine.vercel.app/)**

[![Una persona hecha de bloques, con 75 de sus 100 bloques en una pila negra de IA](compartir.png)](https://empleo-ia-nine.vercel.app/)

Cada persona está hecha de 100 bloques, uno por cada 1 % de su trabajo. Los que ya puede hacer una máquina se sueltan y forman una pila.

## Qué puedes hacer

- Buscar entre 123 profesiones, también por sinónimos.
- Ver qué tareas ya están al alcance de una máquina y cuáles siguen siendo humanas.
- Conocer el sueldo en Chile de 121 de ellas.
- Ver hasta tres trabajos parecidos y menos expuestos, según si buscas un cambio corto, ganar más o bajar tu exposición.
- Comparar dos trabajos.
- Ver los trabajos más expuestos, los menos expuestos y los poco expuestos mejor pagados.
- Descargar una imagen con tu resultado o compartir el enlace directo a una profesión, por ejemplo [`/#taxista`](https://empleo-ia-nine.vercel.app/#taxista).

## Qué significan los porcentajes

| Barra | Qué mide |
|---|---|
| **IA** (tareas de computador) | Qué parte de las tareas de la ocupación ya aparece en el uso real de Claude en el trabajo |
| **Robots** (tareas físicas) | Qué parte del tiempo se va en tareas físicas que algún robot ya hace fuera de una jaula industrial |

El número grande es el mayor de los dos; no se suman. En rojo pesan más los robots y en negro, la IA.

> [!IMPORTANT]
> No predice despidos. Un trabajo expuesto puede cambiar sin desaparecer, y que exista un robot no significa que se use en Chile.

## De dónde salen los datos

| Dato | Fuente |
|---|---|
| Exposición a la IA | [Estudio de impacto laboral de Anthropic](https://www.anthropic.com/research/labor-market-impacts) |
| Exposición a robots | [What work can robots do?](https://www.anthropic.com/research/what-work-can-robots-do), de Anthropic |
| Tareas de cada ocupación | O\*NET, Departamento de Trabajo de EE. UU., resumidas y traducidas al español |
| Trabajos para cambiarse | [O\*NET 30.3](https://www.onetcenter.org/database.html): habilidades, conocimientos, nivel de estudios y ocupaciones relacionadas |
| Requisitos en Chile | Ley de Tránsito, Ley General de Educación, Estatuto Docente, Código Sanitario, Ley 21.659, Ley 12.851, SEC, DGAC y BCN, revisados en enero de 2027; cada tarjeta enlaza la suya |
| Sueldo de 106 profesiones | [Encuesta Casen 2024](https://observatorio.ministeriodesarrollosocial.gob.cl/encuesta-casen-2024): mediana **líquida** mensual, con 30 horas o más por semana |
| Sueldo de 14 profesiones | [MiFuturo](https://www.mifuturo.cl/buscador-de-estadisticas-por-carrera/), Mineduc: mediana **bruta** al quinto año de titularse |
| Sueldo de juez/a | [Escala del Poder Judicial](https://www.pjud.cl/docs/download/78254), junio de 2026: monto **bruto** |

### Límites

- Las ocupaciones y sus tareas se describen según Estados Unidos. Solo los sueldos son chilenos.
- Los trabajos para cambiarse se eligen por parecido estadístico, no por cambios reales de personas. En 64 de las 123 profesiones no hay sugerencias, casi siempre porque ya están poco expuestas.
- Los requisitos son resúmenes y pueden cambiar. Los de `requisitos.txt` que no están en `requisitos_fuentes.txt` son una referencia propia, sin verificar en una fuente oficial.
- Los sueldos brutos y líquidos no se comparan directamente; el sitio marca los brutos.
- Con menos de 60 casos en Casen no se usa la cifra. Algunas profesiones muestran el sueldo de un grupo más amplio o de la carrera más parecida, y la ficha lo indica.
- Piloto de avión y tripulante de cabina no tienen un dato oficial confiable, así que aparecen sin sueldo.

## Usarlo en tu computador

Es HTML, CSS y JavaScript, sin dependencias ni compilación.

```bash
git clone https://github.com/paskuvan/empleo-ia.git
cd empleo-ia
python3 -m http.server 4173
```

Luego abre <http://localhost:4173>.

## Estructura

```text
index.html             Página y estilos
app.js                 Buscador, figura, fichas, comparador y listas
fondo.js               Fondo animado de la portada
medir.js               Conteo de usos del plan, sin cookies ni profesión
tarjeta.js             Imagen descargable
compartir.png          Vista previa para redes
datos/
  datos.js             Datos que usa el sitio (generado, no editar a mano)
  caminos.js           Trabajos parecidos y menos expuestos (generado)
  requisitos.txt       Títulos, licencias y experiencia que se piden en Chile
  requisitos_fuentes.txt  Norma o página oficial de cada requisito
  profesiones.txt      Nombres y sinónimos
  tareas.txt           Tareas de cada profesión
  ciuo.txt             Equivalencia con los códigos de ocupación de Casen
  sueldos.csv          Sueldos calculados con Casen (generado)
  sueldos_otros.csv    Sueldos de MiFuturo y del Poder Judicial
herramientas/
  sueldos.py           Calcula sueldos.csv
  generar.py           Genera datos.js
  caminos.py           Genera caminos.js; se ejecuta después de generar.py
```

## Actualizar los datos

Solo necesitas Python 3.

1. Descarga la base de Casen 2024 en formato RData y calcula los sueldos:

   ```bash
   python3 herramientas/sueldos.py ruta/casen_2024.RData
   ```

2. Descarga estos dos archivos de [Anthropic/EconomicIndex](https://huggingface.co/datasets/Anthropic/EconomicIndex) y guárdalos en una misma carpeta con el nombre indicado:

   | Archivo original | Guardar como |
   |---|---|
   | `labor_market_impacts/2026_12/job_exposure.csv` | `ai.csv` |
   | `robot_exposure/robot_exposure_tasks.csv` | `robot_tasks.csv` |

3. Genera los datos del sitio:

   ```bash
   python3 herramientas/generar.py ruta/carpeta
   ```

Cada cambio en la rama `main` se publica solo en Vercel.

## Créditos

Inspirado en [Will AI take my job?](https://willaitakemyjob.tech/), con diseño, textos y código propios.

Datos de Anthropic Economic Index (CC BY) y O\*NET (CC BY 4.0), traducidos y resumidos. O\*NET® es marca de USDOL/ETA, que no ha aprobado ni probado estas modificaciones. Proyecto independiente, sin relación con Anthropic.
