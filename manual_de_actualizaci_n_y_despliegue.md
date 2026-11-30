# Manual de Administración y Actualización: `felixcoque-simuladores`

Este documento contiene todas las configuraciones oficiales, el historial de despliegue en producción, listas de verificación y comandos necesarios para administrar el proyecto, procesar nuevos exámenes en PDF y actualizar la plataforma web publicada en Vercel.

## 1. Configuración Oficial del Proyecto

* **Ruta local del proyecto:** `F:\SIMULADORES`
* **Cuenta oficial de GitHub:** `Felix19731978` (`felix1973yaslin@gmail.com`)
* **Repositorio remoto:** `https://github.com/Felix19731978/felixcoque-simuladores.git`
* **Rama principal:** `main`
* **Plataforma de despliegue (Hosting):** Vercel (`felix19731978's projects`), integrado directamente mediante la GitHub App oficial de Vercel.
* **Carpeta local de entrada de exámenes:** `F:\SIMULADORES\pdfs` *(excluida de Git en `.gitignore`)*
* **Script procesador:** `convertidor.py`
* **Base de datos de preguntas:** `src/data/bancos.json`

## 2. Resumen de Integración y Despliegue Inicial (Completado)

Para referencia administrativa, la arquitectura de publicación quedó enlazada de la siguiente manera:

1. **Conexión GitHub – Vercel:** Se autorizó e instaló la aplicación oficial de **Vercel** en la cuenta personal **`Felix19731978`** con acceso a los repositorios (`All repositories`).
2. **Importación y Verificación:** Se importó `Felix19731978/felixcoque-simuladores` (rama `main`, framework **Vite**) y se completó la verificación de identidad por código de 6 dígitos enviada al correo `felix1973yaslin@gmail.com`.
3. **Producción Activa:** El proyecto quedó desplegado en producción (`Deployed to Production`) con los 27 simuladores iniciales activos y sincronización continua habilitada.

## 3. Reglas de Seguridad y Estructura (No Modificar)

1. **Cuenta única en Visual Studio Code:** Mantener sesión iniciada **únicamente** con `Felix19731978 (GitHub)`. No iniciar sesión con cuentas secundarias o antiguas (`BECOFE`, `Felicina2014`) en este entorno para evitar bloqueos de permisos (`Error 403`).
2. **Ubicación de los PDFs:** Los archivos `.pdf` deben permanecer exclusivamente en `F:\SIMULADORES\pdfs`. **Nunca** los muevas a `public/` ni borres la línea `pdfs/` del archivo `.gitignore`, ya que Git solo debe subir el archivo optimizado `bancos.json` y no los documentos pesados.
3. **Tokens de acceso (PAT):** Si en algún momento generas un token temporal (`ghp_...`) en GitHub, debes eliminarlo inmediatamente después de usarlo en *GitHub > Settings > Developer settings > Personal access tokens*.

## 4. Lista de Verificación: Cómo Agregar Nuevos PDFs y Actualizar la Web

Cada vez que tengas los archivos PDF de los semestres que faltan, sigue estos pasos en orden estricto:

### Fase 1: Preparación de archivos locales

* [ ] Abre el Explorador de Archivos de Windows en `F:\SIMULADORES\pdfs`.
* [ ] Guarda los nuevos archivos `.pdf` dentro de su carpeta correspondiente manteniendo el mismo formato de nombres que los anteriores.

### Fase 2: Apertura de la Terminal en Visual Studio Code

* [ ] Abre la carpeta `F:\SIMULADORES` en **Visual Studio Code**.
* [ ] Si el panel inferior está cerrado, ábrelo presionando las teclas **`Ctrl + Ñ`** (o en el menú superior: *Terminal > Nueva terminal*).
* [ ] Verifica que el cursor esté parpadeando exactamente en la ruta:
  ```powershell
  PS F:\SIMULADORES>
  ```
  *(Nota: También puedes usar la aplicación **PowerShell** de Windows ejecutando primero `cd F:\SIMULADORES`, pero hacerlo dentro de Visual Studio Code es más directo).*

### Fase 3: Conversión de PDF a formato JSON

* [ ] En la terminal de VS Code (`PS F:\SIMULADORES>`), escribe el siguiente comando y presiona **`Enter`**:
  ```powershell
  python convertidor.py
  ```
* [ ] Espera a que el script termine sin errores rojos y confirme que actualizó el archivo `src/data/bancos.json`.

### Fase 4: Sincronización con GitHub

* [ ] En la misma terminal (`PS F:\SIMULADORES>`), ejecuta los siguientes tres comandos uno por uno (presionando **`Enter`** después de cada línea):
  ```powershell
  git add .
  ```
  ```powershell
  git commit -m "Actualización de bancos de preguntas"
  ```
  ```powershell
  git push origin main
  ```
* [ ] Verifica que la terminal muestre el progreso de subida (`Writing objects: 100%`) y el mensaje `main -> main`.

### Fase 5: Verificación de publicación automática en Vercel

* [ ] **No es necesario realizar acciones manuales en Vercel.** Gracias a la GitHub App instalada, Vercel detecta el `git push` automáticamente en menos de 5 segundos.
* [ ] Espera entre **15 y 45 segundos** mientras Vercel compila la nueva versión en producción.
* [ ] Abre tu enlace público en el navegador y recarga con `F5` (o `Ctrl + Shift + R` para limpiar caché) para confirmar que los nuevos semestres y preguntas ya aparecen disponibles.

## 5. Solución de Problemas Frecuentes

### A. Error `403 Permission denied` o solicitud de contraseña al ejecutar `git push`

Si Windows intenta usar una credencial antigua o pide autenticación:

1. Revisa el ícono de cuentas en la esquina inferior izquierda de Visual Studio Code y confirma que solo figure `Felix19731978`.
2. Ejecuta este comando en la terminal para forzar el inicio de sesión limpio en el navegador:
   ```powershell
   git -c credential.helper= push -u origin main
   ```
3. Selecciona **Sign in with your browser** y autoriza con `Felix19731978`.

### B. Los cambios no se reflejan en la página web después de 2 minutos

1. Ejecuta `git status` en la terminal de VS Code (`PS F:\SIMULADORES>`).
2. Si aparecen archivos en rojo (*Changes not staged for commit*), significa que faltó ejecutar `git add .` y `git commit -m "Actualización"` antes del `git push origin main`.
3. Si dice `nothing to commit, working tree clean`, entra a tu panel en [vercel.com](https://vercel.com), selecciona el proyecto `felixcoque-simuladores` y revisa la pestaña **Deployments** para ver el estado de la compilación.

### C. Configurar identidad de Git (solo si cambias de computadora)

Si algún día trabajas desde otra PC, ejecuta estos dos comandos antes de tu primer commit:

```powershell
git config user.name "Felix19731978"
git config user.email "felix1973yaslin@gmail.com"
```