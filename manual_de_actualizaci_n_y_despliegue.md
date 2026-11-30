# 📘 Manual Técnico de Arquitectura, Mantenimiento y Despliegue
**Plataforma:** Sistema de Simulación Académica (`felixcoque-simuladores.vercel.app`)
**Autor:** Félix Coque  
**Stack Tecnológico:** React + Vite + Tailwind CSS + Python + Vercel Blob
**Última actualización:** 30 de noviembre de 2026  

---

## 1. Arquitectura del Proyecto y Estructura de Archivos

El proyecto sigue una arquitectura *Single-Page Application* (SPA) ligera y desacoplada, donde la interfaz y la lógica residen en React y los bancos de preguntas se consumen desde un archivo estático JSON.

```text
proyecto-simuladores/
├── public/                        # Recursos estáticos servidos desde la raíz (/)
│   ├── imagenes_preguntas/        # Ilustraciones y diagramas vinculados a reactivos
│   ├── certificados/              # Certificados profesionales en PDF
│   ├── Imagen_inicio.jpeg         # Imagen original actualizada para la portada de Inicio
│   ├── Imagen_inicio_transparente.png # Versión integrada en el Hero de Inicio
│   └── computadora.jpeg           # Imagen principal del Hero Banner
├── api/
│   └── profile-photo.js           # Consulta y actualización protegida de la foto de perfil
├── src/
│   ├── data/
│   │   └── bancos.json            # Base de datos maestra de simuladores y reactivos
│   ├── App.jsx                    # Componente monolítico: Estado, filtros, UI y motor de examen
│   ├── index.css                  # Importación de Tailwind CSS y estilos base
│   └── main.jsx                   # Punto de entrada de React
├── convertidor.py                 # Script ETL en Python para convertir PDFs a JSON
├── manual_de_actualizaci_n_y_despliegue.md # Este documento técnico
├── package.json                   # Dependencias (lucide-react, tailwindcss, vite, @vercel/blob)
└── vite.config.js                 # Configuración del empaquetador Vite
```

---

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
| :--- | :--- | :--- |
| **`"UNEMI"`** | `"Propedéutico"`, `"1.º Semestre"`, `"2.º Semestre"`, etc. | `1` (Propedéutico), `2` (2.º Semestre)... |
| **`"MILITAR"`** | `"Inspectoria"`, `"CAM Cursos"`, `"Leyes Reglamentos"`, `"COFE"` | `10` en adelante |

> **⚠️ Nota crítica:** El filtro dinámico de semestres (`semestresDisponibles` en `App.jsx`) agrupa los valores de `semestre` filtrando primero por `categoria`. Si un módulo militar aparece al seleccionar `UNEMI`, significa que su campo `"categoria"` en `bancos.json` está mal etiquetado como `"UNEMI"`.

---

## 3. Flujo de Trabajo con `convertidor.py` (Carga Masiva)

Para incorporar bancos académicos, el conversor procesa los archivos PDF que encuentra recursivamente dentro de `pdfs/`. Por ejemplo, los nuevos tests de UNEMI deben quedar organizados así:

```text
pdfs/
└── UNEMI/
    ├── 2_Segundo_Semestre/
    │   └── <test>.pdf
    ├── 3_Tercer_Semestre/
    │   └── <test>.pdf
    └── 8_Octavo_Semestre/
        └── <test>.pdf
```

El conversor identifica el semestre a partir de la ruta: reconoce nombres que contengan `2_`, `SEGUNDO` o `2DO`; `3_`, `TERCER` o `3ER`; y `8_`, `OCTAVO` o `8VO`. Si no reconoce el nombre, el banco se clasifica como `General UNEMI`. Utiliza nombres de archivo descriptivos y únicos, porque el identificador de cada banco se genera a partir del nombre del PDF.

### Regenerar y comprobar los bancos
1. Abre una terminal de VS Code en la raíz del proyecto (`F:\SIMULADORES`).
2. Ejecuta:
   ```powershell
   python convertidor.py
   ```
3. Revisa el resultado en la terminal: cada PDF procesado debe informar su categoría, semestre y cantidad de preguntas. El conversor omite los PDF de los que no logra extraer preguntas.
4. Comprueba `src/data/bancos.json`: cada nuevo banco debe tener `categoria: "UNEMI"`, el semestre correcto y preguntas. Las respuestas se guardan en `correctas` como índices que empiezan en cero (`0` = primera opción, `1` = segunda).
5. Inicia la vista local con `npm run dev`, abre la dirección indicada por Vite y entra en **Simuladores**. Selecciona la categoría **UNEMI** y el semestre correspondiente. Si el servidor ya estaba abierto y no refleja el JSON nuevo, deténlo con `Ctrl + C` y vuelve a ejecutar `npm run dev`.

> **Importante:** cada ejecución de `convertidor.py` vuelve a generar y sobrescribe todo `src/data/bancos.json` a partir de los PDF encontrados en `pdfs/`; no procesa únicamente los archivos nuevos. Si el JSON contiene bancos agregados manualmente que no están representados por esos PDF, guarda una copia antes de ejecutar el conversor.

### Publicar los bancos en la web
La aplicación importa `src/data/bancos.json` al compilar. Por eso, agregar los PDF a la carpeta no actualiza por sí solo el sitio publicado: debes incluir en GitHub el JSON regenerado y los archivos fuente necesarios.

1. Revisa `git status` y prepara únicamente los PDF nuevos, `src/data/bancos.json` y las imágenes nuevas que haya generado el conversor en `public/imagenes_preguntas/`. No incluyas cambios ajenos al banco.
2. Crea un commit y súbelo a la rama `main` siguiendo la Sección 5.
3. Espera a que Vercel termine el despliegue. Luego recarga el sitio con `Ctrl + F5`.

Si un banco no aparece, confirma que el PDF esté dentro de `pdfs/`, que el nombre de la carpeta indique el semestre y que la terminal muestre preguntas extraídas para ese archivo.

---

## 4. Guía de Diseño e Identidad Visual (Paleta UNEMI / SGA+)

La interfaz está migrando hacia una estética institucional limpia basada en los colores oficiales de **UNEMI / SGA+**:

### Tokens de Color (Tailwind CSS)
* **Azul Marino / Petróleo Institucional (Primario):** `#002B49`
  * *Uso:* Fondo del Hero Banner, botones activos de navegación, encabezados y tipografía principal en modo claro.
* **Azul Petróleo Secundario (Superficies elevadas):** `#073759`
  * *Uso:* Tarjetas internas dentro del Hero Banner (`MÓDULOS ACTIVOS`) y estados *hover* en modo oscuro.
* **Naranja Institucional (Acento / Call-to-Action):** `#FF6B00` (Hover: `#E55F00`)
  * *Uso:* Botón principal (`SIMULACRO ALEATORIO`), etiquetas destacadas, indicadores activos e íconos principales.
* **Azul Acero / Celeste Institucional:** `#3B6988` y `#5293B8`
  * *Uso:* Bordes superiores de tarjetas de asignaturas y detalles secundarios.
* **Fondo General de Aplicación:** `#F4F7FA`
  * *Uso:* Lienzo base de la plataforma en modo claro (estilo portal SGA+).
* **Superficie de Tarjetas:** `#FFFFFF` con borde `#D8E2EB`.

### Manejo de Imágenes Estáticas
* Cualquier archivo guardado en `public/` se sirve directamente en la raíz del dominio.
* **Incorrecto:** `src="public/computadora.jpeg"` (fallará en producción en Vercel).
* **Correcto:** `src="/computadora.jpeg"`.
* La fotografía editable del perfil se guarda en Vercel Blob; no se almacena en `localStorage` ni se incorpora a la imagen del proyecto.

---

## 5. Control de Versiones (Git) y Despliegue Continuo (Vercel)

El repositorio está conectado a GitHub y vinculado a Vercel mediante integración continua (CI/CD). Cada `push` a la rama `main` dispara una compilación (`npm run build`) y actualización automática en producción.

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
> ### **[INGRESAR A FELIXCOQUE SIMULADORES](https://felixcoque-simuladores.vercel.app/)**
>
> **Comparte este enlace con tus compañeros.** Desde la página, deben entrar en **Simuladores**, elegir la categoría y el semestre, y seleccionar el test que desean realizar.

Una vez publicados los cambios y completado el despliegue de Vercel, el enlace estará actualizado. La dirección local `http://localhost:5173/` solo funciona en tu computadora y no se debe compartir.

Para compartir un test específico, abre **Simuladores**, pulsa el menú de tres puntos de la tarjeta y selecciona **Copiar enlace**. Envía ese enlace; al abrirlo, el compañero irá directamente al cuestionario de ese simulador. Asegúrate de publicar primero el banco para que el enlace esté disponible en la web.

### Panel de administración de Vercel
**[Abrir el panel de Vercel](https://vercel.com/felix19731978)** para revisar el proyecto, los despliegues y la configuración de almacenamiento. El sitio publicado para los visitantes sigue siendo [felixcoque-simuladores.vercel.app](https://felixcoque-simuladores.vercel.app/).

### Cambios del perfil profesional
La página **Sobre mí** se implementa en `src/App.jsx`. El perfil ahora presenta el nombre en un marco con interacción al pasar el cursor; el lema **“Solo venciéndote, vencerás”**; las especialidades **Perito informático** y **Ciberseguridad**; y las herramientas Python, Django, PostgreSQL, SQL, JavaScript, HTML/CSS, Git/GitHub, Linux, n8n, Google Analytics y Visual Studio Code (VS Code).

La sección profesional incluye los 33 años en las FF. AA., los cursos militares, el curso de **Pedagogía avanzada con herramientas digitales** y los certificados. Los accesos a PDF se muestran como botones con ícono para evitar la etiqueta repetida “Ver certificado”. Las cualidades destacadas son **Liderar, Innovar e Investigar**, y el cierre del perfil utiliza un mensaje sobre convertir el conocimiento en soluciones.

### Subir o cambiar la fotografía de perfil
La carga publica la imagen para todos los visitantes mediante **Vercel Blob**. No basta con seleccionar un archivo en el navegador: se necesita habilitar el almacenamiento y proteger la operación con una contraseña administrativa.

1. Entra al [panel de Vercel](https://vercel.com/felix19731978), abre el proyecto `felixcoque-simuladores` y ve a **Storage**.
2. Crea un almacén **Blob** con acceso **Public** y conéctalo al proyecto, al menos en el entorno **Production**. Al conectar el almacén, habilita la variable `BLOB_READ_WRITE_TOKEN` para ese entorno.
3. En **Settings → Environment Variables**, agrega `PROFILE_UPLOAD_PASSWORD` con una contraseña aleatoria de al menos 24 caracteres. Configúrala en el entorno Production y no la escribas en el código ni la compartas públicamente.
4. Publica el proyecto y espera a que el despliegue termine. En **Sobre mí**, pulsa **Cambiar fotografía**, selecciona una imagen JPG, PNG o WebP de hasta 4 MB, escribe la contraseña configurada y pulsa **Guardar y publicar foto**.
5. La nueva foto reemplaza la anterior y queda visible para todos. Para cambiarla otra vez, repite el proceso.

La ruta `api/profile-photo.js` valida la contraseña, el tamaño y el formato de la imagen antes de guardarla. El botón de carga no funcionará hasta que Blob esté conectado, `BLOB_READ_WRITE_TOKEN` esté habilitada y `PROFILE_UPLOAD_PASSWORD` esté configurada. `npm run dev` inicia solo Vite y no ejecuta esta API; para probar la carga localmente, vincula el proyecto con Vercel, conecta el almacén al entorno Development, descarga las variables con `npx vercel env pull .env.local` y utiliza `npx vercel dev`. El archivo `.env.local` está excluido de Git; no lo publiques.

### Comandos Estándar de Publicación
Ejecutar en la terminal integrada de Visual Studio Code (`Ctrl + ñ`):

Antes del commit, abre **Control de código fuente** en VS Code y prepara solo los archivos de la actualización que deseas publicar. Para los cambios del perfil, incluye `src/App.jsx`, `api/profile-photo.js`, `package.json`, `package-lock.json`, este manual y los PDF de `public/certificados/`. Para actualizar bancos, incluye además los PDF fuente, `src/data/bancos.json` y las imágenes nuevas de `public/imagenes_preguntas/`. No uses **Stage All** si hay otros cambios pendientes que no quieras publicar.

```powershell
# 1. Revisar los cambios que se van a publicar
git status

# 2. Crear el commit con un mensaje descriptivo
git commit -m "Actualizar perfil profesional y plataforma"

# 3. Subir la rama main a GitHub
git -c credential.helper= push origin main
```

Después de que Vercel termine el despliegue (normalmente **15 a 45 segundos**), visita `https://felixcoque-simuladores.vercel.app/` y recarga con **`Ctrl + F5`** para ver la versión publicada.

### Solución a Problemas Frecuentes (Troubleshooting)
1. **Error `Permission denied` o `403` al hacer `git push`:**
   * Windows intenta usar una cuenta antigua guardada en el Administrador de Credenciales. Usa siempre el prefijo `git -c credential.helper= push origin main` o actualiza la URL remota con tu Personal Access Token (`ghp_...`):
     ```powershell
     git remote set-url origin https://TU_USUARIO:TU_TOKEN@github.com/TU_USUARIO/TU_REPO.git
     ```
2. **Los cambios no se ven en la web tras hacer `push`:**
   * Vercel tarda entre **15 y 30 segundos** en compilar.
   * Si la compilación falló por un error de sintaxis en `App.jsx` o `bancos.json`, revísalo en el panel de *Deployments* de Vercel.
   * Fuerza la limpieza de caché en el navegador presionando **`Ctrl + F5`** (o `Ctrl + Shift + R`).
3. **Los cambios locales no se suben:**
   * Verifica en `git status` que el JSON generado y los PDF nuevos estén preparados para el commit. Si editaste archivos en VS Code, guárdalos con **`Ctrl + S`**.
   * No basta con subir únicamente los PDF: confirma que `src/data/bancos.json` también esté incluido.

---

## 6. Bitácora de Progreso y Hoja de Ruta (Para Retomar Mañana)

### ✅ Completado
* [x] **Layout Fijo:** Barra lateral izquierda anclada con `md:sticky md:top-4` y enlaces directos a Facebook, WhatsApp e Instagram.
* [x] **Lógica de Filtros:** Implementación de `semestresDisponibles` filtrado dinámicamente por `filtroCategoria` y reseteo automático (`setFiltroSemestre('TODOS')`) al cambiar de categoría.
* [x] **Vistas independientes:** Inicio usa la imagen actualizada con transparencia; Simuladores conserva `/computadora.jpeg` y el catálogo.
* [x] **Inicio Interactivo:** Banda informativa animada, una pregunta destacada a la vez que se ajusta a varias líneas y pausa su rotación al pasar el cursor o enfocarla, además de accesos rápidos con contadores dinámicos. Al pulsarla se abre el cuestionario en esa posición con su respuesta correcta.
* [x] **Portada UNEMI:** Hero azul petróleo con la nueva imagen transparente sobre fondo azul UNEMI y un borde blanco fino; los botones de módulos activos responden al pasar el cursor y al usar el teclado.
* [x] **Ajuste del hero de Simuladores:** Imagen `/computadora.jpeg` en formato panorámico 16:10, limitada a 28 rem de ancho y centrada junto al texto para reducir la altura y el espacio vacío del banner.
* [x] **Consulta de cuestionarios:** Selector de simulador con opciones para practicar o revisar preguntas y respuestas correctas en modo de solo lectura.
* [x] **Catálogo flexible:** Alternancia entre vista de cuadrícula y lista; cada simulador ofrece acciones para ver el cuestionario, configurar el tiempo y la cantidad de preguntas, o copiar un enlace directo al cuestionario.
* [x] **Nuevos bancos de segundo semestre:** Incorporados Matemáticas Discretas COFE (40 preguntas) y Probabilidad y Estadística COFE (32 preguntas), junto con sus imágenes; aparecen en el catálogo y en la rotación de preguntas de Inicio.
* [x] **Despliegue:** Pipeline funcional entre local -> GitHub (`main`) -> Vercel.
* [x] **Perfil profesional:** Lema, nombre enmarcado, especialidades, herramientas adicionales, formación militar y frase de cierre actualizados.
* [x] **Certificados del perfil:** Accesos con ícono a los certificados PDF, sin etiquetas repetidas.
* [x] **Administración de foto de perfil:** Formulario de carga con validación y almacenamiento Vercel Blob; requiere configurar el almacén y la contraseña de entorno antes de usarlo.
* [x] **Documentación de Vercel:** Se agregó el panel de administración `https://vercel.com/felix19731978` y las instrucciones de carga/cambio de la foto.

### ✅ Ajustes Aplicados y Pendientes de Publicación
* [x] **1. Auditoría de `src/data/bancos.json`:**
  * Verificados los 23 simuladores de `"CAM Cursos"`, `"Inspectoria"` y `"Leyes Reglamentos"`: todos tienen `"categoria": "MILITAR"`.
* [x] **2. Imagen del Hero Banner de Simuladores (`src/App.jsx`):**
  * La vista Simuladores utiliza `/computadora.jpeg` en un marco panorámico 16:10, con `max-w-[28rem]`, `object-cover` y borde naranja (`border-4 border-[#FF6B00]`), para evitar que la imagen se estire a la altura completa del banner.
* [x] **3. Migración Completa de Paleta UNEMI / SGA+ (`src/App.jsx`):**
  * Actualizados el fondo general, Hero Banner, etiqueta y botones de acento, navegación activa y tarjetas blancas con bordes superiores institucionales (`#002B49`, `#FF6B00`, `#3B6988`, `#5293B8`).
* [ ] **4. Configurar y probar la carga de foto:**
  * Crear el almacén Vercel Blob público, conectar `BLOB_READ_WRITE_TOKEN` y definir `PROFILE_UPLOAD_PASSWORD` en el panel. Las instrucciones detalladas están en la Sección 5.
* [ ] **5. Validación Final y Difusión:**
  * Ejecutar `git push`, verificar en dispositivo móvil y computadora con `Ctrl + F5`, y compartir el enlace público con los compañeros.