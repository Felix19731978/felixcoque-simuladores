# 📘 Manual Técnico de Arquitectura, Mantenimiento y Despliegue

**Plataforma:** Sistema de Simulación Académica (`felixcoque-simuladores.vercel.app`) y Ecosistema de Proyectos (`felixcoque.dev`)  
**Autor:** Félix Coque  
**Stack Tecnológico:** React + Vite + Tailwind CSS + Node.js Serverless + Python + Streamlit + Vercel Blob + Upstash Redis + CounterAPI  
**Última actualización:** 4 de diciembre de 2026

---

## 🚀 Guía Rápida de Despliegue Continuo a Vercel (Comandos Esenciales)

Cada vez que realices cambios en el código (`src/App.jsx`, `api/daypo.js`, etc.) o regeneres los bancos de preguntas (`src/data/bancos.json`) a partir de los archivos PDF, ejecuta estos comandos en la terminal integrada de Visual Studio Code (`Ctrl + ñ`) dentro de `F:\SIMULADORES` para publicar automáticamente en **GitHub** y desplegar en **Vercel**:

```powershell
# 1. (Opcional) Si agregaste o actualizaste archivos PDF en pdfs/, regenera y audita los bancos:
python generar_bancos.py
python auditar.py

# 2. Verifica el estado de los archivos modificados y valida la compilación de producción:
git status
npm run build

# 3. Prepara todos los archivos modificados y nuevos para el envío:
git add .

# 4. Guarda el punto de control (commit) con un mensaje claro de la actualización:
git commit -m "Actualizar bancos de simuladores, Daypo COFE y manual tecnico"

# 5. Sube los cambios a GitHub (dispara el despliegue automático en Vercel en ~20 segundos):
git push origin main
```

> **Verificación en producción:** Una vez ejecutado `git push origin main`, ingresa a [vercel.com/felix19731978](https://vercel.com/felix19731978), espera a que el despliegue muestre el estado **Ready** (verde) y recarga tu sitio publicado ([felixcoque-simuladores.vercel.app](https://felixcoque-simuladores.vercel.app/)) con **`Ctrl + F5`**.

---

## 📖 Introducción, Objetivos, Conclusiones y Recomendaciones

### 1. Introducción
El **Sistema de Simulación Académica (`felixcoque.dev` / `felixcoque-simuladores.vercel.app`)** surge como una solución tecnológica integral orientada a fortalecer la preparación académica de estudiantes universitarios de la carrera de **Ingeniería en Tecnologías de la Información (UNEMI)** y de profesionales en formación dentro del ámbito institucional y militar (**COFE / Inspectoría / CAM**). 

Ante la necesidad de contar con una herramienta centralizada, rápida, accesible desde cualquier dispositivo y libre de duplicidades o dispersiones de material, se diseñó una plataforma web *Full-Stack* moderna que transforma cuestionarios estáticos (PDFs y bancos externos de Daypo) en simuladores interactivos con retroalimentación inmediata, control de tiempo, analítica global compartida en tiempo real y un directorio académico sincronizado 1 a 1 con los 72 bancos oficiales del repositorio.

### 2. Objetivos del Proyecto

#### Objetivo General
Desarrollar, desplegar y mantener una plataforma web interactiva y escalable de simulación académica y evaluación formativa (`felixcoque.dev`), soportada por un pipeline automatizado de extracción de datos y servicios en la nube, que permita a los estudiantes practicar, evaluar su rendimiento y consultar cuestionarios organizados por nivel académico y especialidad.

#### Objetivos Específicos
* **Automatizar la ingesta y normalización de contenidos:** Convertir de forma estructurada los bancos de preguntas desde archivos PDF (`pdfs/UNEMI` y `pdfs/MILITAR`) hacia esquemas JSON validados (`src/data/bancos.json`), preservando imágenes, relaciones y respuestas múltiples.
* **Garantizar la sincronización exacta 1 a 1 en Daypo COFE:** Vincular automáticamente el directorio externo (`api/daypo.js`) con los 72 simuladores locales para eliminar duplicidades, descartar enlaces institucionales externos y ordenar las asignaturas desde los semestres superiores hasta el primer semestre y propedéutico.
* **Proveer telemetría y valoración comunitaria en tiempo real:** Implementar contadores globales de visitas, métricas compartidas de rendimiento en el Dashboard y sistemas de calificación por estrellas sin duplicación de votos por navegador mediante Upstash Redis y CounterAPI.
* **Integrar un ecosistema modular de proyectos:** Consolidar en un mismo portal web tanto los simuladores académicos como aplicaciones de Inteligencia Artificial desplegadas en la nube (**ASISTENCIA-AI LSTM**).

### 3. Conclusiones
1. **Arquitectura desacoplada y de alta disponibilidad:** La separación entre la interfaz estática compilada con Vite/React, los datos estructurados en JSON y las funciones *Serverless* en Vercel permite atender a decenas de estudiantes concurrentes con tiempos de carga mínimos y sin costos de infraestructura fija.
2. **Confiabilidad mediante fuente única de verdad (1:1):** Al sustituir el *web scraping* externo directo sobre Daypo.com por una sincronización controlada contra los 72 bancos locales (`bancos.json`), se erradicaron definitivamente los errores de duplicación de tarjetas (130/84/73 tests) y la captura de enlaces ajenos al portafolio.
3. **Escalabilidad orgánica para futuros semestres:** El sistema quedó preparado para incorporar automáticamente nuevas materias de **Noveno y Décimo semestre** o ampliar preguntas en **Primer semestre** simplemente depositando los archivos PDF en sus carpetas correspondientes, regenerando `bancos.json` y ejecutando `git push`.

### 4. Recomendaciones
* **Mantener la convención de nomenclatura en mayúsculas sin tildes problemáticas:** Conservar el formato en mayúsculas utilizado en los nuevos archivos del Primer Semestre (ej. `ALGEBRA LINEAL COFE.pdf`), evitando caracteres especiales innecesarios en el nombre del archivo para asegurar que el slug generado (`id`) coincida exactamente con su URL en Daypo.com.
* **No renombrar los 66 archivos históricos:** Mantener intactos los nombres de los 66 bancos originales para preservar su historial acumulado de visitas globales (`/api/simulador-visitas`) y calificaciones comunitarias en Upstash Redis.
* **Ejecutar siempre la auditoría antes de publicar:** Verificar `reporte_auditoria.txt` tras correr `python generar_bancos.py` y `python auditar.py` para detectar de inmediato preguntas cortadas entre páginas en los PDFs fuente antes de subir cambios a producción.
* **Resguardar las credenciales únicamente en secretos de nube:** Nunca incluir tokens de Redis, CounterAPI, Vercel Blob o contraseñas SMTP dentro del código fuente ni en capturas de pantalla; gestionarlos exclusivamente desde *Environment Variables* en Vercel y *Secrets* en Streamlit Cloud.

---

## 🌐 Ecosistema de Plataformas y Tecnologías Utilizadas

El proyecto articula servicios especializados en la nube y herramientas de desarrollo modernas, donde cada plataforma cumple un rol específico dentro de la arquitectura:

| Plataforma / Herramienta | Categoría | ¿Para qué se usa en el proyecto y por qué se eligió? |
| :--- | :--- | :--- |
| **GitHub** (`github.com`) | Control de Versiones y Repositorio Remoto | Aloja el código fuente completo (`felixcoque-simuladores` y `asistencia-ai-unemi`), mantiene el historial de cambios (commits) y actúa como disparador (*webhook*) de despliegue continuo cada vez que se ejecuta `git push`. |
| **Vercel** (`vercel.com`) | Hosting Frontend + Serverless Backend + CI/CD | Compila y publica la aplicación React/Vite en una red CDN global ultrarrápida (`felixcoque-simuladores.vercel.app`), ejecuta las APIs *Serverless* de la carpeta `api/` (`daypo.js`, `progreso.js`, `visitas.js`, `simulador-visitas.js`, `daypo-calificaciones.js`, `profile-photo.js`) y gestiona tareas programadas (*Cron Jobs* en `vercel.json`). |
| **Upstash Redis** (`console.upstash.com`) | Base de Datos en Memoria (Serverless KV) | Almacena con latencia de milisegundos y operaciones atómicas las métricas globales del Dashboard, las calificaciones con estrellas de Daypo y simuladores, las visitas individuales por simulador y el catálogo sincronizado de `daypo:enlaces:v4`. |
| **CounterAPI v2** (`counterapi.dev`) | Servicio de Conteo Global | Registra y persiste el contador global de ingresos totales a la plataforma mostrado en la portada de **Inicio** y en la consola retro `cofe.exe` a través de `api/visitas.js`. |
| **Vercel Blob** (`@vercel/blob`) | Almacenamiento de Archivos en la Nube | Permite subir, actualizar y servir de forma persistente y segura la fotografía de perfil del autor en la sección **Sobre mí** sin necesidad de modificar el repositorio Git. |
| **Daypo.com** (`daypo.com`) | Plataforma Académica Externa | Aloja los cuestionarios interactivos externos del autor (`autores.php?t=373507`), los cuales se enlazan, clasifican por semestre y valoran comunitariamente dentro del módulo **Daypo COFE** en **Proyectos**. |
| **Streamlit Community Cloud** (`share.streamlit.io`) | Hosting de Ciencia de Datos e IA | Despliega en la nube la aplicación **ASISTENCIA-AI** (`asistencia-ai-unemi.streamlit.app`), desarrollada en Python con redes neuronales LSTM para pronóstico de incidencias TI, integrada como proyecto independiente en el portafolio. |
| **React 19 + Vite + Tailwind CSS** | Stack Frontend (UI/UX) | **React** gestiona el motor de examen interactivo y los filtros dinámicos; **Vite** empaqueta el proyecto con recarga instantánea; **Tailwind CSS** aplica el sistema visual responsivo (cuadrículas de 4 columnas y paleta institucional UNEMI / SGA+). |
| **Python 3 (`pypdf` / `unittest`)** | Motor ETL y Auditoría de Datos | Automatiza la extracción de texto, opciones, respuestas e imágenes desde los 72 documentos PDF (`convertidor.py` y `generar_bancos.py`) y valida la integridad estructural mediante `auditar.py`. |
| **Visual Studio Code + Git** | Entorno de Desarrollo Local | Entorno principal donde se editan los componentes, se ejecutan los scripts de Python, se previsualiza localmente con `npm run dev` y se sincroniza con GitHub. |

---

## 📋 Ficha Técnica y Ejecutiva del Proyecto

### 1. Descripción General
**Sistema de Simulación Académica (`felixcoque.dev` / `felixcoque-simuladores.vercel.app`)** es una plataforma web interactiva *Full-Stack* de arquitectura *Single-Page Application* (SPA) diseñada para la evaluación formativa, entrenamiento intensivo y gestión del rendimiento académico en áreas universitarias (**UNEMI** — 72 bancos activos) y de formación institucional especializada (**COFE / ámbito militar**).

### 2. Funcionalidades Principales
* **Motor de Simulación y Evaluación:** Ejecución de cuestionarios cronometrados o de estudio libre, selección aleatoria de reactivos, mezcla dinámica de opciones, navegación por pregunta, modo de lectura con justificantes, exportación/impresión de resultados y enlaces directos compartibles por asignatura.
* **Pipeline ETL Automatizado de Contenidos:** Conversión masiva y estructurada de documentos PDF hacia bases de datos JSON normalizadas (`bancos.json`), con extracción inteligente de imágenes, limpieza de encabezados, clasificación automática por niveles académicos y validación estructural automatizada.
* **Directorio Sincronizado Daypo COFE (1:1 con 72 tests):** Cuadrícula compacta de **4 tarjetas por fila**, filtrado por grupo académico ordenado cronológicamente (de Octavo a Primer semestre, Examen de módulos, Propedéutico y áreas militares), búsqueda instantánea y valoración comunitaria por estrellas.
* **Analítica y Telemetría en Tiempo Real:** Panel de control (*Dashboard*) con métricas globales compartidas (simulacros completados, preguntas respondidas, tasa de acierto y visitas por materia), ordenable por semestre, popularidad, valoración o cantidad de reactivos.
* **Consola Interactiva `cofe.exe`:** Terminal retro integrada en la barra lateral que muestra el estado del sistema, las visitas globales y comandos rápidos (`status`, `sync`, `help`, `clear` y modo administrativo protegido).

---

## 🔗 Enlaces Principales del Ecosistema

| Recurso | Enlace |
| ----- | ----- |
| **Sitio publicado para compartir con los estudiantes** | [**felixcoque-simuladores.vercel.app**](https://felixcoque-simuladores.vercel.app/) |
| Repositorio del portafolio en GitHub | [github.com/Felix19731978/felixcoque-simuladores](https://github.com/Felix19731978/felixcoque-simuladores) |
| Panel de administración en Vercel | [vercel.com/felix19731978](https://vercel.com/felix19731978) |
| Panel de Upstash Redis (Estadísticas, Daypo y calificaciones) | [console.upstash.com](https://console.upstash.com/) |
| Panel de CounterAPI (Contador global de visitas) | [counterapi.dev](https://counterapi.dev/) |
| Aplicación en vivo Asistencia AI (LSTM) | [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/) |
| Repositorio privado de Asistencia AI (GitHub) | [github.com/Felix19731978/asistencia-ai-unemi](https://github.com/Felix19731978/asistencia-ai-unemi) |
| Panel de Streamlit Community Cloud | [share.streamlit.io](https://share.streamlit.io/) |

> **Comparte con tus compañeros únicamente los enlaces de los sitios publicados.** Los repositorios son para el código y los paneles de Vercel, CounterAPI, Upstash Redis y Streamlit Cloud son para administrar los despliegues, bases de datos y variables secretas.

---

## 1. Arquitectura del Proyecto y Estructura de Archivos Actualizada

El proyecto sigue una arquitectura *Single-Page Application* (SPA) modular y desacoplada, donde la interfaz reside en React, los bancos académicos se alimentan desde `bancos.json` y la persistencia compartida se gestiona mediante funciones *Serverless* en `api/`.

```text
F:\SIMULADORES\
├── public/                                # Recursos estáticos servidos desde la raíz (/)
│   ├── images/                            # Imágenes extraídas por asignatura (ej. tecnologia-para-la-web-cofe)
│   ├── imagenes_preguntas/                # Ilustraciones y diagramas vinculados a reactivos
│   ├── certificados/                      # Certificados profesionales en PDF del perfil Sobre mí
│   ├── Imagen_inicio.jpeg                 # Imagen original de portada
│   ├── Imagen_inicio_transparente.png     # Imagen integrada en el Hero de Inicio
│   └── computadora.jpeg                   # Imagen panorámica del Hero Banner de Simuladores
├── pdfs/                                  # Fuente documental maestra organizada por categoría y carpeta
│   ├── UNEMI/                             # Bancos universitarios por semestre
│   │   ├── 1_Primer_Semestre/             # 6 asignaturas de 1.º Semestre (ALGEBRA LINEAL COFE.pdf, etc.)
│   │   ├── 2_Segundo_Semestre/            # Asignaturas de 2.º Semestre
│   │   ├── 3_Tercer_Semestre/             # Asignaturas de 3.º Semestre
│   │   ├── 4_Cuarto_Semestre/             # Asignaturas de 4.º Semestre
│   │   ├── 5_Quinto_Semestre/             # Asignaturas de 5.º Semestre
│   │   ├── 6_Sexto_Semestre/              # Asignaturas de 6.º Semestre
│   │   ├── 7_Septimo_Semestre/            # Asignaturas de 7.º Semestre
│   │   ├── 8_Octavo_Semestre/             # Asignaturas de 8.º Semestre
│   │   ├── 9_Noveno_Semestre/             # Preparada para futuros bancos de 9.º Semestre
│   │   ├── 10_Decimo_Semestre/            # Preparada para futuros bancos de 10.º Semestre
│   │   └── Propedeutico/                  # Bancos de nivelación / Propedéutico
│   └── MILITAR/                           # Bancos institucionales (Inspectoría, Leyes, Compras, CAM XXI-XXIII)
├── api/                                   # Funciones Serverless ejecutadas en Vercel (Node.js)
│   ├── daypo.js                           # Sincronización exacta 1:1 de los 72 bancos y ordenamiento de grupos
│   ├── daypo-calificaciones.js            # Valoraciones comunitarias con estrellas para Daypo y simuladores
│   ├── progreso.js                        # Estadísticas globales del Dashboard (Upstash Redis)
│   ├── simulador-visitas.js               # Contador global de vistas por cada simulador individual
│   ├── visitas.js                         # Contador global de ingresos a la web (CounterAPI v2)
│   └── profile-photo.js                   # Consulta y actualización protegida de foto de perfil (Vercel Blob)
├── server/
│   └── upstash.js                         # Cliente y operaciones atómicas de Upstash Redis
├── src/
│   ├── data/
│   │   ├── bancos.json                    # Base de datos maestra con los 72 simuladores y sus reactivos
│   │   └── daypo.json                     # Metadatos base (fechas, URLs y preguntas) de Daypo COFE
│   ├── App.jsx                            # Aplicación principal: Vistas, motor de examen y tarjetas de 4 columnas
│   ├── index.css                          # Configuración de Tailwind CSS y estilos globales
│   └── main.jsx                           # Punto de entrada de React
├── tests/                                 # Pruebas unitarias automatizadas del conversor y endpoints API
├── convertidor.py                         # Script ETL en Python para extracción de texto e imágenes de PDFs
├── generar_bancos.py                      # Script generador maestro del catálogo src/data/bancos.json
├── auditar.py                             # Script de auditoría estructural y generación de reporte
├── reporte_auditoria.txt                  # Resultado de la última auditoría de calidad de bancos
├── vercel.json                            # Configuración de rutas Serverless y Cron Job diario de Daypo
├── package.json                           # Dependencias del proyecto (React, Vite, Tailwind, Lucide, Vercel Blob)
├── vite.config.js                         # Configuración del empaquetador Vite
├── Iniciar Simuladores.bat                # Ejecutable rápido para levantar el servidor local en Windows
└── manual_t_cnico_de_arquitectura_mantenimiento_y_despliegue.md # Este manual técnico
```

---

## 2. Gestión de Datos, Sincronización 1:1 (`api/daypo.js`) y `bancos.json`

### Esquema Oficial de un Simulador en `src/data/bancos.json`

Todo el contenido académico y militar se alimenta de `src/data/bancos.json`. Cada objeto dentro del arreglo principal respeta el siguiente esquema:

```json
{
  "id": "algebra-lineal-cofe",
  "titulo": "ALGEBRA LINEAL COFE",
  "categoria": "UNEMI",
  "semestre": "1.º Semestre",
  "subcategoria": "1_Primer_Semestre",
  "orden": 1,
  "preguntas": [
    {
      "tipo": "unica",
      "pregunta": "¿Cuál es el determinante de una matriz identidad de orden 3?",
      "imagen": null,
      "opciones": [
        "1",
        "0",
        "3",
        "-1"
      ],
      "correctas": [0]
    }
  ]
}
```

### Arquitectura de Sincronización 1:1 en Daypo COFE (`api/daypo.js` y `vercel.json`)
Para garantizar que el módulo **Daypo COFE** muestre siempre la cantidad exacta de bancos disponibles en el repositorio (**72 tests**) sin duplicidades ni enlaces ajenos al menú de `daypo.com`:
1. **Fuente única de verdad:** `api/daypo.js` toma `src/data/bancos.json` como referencia principal y cruza cada uno de los 72 registros con los metadatos históricos de `src/data/daypo.json` (fechas de creación, descripciones y URLs verificadas).
2. **Clasificación automática desde carpetas (`mapearGrupoDesdeCarpeta`):** Asigna automáticamente la categoría (`UNEMI` o `MILITAR`) y el grupo exacto a partir de la ruta de subcarpetas (`1_Primer_Semestre` → `Primer semestre`, `8_Octavo_Semestre` → `Octavo semestre`, `Inspectoria` → `Inspectoría`, etc.).
3. **Secuencia académica ordenada (`ORDEN_GRUPOS`):** Ordena los grupos de forma descendente (`Décimo semestre`, `Noveno semestre`, `Octavo semestre`, `Séptimo semestre`, `Sexto semestre`, `Quinto semestre`, `Cuarto semestre`, `Tercer semestre`, `Segundo semestre`, `Primer semestre`, `Examen de módulos`, `Propedéutico` y áreas militares).
4. **Caché inteligente en Redis (`daypo:enlaces:v4`):** Cuando se agregan nuevos bancos (por ejemplo, de **9.º o 10.º semestre**) y cambia `bancosSimuladores.length`, el endpoint detecta la diferencia y reconstruye el catálogo automáticamente. También puede forzarse manualmente desde el botón **Sincronizar Daypo** en la interfaz o mediante el *Cron Job* diario configurado en `vercel.json`.
5. **Diseño compacto de 4 columnas (`src/App.jsx`):** Las tarjetas de Daypo COFE utilizan una rejilla responsiva (`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`) que muestra 4 cuestionarios por fila en pantallas de escritorio con su categoría, grupo, fecha, número de preguntas, valoración comunitaria y enlace directo.

### Reglas Estrictas de Categorización

| Categoría (`categoria`) | Valores Permitidos en `semestre` / `grupo` | Orden Académico |
| ----- | ----- | ----- |
| **`"UNEMI"`** | `"Décimo semestre"`, `"Noveno semestre"`, `"Octavo semestre"` ... `"Primer semestre"`, `"Examen de módulos"`, `"Propedéutico"` | Descendente (`10.º` → `1.º` → `Propedéutico`) |
| **`"MILITAR"`** | `"Inspectoría"`, `"Leyes y reglamentos"`, `"Compras públicas"`, `"CAM XXIII"`, `"CAM XXII"`, `"Cultura general militar"`, `"CAM XXI"` | Agrupados después de los semestres UNEMI |

---

## 3. Flujo de Trabajo ETL y Auditoría (`convertidor.py`, `generar_bancos.py`, `auditar.py`)

Para incorporar bancos académicos o completar asignaturas existentes (como las de **Primer Semestre** o los próximos semestres **9.º y 10.º**), el pipeline en Python procesa recursivamente los archivos PDF dentro de `pdfs/`:

```text
pdfs/
├── UNEMI/
│   ├── 1_Primer_Semestre/
│   │   ├── ALGEBRA LINEAL COFE.pdf
│   │   ├── CÁLCULO DIFERENCIAL COFE.pdf
│   │   ├── COMUNICACIÓN Y LENGUAJE COFE.pdf
│   │   ├── FUNDAMENTOS DE PROGRAMACIÓN.pdf
│   │   ├── FUNDAMENTOS DE TECNOLOGÍAS DE INFORMACIÓN COFE.pdf
│   │   └── FUNDAMENTOS MATEMÁTICOS COFE.pdf
│   ├── 9_Noveno_Semestre/
│   └── 10_Decimo_Semestre/
└── MILITAR/
    └── ...
```

### Pasos para Regenerar, Auditar y Publicar Nuevos Bancos

1. Coloca los archivos PDF nuevos o actualizados dentro de su carpeta correspondiente en `pdfs/UNEMI/` o `pdfs/MILITAR/`.
2. Abre una terminal en `F:\SIMULADORES` y ejecuta:
   ```powershell
   python generar_bancos.py
   python auditar.py
   ```
3. Revisa `reporte_auditoria.txt` para confirmar que no existan preguntas omitidas por cortes de página en el PDF original.
4. Ejecuta las pruebas unitarias del conversor:
   ```powershell
   python -m unittest discover -s tests -v
   ```
5. Verifica localmente con `npm run dev` que los nuevos simuladores aparezcan en **Simuladores** y luego publica en GitHub y Vercel:
   ```powershell
   git add .
   git commit -m "Agregar o actualizar bancos de simuladores"
   git push origin main
   ```
6. En la web publicada, entra a **Proyectos → Daypo COFE** y pulsa **Sincronizar Daypo** si actualizaste el conteo de preguntas de un test existente (si agregaste archivos nuevos, se sincroniza automáticamente).

---

## 4. Guía de Diseño e Identidad Visual (Paleta UNEMI / SGA+)

La interfaz mantiene una estética institucional limpia basada en los colores oficiales de **UNEMI / SGA+**:

* **Azul Marino / Petróleo Institucional (Primario):** `#002B49` (Hero Banners, botones activos, encabezados y tipografía principal).
* **Azul Petróleo Secundario (Superficies elevadas):** `#073759` (Degradados y tarjetas internas).
* **Naranja Institucional (Acento / Call-to-Action):** `#FF6B00` / Hover `#E55F00` (Botones de acción, etiquetas destacadas e indicadores activos).
* **Azul Acero / Celeste Institucional:** `#3B6988` y `#5293B8` (Bordes superiores de tarjetas y detalles secundarios).
* **Fondo General:** `#F4F7FA` en modo claro y `#18181B` (`zinc-900`) en modo oscuro, con tarjetas en `#FFFFFF` y borde `#D8E2EB`.

---

## 5. Bitácora de Progreso y Actualizaciones Recientes

### ✅ Hitos Completados (Hasta el 4 de diciembre de 2026)

* [x] **Sincronización Exacta 1:1 en Daypo COFE (`api/daypo.js` y `vercel.json`):** Implementada vinculación directa con los **72 bancos locales** de `src/data/bancos.json`, eliminando duplicaciones (130/84/73) y filtrando enlaces institucionales externos del menú de Daypo.
* [x] **Ordenamiento Académico de Primer Semestre:** Configurado `ORDEN_GRUPOS` para ubicar **Primer semestre** inmediatamente después de **Segundo semestre** y antes de **Examen de módulos / Propedéutico**.
* [x] **Rediseño Compacto de Tarjetas Daypo (4 columnas):** Reestructurada la cuadrícula en `src/App.jsx` (`xl:grid-cols-4`) para mostrar 4 tarjetas estilizadas por fila con menor altura vertical.
* [x] **Incorporación de Primer Semestre (72 bancos totales):** Agregadas las 6 asignaturas de Primer Semestre (`ALGEBRA LINEAL COFE`, `CÁLCULO DIFERENCIAL COFE`, `COMUNICACIÓN Y LENGUAJE COFE`, `FUNDAMENTOS DE PROGRAMACIÓN`, `FUNDAMENTOS DE TECNOLOGÍAS DE INFORMACIÓN COFE` y `FUNDAMENTOS MATEMÁTICOS COFE`).
* [x] **Telemetría Global en Tiempo Real:** Operativos los contadores globales en CounterAPI v2 (`api/visitas.js`), estadísticas compartidas del Dashboard (`api/progreso.js`), visitas por simulador (`api/simulador-visitas.js`) y valoraciones comunitarias con estrellas (`api/daypo-calificaciones.js`) en Upstash Redis.
* [x] **Despliegue de ASISTENCIA-AI LSTM:** Integrada como tarjeta independiente en **Proyectos** apuntando a [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/).
* [x] **Gestión de Fotografía de Perfil:** Almacenamiento seguro en Vercel Blob (`api/profile-photo.js`) protegido por `PROFILE_UPLOAD_PASSWORD`.

### 📋 Próximos Pasos (Hoja de Ruta)
* Completar los reactivos pendientes de las asignaturas de **Primer Semestre** y regenerar sus PDFs.
* Incorporar los bancos de **Noveno y Décimo Semestre** en sus respectivas carpetas de `pdfs/UNEMI/`.
* Configurar `vite-plugin-pwa` para instalación como aplicación móvil progresiva (PWA).