# 📘 Manual Técnico de Arquitectura, Mantenimiento y Despliegue

**Plataforma:** Sistema de Simulación Académica (`felixcoque-simuladores.vercel.app`) y Ecosistema de Proyectos (`felixcoque.dev`)  
**Autor:** Félix Coque  
**Stack Tecnológico:** React + Vite + Tailwind CSS + Python + Streamlit + Vercel Blob + Upstash Redis  
**Última actualización:** 3 de diciembre de 2026

---

## 📋 Ficha Técnica y Ejecutiva del Proyecto

### 1. Descripción General
**Sistema de Simulación Académica (`felixcoque.dev` / `felixcoque-simuladores.vercel.app`)** es una plataforma web interactiva *Full-Stack* de arquitectura *Single-Page Application* (SPA) diseñada para la evaluación formativa, entrenamiento intensivo y gestión del rendimiento académico en áreas universitarias (UNEMI) y de formación institucional especializada (COFE / ámbito militar).

La plataforma integra un motor de evaluación configurable con soporte para miles de reactivos (opción múltiple, selección única, asociación de conceptos y análisis de diagramas), analítica comunitaria en tiempo real, un directorio curado de recursos externos y un portafolio de soluciones de Inteligencia Artificial.

### 2. Funcionalidades Principales
* **Motor de Simulación y Evaluación:** Ejecución de cuestionarios cronometrados o de estudio libre, selección aleatoria de reactivos, navegación por pregunta, modo de lectura con justificantes, exportación/impresión de resultados y enlaces directos compartibles por asignatura.
* **Pipeline ETL Automatizado de Contenidos:** Conversión masiva y estructurada de documentos PDF hacia bases de datos JSON normalizadas (`bancos.json`), con extracción inteligente de imágenes, limpieza de encabezados, clasificación automática por niveles académicos y validación estructural automatizada.
* **Analítica y Telemetría en Tiempo Real:** Panel de control (*Dashboard*) con métricas globales compartidas (simulacros completados, preguntas respondidas, tasa de acierto y visitas por materia), además de un sistema comunitario de valoración por estrellas con control anti-duplicados por navegador.
* **Ecosistema Modular de Proyectos:** Integración unificada con un directorio de 66 tests externos (Daypo COFE) y enlace directo a aplicaciones de Ciencia de Datos desplegadas en la nube, como **ASISTENCIA-AI** (modelo de pronóstico de incidencias basado en redes neuronales recurrentes LSTM).

### 3. Stack Tecnológico y Librerías Utilizadas

| Capa / Dominio | Tecnología / Librería | Función dentro de la Arquitectura |
| :--- | :--- | :--- |
| **Frontend & UI** | **React** (`react`, `react-dom`) | Construcción de la interfaz reactiva, gestión de estados del motor de examen y renderizado dinámico de vistas. |
| **Empaquetado & Build** | **Vite** (`vite`, `@vitejs/plugin-react`) | Entorno de desarrollo ultrarrápido y compilación optimizada de activos estáticos para producción. |
| **Estilos & Diseño** | **Tailwind CSS** (`tailwindcss`) | Sistema de diseño responsivo basado en utilidades con tokens de identidad visual institucional (paleta UNEMI / SGA+). |
| **Iconografía** | **Lucide React** (`lucide-react`) | Biblioteca de íconos vectoriales ligeros y consistentes para la navegación, tarjetas y controles de evaluación. |
| **Backend Serverless** | **Vercel Functions** (Node.js) | Endpoints RESTful sin servidor (`/api/progreso`, `/api/visitas`, `/api/daypo-calificaciones`, `/api/profile-photo`). |
| **Base de Datos en Memoria** | **Upstash Redis** (REST API) | Persistencia de alta velocidad y operaciones atómicas para métricas globales del Dashboard y calificaciones comunitarias. |
| **Almacenamiento Multimedia** | **Vercel Blob** (`@vercel/blob`) | Almacenamiento en la nube para gestión segura y persistente de la fotografía de perfil administrativa. |
| **Procesamiento ETL & QA** | **Python 3** (`convertidor.py`, `generar_bancos.py`, `auditar.py`, `unittest`) | Extracción de texto e imágenes desde archivos PDF, generación de esquemas JSON y auditoría automatizada de integridad. |
| **Calidad de Código** | **ESLint** (`eslint`) | Análisis estático de código JavaScript/JSX para garantizar buenas prácticas y prevenir errores en tiempo de compilación. |
| **CI/CD & Hosting** | **Git + GitHub + Vercel** | Control de versiones distribuido con despliegue continuo automático en cada actualización de la rama `main`. |

### 4. Aspectos Destacados de Ingeniería y Seguridad
* **Integridad de Datos:** Uso de transacciones atómicas en Redis para evitar condiciones de carrera en votaciones y contadores concurrentes.
* **Seguridad de Credenciales:** Aislamiento total de llaves API, tokens de base de datos y contraseñas administrativas mediante variables de entorno cifradas en el servidor (*Production Secrets*), sin exposición en el código cliente.
* **Escalabilidad de Contenidos:** Arquitectura desacoplada que permite incorporar nuevas asignaturas o semestres completos regenerando el catálogo JSON y ejecutando un flujo estándar de integración continua (`git push`).

---

## Enlaces principales

| Recurso | Enlace |
| ----- | ----- |
| Repositorio del portafolio en GitHub | [github.com/Felix19731978/felixcoque-simuladores](https://github.com/Felix19731978/felixcoque-simuladores) |
| Panel de Vercel | [vercel.com/felix19731978](https://vercel.com/felix19731978) |
| Sitio publicado para compartir con tus compañeros | [felixcoque-simuladores.vercel.app](https://felixcoque-simuladores.vercel.app/) |
| Panel de CounterAPI (Contador global de visitas) | [counterapi.dev](https://counterapi.dev/) |
| Panel de Upstash Redis (Estadísticas y calificaciones) | [console.upstash.com](https://console.upstash.com/) |
| Repositorio privado de Asistencia AI (GitHub) | [github.com/Felix19731978/asistencia-ai-unemi](https://github.com/Felix19731978/asistencia-ai-unemi) |
| Panel de Streamlit Community Cloud | [share.streamlit.io](https://share.streamlit.io/) |
| Aplicación en vivo Asistencia AI | [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/) |

**Comparte con tus compañeros únicamente los enlaces de los sitios publicados.** Los repositorios son para el código y los paneles de Vercel, CounterAPI, Upstash Redis y Streamlit Cloud son para administrar los despliegues, bases de datos y variables secretas.

### Últimas acciones — 2 y 3 de diciembre de 2026

* **Incorporación de nuevos simuladores (1.º Semestre) y Ficha Técnica:** Se regeneraron y auditaron los bancos incorporando las nuevas materias del primer semestre (incluyendo recursos gráficos como `tecnologia-para-la-web-cofe`), publicándose en producción mediante el commit `1a8a53f` junto con la Ficha Técnica y Ejecutiva en este manual.

* **Refinamiento visual del Dashboard (`src/App.jsx`):** Se mejoró el contraste tipográfico de los encabezados superiores de la vista **Dashboard**, resaltando el título **Rendimiento académico** en tamaño de alto impacto (`2.5rem–3.1rem`) con sombra de contraste y ajustando la etiqueta **DESEMPEÑO GLOBAL** en naranja institucional (`#FF6B00`), manteniendo el degradado azul UNEMI (`#002B49` a `#073759`) y la responsividad en escritorio y móvil.

* **Despliegue de ASISTENCIA-AI:** Se desplegó en la nube la aplicación **ASISTENCIA-AI** (*Pronóstico de incidencias con una red LSTM — Grupo 5*) en [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/) desde el repositorio privado `Felix19731978/asistencia-ai-unemi`.

* **Arquitectura híbrida SMTP (`smtp_config.py`):** Se refactorizó el manejo de credenciales para usar el Administrador de credenciales de Windows (`keyring`) en desarrollo local y `st.secrets` en Streamlit Community Cloud.

* **Secretos en producción:** Se configuraron `SMTP_USER` (`soportecnicogrupo5@gmail.com`) y `SMTP_PASSWORD` (contraseña de aplicación de 16 letras de Google) en Streamlit Cloud, dejando operativo el envío de PIN de recuperación de contraseña.

* **Integración en el portafolio:** Se integró **ASISTENCIA-AI LSTM** como tarjeta independiente dentro del catálogo **Proyectos** en `felixcoque.dev` (`src/App.jsx`), verificando su funcionamiento en producción.

### Acciones previas — 1 de diciembre de 2026

* Se corrigió la pregunta 11 de **Inteligencia Artificial COFE**, que en la web mostraba por error `26/11/26, 23:22 Crear Test` en lugar de su enunciado.

* La corrección y los bancos regenerados se publicaron en GitHub en el commit `e936666` (`Corregir extracción y publicar bancos actualizados`).

* Se comprobó el JavaScript servido por el sitio publicado: contiene la pregunta correcta sobre el modelo REAS y ya no contiene el texto erróneo.

* La versión base publicada incluía **66 bancos y 9.649 preguntas** (ampliada posteriormente con los nuevos bancos del 1.º semestre). Pasaron las **12 pruebas del conversor** y la compilación de producción.

* Se organizó el portafolio para mostrar **Daypo COFE** como un proyecto independiente con su propio directorio de 66 tests, buscador y filtros. Los proyectos futuros se agregan como tarjetas separadas en **Proyectos**.

* Se agregó un contador global de visitas visible en Inicio y en la barra lateral, atendido por la función de Vercel `api/visitas.js` y CounterAPI v2.

* El Dashboard registra en Upstash Redis las finalizaciones y resultados de todos los usuarios mediante `api/progreso.js`; las tres métricas son compartidas entre compañeros.

* El directorio Daypo muestra la ficha de sus 66 tests y permite calificar cada uno con estrellas; el promedio se comparte entre visitantes mediante Upstash Redis.

* Los simuladores internos muestran navegación por pregunta, tiempo, resultados, revisión de respuestas, impresión, repetición y valoración comunitaria. Facebook abre su herramienta para compartir; Instagram usa la hoja nativa del dispositivo o copia el enlace, ya que no permite publicar directamente desde cualquier web.

## 1. Arquitectura del Proyecto y Estructura de Archivos

El proyecto sigue una arquitectura *Single-Page Application* (SPA) ligera y desacoplada, donde la interfaz y la lógica residen en React y los bancos de preguntas se consumen desde archivos estáticos JSON.

```
proyecto-simuladores/
├── public/                        # Recursos estáticos servidos desde la raíz (/)
│   ├── images/                    # Imágenes extraídas por asignatura (ej. tecnologia-para-la-web-cofe)
│   ├── imagenes_preguntas/        # Ilustraciones y diagramas vinculados a reactivos
│   ├── certificados/              # Certificados profesionales en PDF
│   ├── Imagen_inicio.jpeg         # Imagen original actualizada para la portada de Inicio
│   ├── Imagen_inicio_transparente.png # Versión integrada en el Hero de Inicio
│   └── computadora.jpeg           # Imagen principal del Hero Banner
├── api/                           # Funciones Serverless ejecutadas en Vercel
│   ├── profile-photo.js           # Consulta y actualización protegida de la foto de perfil
│   ├── visitas.js                 # Contador global de visitas (CounterAPI v2)
│   ├── progreso.js                # Estadísticas globales del Dashboard (Upstash Redis)
│   └── daypo-calificaciones.js    # Valoraciones comunitarias con estrellas (Upstash Redis)
├── server/
│   └── upstash.js                 # Cliente y operaciones atómicas de Redis
├── src/
│   ├── data/
│   │   ├── bancos.json            # Base de datos maestra de simuladores y reactivos
│   │   └── daypo.json             # Directorio público de los 66 tests de Daypo COFE
│   ├── App.jsx                    # Componente monolítico: Estado, filtros, UI y motor de examen
│   ├── index.css                  # Importación de Tailwind CSS y estilos base
│   └── main.jsx                   # Punto de entrada de React
├── tests/                         # Pruebas automatizadas del conversor y endpoints API
├── convertidor.py                 # Script ETL en Python para convertir PDFs a JSON
├── generar_bancos.py              # Script generador maestro del catálogo bancos.json
├── auditar.py                     # Script de validación estructural y reporte de calidad
├── reporte_auditoria.txt          # Resultado detallado de la última auditoría automática
├── manual_t_cnico_de_arquitectura_mantenimiento_y_despliegue.md # Este documento técnico
├── package.json                   # Dependencias (lucide-react, tailwindcss, vite, @vercel/blob)
└── vite.config.js                 # Configuración del empaquetador Vite
```

## 2. Gestión de Datos y Estructura de `bancos.json`

Todo el contenido académico y militar se alimenta de `src/data/bancos.json`. Para evitar que los filtros se crucen ("contaminación cruzada" entre módulos universitarios y militares), cada objeto dentro del arreglo principal debe respetar estrictamente el siguiente esquema:

### Esquema Oficial de un Simulador

```json
{
  "id": "unemi-ti-s2-redes",
  "titulo": "Fundamentos de Redes y Telecomunicaciones",
  "categoria": "UNEMI",
  "semestre": "2.º Semestre",
  "orden": 2,
  "tiempoLimite": 60,
  "preguntas": [
    {
      "id": 1,
      "tipo": "unica",
      "pregunta": "¿Qué capa del modelo OSI se encarga del enrutamiento lógico?",
      "imagen": "/imagenes_preguntas/modelo_osi.png",
      "opciones": [
        "Capa de Enlace de Datos",
        "Capa de Red",
        "Capa de Transporte",
        "Capa de Sesión"
      ],
      "correctas": [1],
      "explicacion": "La Capa 3 (Red) utiliza direcciones IP y protocolos de enrutamiento para determinar la mejor ruta."
    }
  ]
}
```

### Reglas Estrictas de Categorización

| Categoría (`categoria`) | Valores Permitidos en `semestre` | Valor de `orden` recomendado |
| ----- | ----- | ----- |
| **`"UNEMI"`** | `"Propedéutico"`, `"1.º Semestre"`, `"2.º Semestre"`, etc. | `0` (Propedéutico), `1` (1.º), `2` (2.º)... |
| **`"MILITAR"`** | `"Inspectoria"`, `"CAM Cursos"`, `"Leyes Reglamentos"`, `"COFE"` | `100` en adelante |

> **⚠️ Nota crítica:** El filtro dinámico de semestres (`semestresDisponibles` en `App.jsx`) agrupa los valores de `semestre` filtrando primero por `categoria`. Si un módulo militar aparece al seleccionar `UNEMI`, significa que su campo `"categoria"` en `bancos.json` está mal etiquetado como `"UNEMI"`.

### Orden del catálogo y preguntas de Inicio

En **Simuladores**, los bancos UNEMI se muestran por nivel descendente: décimo, noveno, octavo y así hasta primero; **Propedéutico** queda al final de la secuencia académica. El rótulo **Examen Complexivo** se interpreta como décimo semestre. Los bancos militares se agrupan después de los universitarios. Solo aparecen tarjetas para bancos que ya existen: actualmente los niveles sin contenido todavía no muestran tarjetas vacías. Al agregar bancos de noveno o décimo con su rótulo correspondiente, aparecerán automáticamente antes de los de octavo.

La pregunta destacada de **Inicio** rota por una selección fija de reactivos breves y relevantes distribuidos por nivel académico. Cada reactivo conserva el texto, las opciones y la respuesta correcta de su banco original; al pulsarlo se abre esa pregunta en el simulador correspondiente.

## 3. Flujo de Trabajo ETL y Auditoría (`convertidor.py`, `generar_bancos.py`, `auditar.py`)

Para incorporar bancos académicos, el pipeline en Python procesa los archivos PDF que encuentra recursivamente dentro de `pdfs/`. Por ejemplo, los tests de UNEMI deben quedar organizados así:

```
pdfs/
└── UNEMI/
    ├── 1_Primer_Semestre/
    │   └── <test>.pdf
    ├── 2_Segundo_Semestre/
    │   └── <test>.pdf
    ├── 3_Tercer_Semestre/
    │   └── <test>.pdf
    └── 8_Octavo_Semestre/
        └── <test>.pdf
```

El conversor identifica el semestre a partir de la ruta: reconoce nombres que contengan `1_`, `PRIMER` o `1ER`; `2_`, `SEGUNDO` o `2DO`; `3_`, `TERCER` o `3ER`; y `8_`, `OCTAVO` o `8VO`. Si no reconoce el nombre, el banco se clasifica como `General UNEMI`. Utiliza nombres de archivo descriptivos y únicos, porque el identificador de cada banco se genera a partir del nombre del PDF.

### Regenerar, auditar y comprobar los bancos

1. Abre una terminal de VS Code en la raíz del proyecto (`F:\SIMULADORES`).

2. Ejecuta el proceso de generación y auditoría:

   ```powershell
   python generar_bancos.py
   python auditar.py
   ```
   *(Nota: Si utilizas la extracción directa desde cero, puedes ejecutar `python convertidor.py` seguido de `python generar_bancos.py` y `python auditar.py`).*

3. Revisa el resultado en la terminal y en `reporte_auditoria.txt`: cada PDF procesado debe informar su categoría, semestre y cantidad de preguntas. Los avisos `Pregunta omitida con 0/1 opciones` y `Pregunta de relación omitida sin pares` indican contenido que no se pudo representar con seguridad; revisa esos casos en el PDF original antes de considerar completo el banco.

4. Comprueba `src/data/bancos.json`: cada nuevo banco debe tener `categoria: "UNEMI"`, el semestre correcto y preguntas. Las respuestas se guardan en `correctas` como índices que empiezan en cero (`0` = primera opción, `1` = segunda).

5. Ejecuta las pruebas unitarias del conversor:

   ```powershell
   python -m unittest discover -s tests -v
   ```

6. Inicia la vista local con `npm run dev`, abre la dirección indicada por Vite y entra en **Simuladores**. Selecciona la categoría **UNEMI** y el semestre correspondiente. Si el servidor ya estaba abierto y no refleja el JSON nuevo, deténlo con `Ctrl + C` y vuelve a ejecutar `npm run dev`.

> **Importante:** Cada ejecución regenera todo `src/data/bancos.json` a partir de los PDF encontrados en `pdfs/`; no procesa únicamente los archivos nuevos. Escribe primero un archivo temporal y reemplaza el JSON solo al completar la conversión, para que Vite no lea un archivo incompleto y para conservar la versión anterior si falla la escritura. Si el JSON contiene bancos agregados manualmente que no están representados por esos PDF, guarda una copia antes de ejecutar el conversor.

### Revisión de preguntas cortadas entre páginas

El conversor descarta encabezados y pies de página de Daypo, conserva enunciados que continúan en la página siguiente y procesa relaciones distribuidas entre páginas cuando puede recuperar sus columnas y asociaciones. Si faltan opciones o las asociaciones no se pueden leer con certeza, omite ese reactivo y muestra un aviso en la terminal; no completa respuestas por suposición. Las relaciones omitidas deben contrastarse con el PDF fuente antes de publicarlas.

En la auditoría estructural base (66 PDF y 9.649 preguntas) se registraron cero preguntas de opción múltiple con menos de dos opciones, cero respuestas fuera del rango de opciones, cero relaciones incompletas en el JSON y cero encabezados o pies de página conservados como enunciados, quedando seis avisos de origen para contraste manual en sus PDFs:

* Cinco ejercicios de relación de **Gestión de Proyectos Informáticos** quedaron omitidos porque sus tablas se cortan entre páginas y no se pudieron reconstruir todas las asociaciones.

* Un ejercicio numérico de **Probabilidad y Estadística** quedó omitido porque solicita una respuesta escrita y no contiene opciones de selección.

Antes de publicar una regeneración, revisa todos los avisos en `reporte_auditoria.txt` y resuelve los casos desde el PDF original. Un reactivo omitido por falta de datos no se considera corregido aunque el resto del banco pase la validación estructural.

### Publicar los bancos en la web

La aplicación importa `src/data/bancos.json` al compilar. Por eso, agregar los PDF a la carpeta no actualiza por sí solo el sitio publicado: debes incluir en GitHub el JSON regenerado y los archivos fuente necesarios.

1. Revisa `git status` y prepara los PDF nuevos, `src/data/bancos.json`, `reporte_auditoria.txt` y las imágenes nuevas generadas en `public/images/` o `public/imagenes_preguntas/`.

2. Crea un commit y súbelo a la rama `main` siguiendo la Sección 5.

3. Espera a que Vercel termine el despliegue. Luego recarga el sitio con `Ctrl + Shift + R` (o `Ctrl + F5`).

Si un banco no aparece, confirma que el PDF esté dentro de `pdfs/`, que el nombre de la carpeta indique el semestre y que la terminal muestre preguntas extraídas para ese archivo.

## 4. Guía de Diseño e Identidad Visual (Paleta UNEMI / SGA+)

La interfaz mantiene una estética institucional limpia basada en los colores oficiales de **UNEMI / SGA+**:

### Tokens de Color (Tailwind CSS)

* **Azul Marino / Petróleo Institucional (Primario):** `#002B49`

  * *Uso:* Fondo de los Hero Banners (Inicio, Simuladores y Dashboard), botones activos de navegación, encabezados y tipografía principal en modo claro.

* **Azul Petróleo Secundario (Superficies elevadas):** `#073759`

  * *Uso:* Degradados de encabezados, tarjetas internas dentro del Hero Banner (`MÓDULOS ACTIVOS`) y estados *hover* en modo oscuro.

* **Naranja Institucional (Acento / Call-to-Action):** `#FF6B00` (Hover: `#E55F00`)

  * *Uso:* Botón principal (`SIMULACRO ALEATORIO`), etiquetas destacadas (`DESEMPEÑO GLOBAL`), indicadores activos e íconos principales.

* **Azul Acero / Celeste Institucional:** `#3B6988` y `#5293B8`

  * *Uso:* Bordes superiores de tarjetas de asignaturas y detalles secundarios.

* **Fondo General de Aplicación:** `#F4F7FA`

  * *Uso:* Lienzo base de la plataforma en modo claro (estilo portal SGA+).

* **Superficie de Tarjetas:** `#FFFFFF` con borde `#D8E2EB`.

### Aplicación de la paleta en “Sobre mí” y “Dashboard”

* **Sobre mí:** Encabezados azul petróleo (`#002B49`), superficies alternadas en azul muy claro (`#EAF2F8`) y fondo general `#F4F7FA`. El naranja (`#FF6B00`) se reserva para acentos, botones y estados *hover*. Las tarjetas de formación, áreas, herramientas, trayectoria y certificados tienen elevación y sombra suaves al pasar el cursor; en dispositivos táctiles se conserva el diseño sin depender del *hover*.

* **Dashboard:** Encabezado con degradado azul institucional (`from-[#002B49] via-[#033252] to-[#073759]`), etiqueta superior naranja (`#FF6B00`) y título principal en blanco con alto contraste tipográfico (`text-[2.5rem] sm:text-[3.1rem] font-black drop-shadow-[0_2px_10px_rgba(0,0,0,0.28)]`).

### Manejo de Imágenes Estáticas

* Cualquier archivo guardado en `public/` se sirve directamente en la raíz del dominio.

* **Incorrecto:** `src="public/computadora.jpeg"` (fallará en producción en Vercel).

* **Correcto:** `src="/computadora.jpeg"`.

* La fotografía editable del perfil se guarda en Vercel Blob; no se almacena en `localStorage` ni se incorpora a la imagen del proyecto.

## 5. Control de Versiones (Git) y Despliegue Continuo (Vercel)

El repositorio está conectado a GitHub y vinculado a Vercel mediante integración continua (**CI/CD**).

### ¿Qué es y cómo se llama esta acción de actualización?

En desarrollo web e ingeniería de software, el proceso de subir tus cambios locales hacia internet se llama **Despliegue Continuo (CI/CD)** o **Publicación a Producción (*Deploy*)** mediante control de versiones con **Git**.

Cuando modificas archivos en tu computadora (como `App.jsx` o `bancos.json`), ese cambio existe **solo en local**. Para que se refleje en el dominio público (`felixcoque.dev`), se ejecutan tres pasos:

1. **Preparación (`git add`):** Seleccionas los archivos modificados que deseas incluir en la actualización.

2. **Confirmación (`git commit`):** Guardas una "fotografía" o punto de control de esos cambios con un mensaje descriptivo.

3. **Publicación / Sincronización (`git push`):** Envías la actualización desde tu computadora hacia **GitHub**. Al recibirla, **Vercel** detecta el cambio automáticamente, ejecuta `npm run build` y actualiza tu sitio web público en menos de un minuto.

### ¿Cuándo debes ejecutar estos comandos?

Debes ejecutar este flujo **únicamente cuando quieras publicar cambios nuevos de código o datos en internet**.

* **✅ Sí debes hacerlo cuando:**
  * Reemplazas o editas `src/App.jsx` (cambios visuales, nuevos botones, textos o lógica).
  * Actualizas los bancos de preguntas (`src/data/bancos.json` o `src/data/daypo.json`).
  * Agregas nuevos certificados PDF en `public/certificados/` o imágenes en `public/`.
  * Modificas funciones del servidor en `api/` o actualizas este manual.

* **❌ No necesitas hacerlo cuando:**
  * Solo estás probando cambios en tu computadora con `npm run dev` (puedes guardar `App.jsx` varias veces mientras pruebas en local y hacer un único `git push` al final cuando todo esté listo).
  * Los usuarios interactúan con la web (votan estrellas, suman visitas o completan simuladores), ya que esos datos se guardan automáticamente en Upstash Redis y CounterAPI sin modificar archivos del repositorio.

### Vista previa local antes de publicar

Puedes iniciar la plataforma sin abrir VS Code haciendo doble clic en `Iniciar Simuladores.bat`, ubicado en la carpeta raíz del proyecto. El archivo inicia Vite y abre la dirección local en el navegador. Deja abierta la ventana de consola mientras uses la plataforma; para apagarla, presiona **`Ctrl + C`** en esa ventana.

Como alternativa, desde una terminal en la carpeta del proyecto (`F:\SIMULADORES`), ejecuta:

```powershell
npm run dev
```

Abre en el navegador la dirección que indique Vite, normalmente `http://localhost:5173/`. Para detener el servidor, vuelve a la terminal y presiona **`Ctrl + C`**. Esta vista previa es local; no publica los cambios.

Se requiere tener **Node.js/npm** instalado y las dependencias disponibles en `node_modules`. Si el archivo indica que faltan, abre una terminal en esta carpeta y ejecuta `npm install` una vez.

### Enlace para compartir con los estudiantes

> ## 🔗 ENLACE OFICIAL PARA INGRESAR A LOS SIMULADORES
>
> ### [**INGRESAR A FELIXCOQUE SIMULADORES**](https://felixcoque-simuladores.vercel.app/)
>
> **Comparte este enlace con tus compañeros.** Desde la página, deben entrar en **Simuladores**, elegir la categoría y el semestre, y seleccionar el test que desean realizar.

Una vez publicados los cambios y completado el despliegue de Vercel, el enlace estará actualizado. La dirección local `http://localhost:5173/` solo funciona en tu computadora y no se debe compartir.

La vista previa al compartir muestra el título **SISTEMA DE SIMULACIÓN ACADÉMICA**. Las aplicaciones de mensajería pueden guardar en caché una vista previa anterior; después del despliegue, comparte el enlace en un mensaje nuevo para comprobar el título actualizado.

Para compartir un test específico, abre **Simuladores**, pulsa el menú de tres puntos de la tarjeta y selecciona **Copiar enlace**. Envía ese enlace; al abrirlo, el compañero irá directamente al cuestionario de ese simulador. Asegúrate de publicar primero el banco para que el enlace esté disponible en la web.

### Panel de administración de Vercel

[**Abrir el panel de Vercel**](https://vercel.com/felix19731978) para revisar el proyecto, los despliegues y la configuración de almacenamiento. El sitio publicado para los visitantes sigue siendo [felixcoque-simuladores.vercel.app](https://felixcoque-simuladores.vercel.app/).

### Cambios del perfil profesional

La página **Sobre mí** se implementa en `src/App.jsx`. El perfil presenta el nombre en un marco con interacción al pasar el cursor; el lema **“Solo venciéndote, vencerás”**; las especialidades **Perito informático** y **Ciberseguridad**; y las herramientas Python, Django, PostgreSQL, SQL, JavaScript, HTML/CSS, Git/GitHub, Linux, n8n, Google Analytics y Visual Studio Code (VS Code).

La sección profesional incluye los 33 años en las FF. AA., los cursos militares, el curso de **Pedagogía avanzada con herramientas digitales** y los certificados. Los accesos a PDF se muestran como botones con ícono para evitar la etiqueta repetida “Ver certificado”. Las cualidades destacadas son **Liderar, Innovar e Investigar**, y el cierre del perfil utiliza un mensaje sobre convertir el conocimiento en soluciones.

### Subir o cambiar la fotografía de perfil

La carga publica la imagen para todos los visitantes mediante **Vercel Blob**. No basta con seleccionar un archivo en el navegador: se necesita habilitar el almacenamiento y proteger la operación con una contraseña administrativa.

1. Entra al [panel de Vercel](https://vercel.com/felix19731978), abre `felixcoque-simuladores` y confirma en **Storage** que el almacén Blob tenga acceso **Public** y esté conectado al proyecto.

2. En **Settings → Environment Variables**, confirma que `BLOB_READ_WRITE_TOKEN` esté disponible para Production. Esta variable la proporciona la conexión con Blob; no la copies como contraseña.

3. En el mismo panel, crea o edita `PROFILE_UPLOAD_PASSWORD` como tipo **Secret** y entorno **Production**. Usa una contraseña única, aleatoria y de al menos 32 caracteres, sin espacios ni acentos. Guárdala en un lugar privado; Vercel no permite volver a mostrar el valor secreto después de guardarlo.

4. Después de agregar o cambiar la variable, ve a **Deployments** → despliegue más reciente de Production → **… → Redeploy**. Confirma Production y espera el estado **Ready** para que la función use la configuración nueva.

5. Abre el sitio publicado [felixcoque-simuladores.vercel.app](https://felixcoque-simuladores.vercel.app/), no `localhost`. En **Sobre mí → Cambiar fotografía**, pulsa **Seleccionar archivo** y elige una imagen JPG/JPEG, PNG o WebP de hasta 4 MB. Verifica que aparezca el nombre del archivo, escribe `PROFILE_UPLOAD_PASSWORD` y pulsa **Guardar y publicar foto**. La nueva foto reemplaza la anterior y queda visible para todos.

La ruta `api/profile-photo.js` valida la contraseña, el tamaño y el formato de la imagen antes de guardarla. El formulario local en `npm run dev` no puede ejecutar esta API; por eso la carga debe hacerse desde el dominio publicado. Para probar en local se necesita `npx vercel dev` y variables del entorno Development; `.env.local` está excluido de Git y nunca debe publicarse.

#### Si la carga de foto muestra un error

* **“Selecciona un archivo”:** el selector muestra “Ningún archivo seleccionado”; vuelve a **Seleccionar archivo** y elige el archivo real. Una vista previa de la foto actual no significa que se haya elegido un archivo nuevo.

* **“La carga requiere que Vercel Blob esté configurado”:** comprueba que abriste el dominio publicado y no `localhost`, que Blob esté conectado y que el despliegue esté **Ready**.

* **“La contraseña no es válida”:** comprueba que estás usando exactamente el valor de `PROFILE_UPLOAD_PASSWORD` configurado en Production. Si lo olvidaste, reemplázalo en Vercel, guarda y vuelve a desplegar. No uses `BLOB_READ_WRITE_TOKEN` ni una clave de otra plataforma como contraseña.

* Si una clave API o contraseña se pegó por error en otra variable o se compartió en una captura, cámbiala o revócala también en el servicio que la emitió. No envíes contraseñas, tokens, códigos 2FA ni códigos de recuperación por chat.

### Directorio Daypo en Proyectos

**Proyectos** es el catálogo de recursos y aplicaciones, separado del contenido de cada proyecto. Su tarjeta **Daypo COFE (66)** abre un directorio dedicado con enlaces organizados por semestre o categoría, búsqueda y botones **Abrir en Daypo**. Para incorporar otro proyecto en el futuro (como **ASISTENCIA-AI**), agrega una tarjeta independiente en el catálogo, en vez de mezclar sus enlaces con Daypo.

Los 66 enlaces públicos y sus metadatos se mantienen en `src/data/daypo.json`: descripción, autor, fecha de creación, categoría Daypo y número de preguntas, además de materia, categoría académica, grupo y URL. El buscador encuentra materias, descripciones, autores y grupos.

Cada test permite una valoración global de 1 a 5 estrellas. El voto se identifica con un UUID aleatorio guardado en el navegador; se puede cambiar después y el promedio se actualiza para todos. Sin cuentas de usuario, esto limita los votos repetidos por navegador, pero no verifica personas únicas. Las valoraciones del sitio son independientes de las que muestra Daypo.

### Configurar el contador global de visitas

El total se registra en un contador público de CounterAPI v2 ([counterapi.dev](https://counterapi.dev/)). La función `api/visitas.js` incrementa el contador al cargar la aplicación y devuelve el total; la clave API se conserva en el servidor y no se incluye en el JavaScript del navegador. La cifra se ve en Inicio y en el panel `cofe.exe` de la barra lateral.

1. Regístrate o inicia sesión en [CounterAPI](https://counterapi.dev/). En el panel, abre **Espacios de trabajo** y selecciona el workspace existente o crea uno solo si la lista está vacía. Abre sus detalles y copia el identificador/slug que CounterAPI use en la ruta API. No asumas que el nombre visible del workspace o de la columna **Equipo** es ese identificador.

2. Abre **Contadores** y comprueba si ya existe un contador público llamado `visitas` en ese workspace. Si aparece el contador inicial `First Counter`, puedes cambiar su **Counter Name** a `visitas`, pero conserva el **Slug** que CounterAPI asignó automáticamente (el slug `visitas` puede estar ocupado). Copia ese slug. Si creas un contador nuevo, usa el nombre `visitas` y copia el slug que genere CounterAPI.

3. En **Tokens de API**, genera una clave API y cópiala para configurarla en Vercel. No la compartas por chat ni la guardes en archivos del frontend.

4. En Vercel, abre **Settings → Environment Variables** y agrega `COUNTERAPI_WORKSPACE` con el identificador del workspace, `COUNTERAPI_COUNTER_SLUG` con el slug copiado del contador y `COUNTERAPI_API_KEY` con la clave generada. Selecciona **Secret** para la clave y **Production** para las tres variables.

5. Espera a que el despliegue de Production quede **Ready**. Si agregaste o cambiaste variables después del despliegue, vuelve a desplegar para aplicarlas.

6. Para probar en local, usa `npx vercel dev` con las mismas variables; `npm run dev` no ejecuta las rutas de `api/` y por tanto no puede mostrar un total real.

El número representa cargas de la aplicación de todos los dispositivos, no personas únicas verificadas. Recargas repetidas y visitas automatizadas también pueden incrementar el total; CounterAPI puede tardar un breve tiempo en reflejar un incremento.

Si la página muestra que el contador requiere configuración o `/api/visitas` devuelve **503**, comprueba que las variables se llamen exactamente `COUNTERAPI_WORKSPACE`, `COUNTERAPI_API_KEY` y `COUNTERAPI_COUNTER_SLUG`, que estén guardadas en el proyecto correcto y que el entorno incluya **Production**. Después crea un nuevo despliegue para aplicar los valores. No publiques la clave API en el repositorio ni la compartas por chat.

Si `/api/visitas` devuelve **502** y los Runtime Logs de Vercel muestran que CounterAPI respondió **404**, revisa que `COUNTERAPI_WORKSPACE` tenga el identificador/slug que aparece en la ruta API del workspace y que `COUNTERAPI_COUNTER_SLUG` coincida exactamente con el slug del contador. Un **401** o **403** apunta a revisar la API key. Nunca compartas la clave al pedir ayuda.

### Configurar las estadísticas globales y calificaciones

Upstash Redis guarda las métricas globales del Dashboard y las calificaciones de Daypo y de los simuladores internos. Las finalizaciones suman simuladores, preguntas y aciertos en una transacción atómica. Las valoraciones usan una operación atómica por recurso y navegador, por lo que cambiar un voto actualiza el promedio sin contarlo como un segundo voto. Las claves de Daypo y de los simuladores internos son independientes. Esta base de datos también es independiente del contador de visitas de CounterAPI.

1. Crea una cuenta gratuita en [Upstash](https://console.upstash.com/) e inicia una base de datos **Redis**. Elige una región cercana a los usuarios.

2. En la página de la base de datos, copia **HTTPS REST URL** y **REST Token**. No compartas el token ni lo guardes en el frontend.

3. En Vercel, abre el proyecto `felixcoque-simuladores` y ve a **Settings → Environment Variables**. Agrega `UPSTASH_REDIS_REST_URL` con la URL HTTPS y `UPSTASH_REDIS_REST_TOKEN` con el token; configura ambas para **Production** y marca el token como **Secret**.

4. Cuando el código esté publicado y ambas variables estén configuradas, crea un nuevo despliegue de Production y espera a que quede **Ready**.

5. Abre `/api/progreso` en el dominio publicado: debe responder JSON con `stats`. Si devuelve **503**, comprueba los nombres y el entorno de las variables. Si devuelve **502**, revisa en Vercel que la URL y el token correspondan a la misma base de datos.

El Dashboard consulta el total al abrir Inicio o Dashboard y se actualiza cada 15 segundos mientras el panel permanece abierto. Cada finalización confirmada de un simulador de esta web suma una práctica, todas las preguntas incluidas y sus aciertos. Abrir o completar una prueba en Daypo.com no envía datos a esta web y no aumenta ese total; tampoco se pueden recuperar prácticas realizadas antes de activar el registro. `api/daypo-calificaciones.js` usa las mismas variables para ambos tipos de valoración, sin configuración adicional. El informe del simulador muestra la respuesta correcta; solo puede mostrar una explicación redactada si el banco de preguntas incluye ese contenido. `npm run dev` no ejecuta estas rutas de API; para probarlas localmente usa `npx vercel dev`.

### Comandos Estándar de Publicación (Paso a Paso)

Ejecutar en la terminal integrada de Visual Studio Code (`Ctrl + ñ`) o PowerShell dentro de `F:\SIMULADORES`:

Antes del commit, abre **Control de código fuente** en VS Code y prepara solo los archivos de la actualización que deseas publicar. Para un cambio visual o de proyectos en `src/App.jsx`, normalmente basta con `src/App.jsx`, `src/index.css` y este manual. Incluye `api/profile-photo.js`, `api/visitas.js`, `api/progreso.js`, `api/daypo-calificaciones.js`, `server/upstash.js`, las pruebas `tests/api-progreso.test.js` y `tests/api-daypo-calificaciones.test.js`, `package.json`, `package-lock.json` o los PDF de `public/certificados/` solo si también forman parte de la actualización. Para actualizar bancos, incluye `src/data/bancos.json`, `reporte_auditoria.txt` y las imágenes nuevas de `public/images/` o `public/imagenes_preguntas/`; para cambiar el directorio Daypo, incluye `src/data/daypo.json`. No agregues `desktop.ini`.

> **Nota sobre VS Code:** Es normal que el panel *Problemas* muestre advertencias de estilo o reglas de ESLint en archivos `.jsx` extensos. Mientras `npm run build` finalice sin errores (`✓ built in ...`), la compilación de producción es válida y segura para subir a GitHub.

```powershell
# 1. Revisar los cambios y validar que la compilación no tenga errores
git status
npm run lint
npm run build

# 2. Preparar los archivos actualizados (ejemplo para interfaz y manual)
git add src/App.jsx manual_t_cnico_de_arquitectura_mantenimiento_y_despliegue.md

# 3. Crear el commit con un mensaje descriptivo
git commit -m "Actualizar ficha técnica y manual"

# 4. Publicar hacia GitHub (dispara el despliegue automático en Vercel)
git push origin main
```

En VS Code también se puede usar **Control de código fuente (`Ctrl + Shift + G`) → Confirmar (Commit) → Sincronizar cambios (Sync Changes / Push)**. Si Git pregunta si deseas publicar `main`, confirma. Inicia sesión en GitHub con la cuenta propietaria del repositorio mediante el navegador y Git Credential Manager; no escribas un token en la URL remota. Tras el *push*, ve a **Deployments** en Vercel y espera a que el despliegue de Production muestre **Ready**. Luego abre `https://felixcoque-simuladores.vercel.app/` y recarga con **`Ctrl + F5`**.

### Solución a Problemas Frecuentes (Troubleshooting)

1. **Error `Permission denied` o `403` al hacer `git push`:**

   * Confirma que VS Code y Git Credential Manager estén autenticados con una cuenta que tenga permiso de escritura en el repositorio. Si Windows conserva una cuenta antigua, abre **Administrador de credenciales → Credenciales de Windows → Credenciales genéricas** y quita únicamente la entrada GitHub correspondiente a esa cuenta; luego vuelve a iniciar sesión desde el navegador.

   * No pegues tokens en el chat, el código, ni en la URL de `git remote`; evita comandos que desactiven el gestor de credenciales.

2. **Los cambios no se ven en la web tras hacer `push`:**

   * Revisa **Deployments** y espera a que el despliegue de Production indique **Ready**. Si cambiaste variables de entorno, redepliega el último despliegue Production para aplicar los valores actuales.

   * Si la compilación falló por un error de sintaxis en `App.jsx` o `bancos.json`, revisa los *Build Logs* en Vercel.

   * Fuerza la limpieza de caché en el navegador presionando **`Ctrl + F5`** (o `Ctrl + Shift + R`).

3. **Los cambios locales no se suben:**

   * Verifica en `git status` que el JSON generado y los PDF nuevos estén preparados para el commit. Si editaste archivos en VS Code, guárdalos con **`Ctrl + S`**.

   * No basta con subir únicamente los PDF: confirma que `src/data/bancos.json` también esté incluido.

## 6. Despliegue de Aplicaciones Python en Streamlit Cloud (`ASISTENCIA-AI`)

Además de las aplicaciones web alojadas en Vercel, el ecosistema incorpora aplicaciones de Ciencia de Datos e Inteligencia Artificial desarrolladas en **Python + Streamlit**, desplegadas en **Streamlit Community Cloud** y vinculadas al portafolio `felixcoque.dev`.

### Arquitectura y Enlaces de ASISTENCIA-AI

* **Aplicación:** ASISTENCIA-AI (*Pronóstico de incidencias con una red LSTM — Grupo 5*)

* **URL en vivo:** [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/)

* **Repositorio:** `Felix19731978/asistencia-ai-unemi` (Privado en GitHub, plan gratuito permite 1 app privada y apps públicas ilimitadas).

* **Cuenta de envío de correos (SMTP):** `soportecnicogrupo5@gmail.com`

### Manejo Híbrido de Credenciales (`smtp_config.py`)

En entornos Windows locales las contraseñas se resguardan mediante el Administrador de credenciales (`keyring`), mientras que los servidores Linux de Streamlit Community Cloud no tienen acceso al almacén local de Windows. Por ello, `smtp_config.py` implementa una resolución en cascada:

1. **Entorno Nube (`st.secrets`):** Lee `SMTP_USER` y `SMTP_PASSWORD` desde la bóveda cifrada de Streamlit Cloud.

2. **Entorno Local (`keyring` / Variables de entorno):** Si no existen secretos en Streamlit, consulta el almacén local de Windows (`keyring.get_password`) para permitir pruebas locales sin exponer contraseñas en el código fuente.

### Configuración de Secrets en Streamlit Community Cloud

Para configurar o rotar la contraseña de aplicación de Gmail en producción:

1. Accede a [share.streamlit.io](https://share.streamlit.io/) con la cuenta `Felix19731978`.

2. En la fila `asistencia-ai-unemi · main · app.py`, abre el menú **`⋮` → Settings → Secrets**.

3. Introduce las variables en formato TOML (usando la contraseña de aplicación de 16 letras generada en Google con verificación en dos pasos activa) y pulsa **Save changes**:

   ```toml
   SMTP_USER = "soportecnicogrupo5@gmail.com"
   SMTP_PASSWORD = "xxxx xxxx xxxx xxxx"
   ```

4. Streamlit reiniciará la aplicación automáticamente en segundos.

> **⚠️ Nota de seguridad:** Nunca subas archivos `.streamlit/secrets.toml`, `.env` ni claves de 16 letras al repositorio de GitHub. Asegúrate de que `.streamlit/secrets.toml` permanezca listado en `.gitignore`.

### Integración en el Portafolio (`felixcoque.dev`)

Para enlazar **ASISTENCIA-AI** dentro de la sección **Proyectos** de `felixcoque-simuladores` (`src/App.jsx`):

* Crea una tarjeta independiente en el catálogo de proyectos (separada de Daypo COFE).

* Usa un enlace externo directo hacia `https://asistencia-ai-unemi.streamlit.app/` con los atributos `target="_blank" rel="noopener noreferrer"` para abrir la aplicación en una pestaña nueva y evitar bloqueos de seguridad (`X-Frame-Options`) propios de Streamlit Cloud.

### Respaldo, Movimiento de Carpetas y Formateo de Disco

* **Independencia de la nube:** Tanto Vercel (`felixcoque.dev`) como Streamlit Community Cloud (`asistencia-ai-unemi.streamlit.app`) ejecutan las aplicaciones desde GitHub y mantienen sus propias variables de entorno (`Environment Variables` y `Secrets`). Mover las carpetas locales en Windows o formatear el disco duro **no afecta** la disponibilidad de las aplicaciones publicadas ni borra los secretos ya guardados en la nube.

* **Escalabilidad de nuevos cuestionarios y proyectos:** Cualquier aumento de cuestionarios (`bancos.json`) o mejoras en el código se propagan automáticamente a producción con `git add`, `git commit -m "..."` y `git push origin main`.

* **Recuperación ante formateo de PC:** Antes de formatear el equipo, respalda externamente los archivos excluidos en `.gitignore` (bases de datos locales de prueba `.db`/`.sqlite`, PDFs fuente no subidos o `.env.local`). En una PC nueva, basta con clonar los repositorios mediante `git clone` y recrear el entorno virtual o `node_modules`.

## 7. Bitácora de Progreso y Hoja de Ruta

### ✅ Completado

* [x] **Layout Fijo:** Barra lateral izquierda anclada con `md:sticky md:top-4` y enlaces directos a Facebook, WhatsApp e Instagram.

* [x] **Lógica de Filtros:** Implementación de `semestresDisponibles` filtrado dinámicamente por `filtroCategoria` y reseteo automático (`setFiltroSemestre('TODOS')`) al cambiar de categoría.

* [x] **Vistas independientes:** Inicio usa la imagen actualizada con transparencia; Simuladores conserva `/computadora.jpeg` y el catálogo.

* [x] **Inicio Interactivo:** Banda informativa animada, una pregunta destacada a la vez que se ajusta a varias líneas y pausa su rotación al pasar el cursor o enfocarla, además de accesos rápidos con contadores dinámicos. Al pulsarla se abre el cuestionario en esa posición con su respuesta correcta.

* [x] **Orden académico y preguntas breves:** El catálogo ordena los bancos UNEMI desde el semestre más alto disponible hasta Propedéutico; Inicio rota preguntas seleccionadas de los bancos actuales.

* [x] **Portada UNEMI:** Hero azul petróleo con la nueva imagen transparente sobre fondo azul UNEMI y un borde blanco fino; los botones de módulos activos responden al pasar el cursor y al usar el teclado.

* [x] **Ajuste del hero de Simuladores:** Imagen `/computadora.jpeg` en formato panorámico 16:10, limitada a 28 rem de ancho y centrada junto al texto para reducir la altura y el espacio vacío del banner.

* [x] **Consulta de cuestionarios:** Selector de simulador con opciones para practicar o revisar preguntas y respuestas correctas en modo de solo lectura.

* [x] **Catálogo flexible:** Alternancia entre vista de cuadrícula y lista; cada simulador ofrece acciones para ver el cuestionario, configurar el tiempo y la cantidad de preguntas, o copiar un enlace directo al cuestionario.

* [x] **Nuevos bancos académicos (1.º y 2.º Semestre):** Incorporados Matemáticas Discretas COFE (40 preguntas), Probabilidad y Estadística COFE (32 preguntas) y los nuevos simuladores del primer semestre (incluyendo Tecnología para la Web COFE) junto con sus imágenes.

* [x] **Despliegue:** Pipeline funcional entre local -> GitHub (`main`) -> Vercel.

* [x] **Perfil profesional:** Lema, nombre enmarcado, especialidades, herramientas adicionales, formación militar y frase de cierre actualizados.

* [x] **Identidad visual de “Sobre mí”:** Paleta UNEMI / SGA+ con superficies alternadas y estados interactivos de elevación, borde y sombra en tarjetas.

* [x] **Certificados del perfil:** Accesos con ícono a los certificados PDF, sin etiquetas repetidas.

* [x] **Administración de foto de perfil:** Formulario de carga con validación y almacenamiento Vercel Blob; variables de Production configuradas y último redeploy en estado Ready.

* [x] **Documentación de Vercel y Ficha Técnica:** Se incorporó la Ficha Técnica y Ejecutiva al inicio del manual, además del panel de administración, configuración de foto, solución de errores y pasos seguros de autenticación GitHub.

* [x] **Despliegue de ASISTENCIA-AI en Streamlit Cloud:** Aplicación publicada en [asistencia-ai-unemi.streamlit.app](https://asistencia-ai-unemi.streamlit.app/), `smtp_config.py` adaptado para lectura dual (`st.secrets` / `keyring`) y recuperación de contraseña por PIN verificada con éxito en producción.

* [x] **Refinamiento visual de encabezados del Dashboard:** Contraste tipográfico mejorado en **Rendimiento académico** y etiqueta **DESEMPEÑO GLOBAL** en `src/App.jsx`.

### ✅ Ajustes Aplicados y Pendientes

* [x] **1. Auditoría de `src/data/bancos.json`:** Verificados los simuladores de `"CAM Cursos"`, `"Inspectoria"` y `"Leyes Reglamentos"` con `"categoria": "MILITAR"`.

* [x] **2. Imagen del Hero Banner de Simuladores (`src/App.jsx`):** Formato panorámico 16:10 con `max-w-[28rem]`, `object-cover` y borde naranja (`border-4 border-[#FF6B00]`).

* [x] **3. Migración Completa de Paleta UNEMI / SGA+ (`src/App.jsx`):** Tokens institucionales aplicados en toda la interfaz.

* [x] **4. Rediseño de “Sobre mí”:** Aplicada la paleta institucional con secciones alternadas y estados *hover* en tarjetas, herramientas, formación y certificados.

* [x] **5. Manual y seguridad de publicación:** Actualizados los pasos de foto, redeploy de Production, autenticación GitHub y Ficha Técnica Ejecutiva.

* [x] **6. Orden del catálogo y selección de Inicio:** Semestres UNEMI ordenados de mayor a menor y bancos militares agrupados al final.

* [x] **7. Vista previa al compartir:** Título social configurado como **SISTEMA DE SIMULACIÓN ACADÉMICA COFE** en Open Graph y Twitter Cards.

* [x] **8. Reparación, auditoría y publicación de los bancos:** Pipeline ETL (`convertidor.py`, `generar_bancos.py`, `auditar.py`) operativo con validación estructural y publicación continua.

* [x] **9. Despliegue en la nube de ASISTENCIA-AI (2 de diciembre de 2026):** Validado envío real de PIN en Streamlit Community Cloud.

* [x] **10. Integración de ASISTENCIA-AI en el portafolio (2 de diciembre de 2026):** Tarjeta independiente agregada en **Proyectos**.

* [x] **11. Documentación de flujo CI/CD (`git push`) y Ficha Técnica (3 de diciembre de 2026):** Incorporados los nuevos simuladores del 1.º semestre y la Ficha Técnica al inicio de este documento.

* [ ] **12. Pendientes:**
  * Revisar los seis avisos de origen en los PDFs fuente (Gestión de Proyectos Informáticos y Probabilidad y Estadística) y verificar el reporte de los nuevos simuladores del 1.º semestre.
  * Configurar `vite-plugin-pwa` para instalación en dispositivos móviles y preparar el empaquetado Android (Capacitor / Play Store).