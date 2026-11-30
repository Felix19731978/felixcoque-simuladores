# 📘 Manual Técnico de Arquitectura, Mantenimiento y Despliegue
**Plataforma:** Sistema de Simulación Académica & Militar (`felixcoque.dev`)  
**Autor:** Félix Coque  
**Stack Tecnológico:** React + Vite + Tailwind CSS + Python + Vercel  
**Última actualización:** 30 de noviembre de 2026  

---

## 1. Arquitectura del Proyecto y Estructura de Archivos

El proyecto sigue una arquitectura *Single-Page Application* (SPA) ligera y desacoplada, donde la interfaz y la lógica residen en React y los bancos de preguntas se consumen desde un archivo estático JSON.

```text
proyecto-simuladores/
├── public/                        # Recursos estáticos servidos desde la raíz (/)
│   ├── imagenes_preguntas/        # Ilustraciones y diagramas vinculados a reactivos
│   └── computadora.jpeg           # Imagen principal del Hero Banner
├── src/
│   ├── data/
│   │   └── bancos.json            # Base de datos maestra de simuladores y reactivos
│   ├── App.jsx                    # Componente monolítico: Estado, filtros, UI y motor de examen
│   ├── index.css                  # Importación de Tailwind CSS y estilos base
│   └── main.jsx                   # Punto de entrada de React
├── convertidor.py                 # Script ETL en Python para convertir PDFs/TXT a JSON
├── manual_de_actualizacion.md     # Este documento técnico
├── package.json                   # Dependencias (lucide-react, tailwindcss, vite)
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
      "pregunta": "¿Qué capa del modelo OSI se encarga del enrutamiento lógico?",
      "imagen": "/imagenes_preguntas/modelo_osi.png",
      "opciones": [
        "Capa de Enlace de Datos",
        "Capa de Red",
        "Capa de Transporte",
        "Capa de Sesión"
      ],
      "respuestaCorrecta": 1,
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

Para incorporar nuevos bancos de preguntas sin redactar el JSON manualmente:
1. Coloca los archivos fuente (PDF o texto plano estructurado) en la carpeta de entrada configurada en `convertidor.py`.
2. Ejecuta el script desde la terminal de VS Code:
   ```powershell
   python convertidor.py
   ```
3. Abre el resultado generado o `src/data/bancos.json` y verifica:
   * Que no existan caracteres corruptos o saltos de línea rotos.
   * Que el índice `respuestaCorrecta` sea numérico base `0` (`0` = primera opción, `1` = segunda opción, etc.).
   * Que las etiquetas `categoria` y `semestre` coincidan con la tabla de la Sección 2.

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

---

## 5. Control de Versiones (Git) y Despliegue Continuo (Vercel)

El repositorio está conectado a GitHub y vinculado a Vercel mediante integración continua (CI/CD). Cada `push` a la rama `main` dispara una compilación (`npm run build`) y actualización automática en producción.

### Vista previa local antes de publicar
Desde la carpeta del proyecto (`F:\SIMULADORES`), ejecuta:

```powershell
npm run dev
```

Abre en el navegador la dirección que indique Vite, normalmente `http://localhost:5173/`. Para detener el servidor, vuelve a la terminal y presiona **`Ctrl + C`**. Esta vista previa es local; no publica los cambios.

### Comandos Estándar de Publicación
Ejecutar en la terminal integrada de Visual Studio Code (`Ctrl + ñ`):

```powershell
# 1. Revisar los cambios que se van a publicar
git status

# 2. Preparar los cambios
git add .

# 3. Crear el commit con un mensaje descriptivo
git commit -m "Finalizar diseño institucional UNEMI y corregir categorías"

# 4. Subir la rama main a GitHub
git -c credential.helper= push origin main
```

Después de que Vercel termine el despliegue (normalmente **15 a 45 segundos**), visita `https://felixcoque.dev` y recarga con **`Ctrl + F5`** para ver la versión publicada.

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
   * Verifica que la pestaña de `src/App.jsx` en VS Code **no tenga un punto blanco** junto al nombre. Presiona siempre **`Ctrl + S`** antes de ejecutar `git add .`.

---

## 6. Bitácora de Progreso y Hoja de Ruta (Para Retomar Mañana)

### ✅ Completado
* [x] **Layout Fijo:** Barra lateral izquierda anclada con `md:sticky md:top-4` y enlaces directos a Facebook, WhatsApp e Instagram.
* [x] **Lógica de Filtros:** Implementación de `semestresDisponibles` filtrado dinámicamente por `filtroCategoria` y reseteo automático (`setFiltroSemestre('TODOS')`) al cambiar de categoría.
* [x] **Integración Multimedia:** Incorporación de `/computadora.jpeg` dentro del contenedor flex del Hero Banner.
* [x] **Despliegue:** Pipeline funcional entre local -> GitHub (`main`) -> Vercel.

### ✅ Ajustes Aplicados y Pendientes de Publicación
* [x] **1. Auditoría de `src/data/bancos.json`:**
  * Verificados los 23 simuladores de `"CAM Cursos"`, `"Inspectoria"` y `"Leyes Reglamentos"`: todos tienen `"categoria": "MILITAR"`.
* [x] **2. Ajuste Geométrico del Hero Banner (`src/App.jsx`):**
  * La imagen `/computadora.jpeg` usa `items-stretch` en su contenedor y `w-full lg:w-64 h-64 lg:h-full object-cover` para ocupar la altura disponible del banner.
* [x] **3. Migración Completa de Paleta UNEMI / SGA+ (`src/App.jsx`):**
  * Actualizados el fondo general, Hero Banner, etiqueta y botones de acento, navegación activa y tarjetas blancas con bordes superiores institucionales (`#002B49`, `#FF6B00`, `#3B6988`, `#5293B8`).
* [ ] **4. Validación Final y Difusión:**
  * Ejecutar `git push`, verificar en dispositivo móvil y computadora con `Ctrl + F5`, y compartir el enlace público con los compañeros.