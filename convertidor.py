import fitz  # PyMuPDF
import json
import os
import re

CARPETA_PDFS = "pdfs"
CARPETA_IMAGENES = os.path.join("public", "imagenes_preguntas")
ARCHIVO_MAESTRO_WEB = os.path.join("src", "data", "bancos.json")

os.makedirs(CARPETA_PDFS, exist_ok=True)
os.makedirs(CARPETA_IMAGENES, exist_ok=True)
os.makedirs(os.path.dirname(ARCHIVO_MAESTRO_WEB), exist_ok=True)

def limpiar_texto(texto):
    return re.sub(r'\s+', ' ', texto).strip()

def analizar_marcador(page, y_top, y_bottom, x_max_opcion):
    """
    Analiza la zona izquierda de la opción:
    - Detecta cuántos píxeles oscuros hay (para radio button ◉ o checkbox marcado ☑).
    - Detecta si es checkbox (bordes rectos) o radio button.
    """
    rect = fitz.Rect(max(0, x_max_opcion - 42), y_top, x_max_opcion - 4, y_bottom)
    pix = page.get_pixmap(clip=rect, colorspace=fitz.csGRAY)
    oscuros = sum(1 for b in pix.samples if b < 90)
    return oscuros

def extraer_imagen_entre(page, y_inicio, y_fin, id_banco, num_pregunta):
    for img_info in page.get_image_info(xrefs=True):
        bbox = img_info["bbox"]
        ancho = bbox[2] - bbox[0]
        alto = bbox[3] - bbox[1]
        if ancho < 50 or alto < 30:
            continue
        centro_y = (bbox[1] + bbox[3]) / 2
        if y_inicio - 5 <= centro_y <= y_fin + 5:
            nombre_img = f"{id_banco}_p{num_pregunta}.png"
            ruta_guardado = os.path.join(CARPETA_IMAGENES, nombre_img)
            clip_rect = fitz.Rect(bbox[0] - 2, bbox[1] - 2, bbox[2] + 2, bbox[3] + 2)
            pix = page.get_pixmap(clip=clip_rect, matrix=fitz.Matrix(2, 2))
            pix.save(ruta_guardado)
            return f"/imagenes_preguntas/{nombre_img}"
    return None

def extraer_relacion_columnas(page, y_inicio, y_fin, bloques_zona):
    """
    Para preguntas tipo 'Relacione las definiciones correctas':
    Separa columna izquierda (x0 < 250) y columna derecha (x0 > 280),
    y rastrea la línea azul que conecta cada nodo izquierdo con el derecho.
    """
    izq = sorted([b for b in bloques_zona if b[0] < 250], key=lambda b: b[1])
    der = sorted([b for b in bloques_zona if b[0] >= 250], key=lambda b: b[1])
    
    if not izq or not der or len(izq) != len(der):
        return None

    textos_izq = [limpiar_texto(b[4]) for b in izq]
    textos_der = [limpiar_texto(b[4]) for b in der]
    
    # Zona central donde cruzan las líneas azules
    x_izq_nodo = max(b[2] for b in izq) + 5
    x_der_nodo = min(b[0] for b in der) - 5
    
    pares_correctos = {}
    for idx_i, b_i in enumerate(izq):
        y_centro_i = (b_i[1] + b_i[3]) / 2
        mejor_j = idx_i
        mejor_score = -1
        
        for idx_j, b_j in enumerate(der):
            y_centro_j = (b_j[1] + b_j[3]) / 2
            # Muestrear 15 puntos a lo largo de la recta imaginaria entre nodo i y nodo j
            puntos_azules = 0
            for step in range(1, 16):
                t = step / 16.0
                px = x_izq_nodo + t * (x_der_nodo - x_izq_nodo)
                py = y_centro_i + t * (y_centro_j - y_centro_i)
                clip = fitz.Rect(px - 3, py - 3, px + 3, py + 3)
                pix = page.get_pixmap(clip=clip, colorspace=fitz.csRGB)
                samples = pix.samples
                # Buscar píxeles azules (B alto, R bajo)
                for k in range(0, len(samples), 3):
                    r, g, b = samples[k], samples[k+1], samples[k+2]
                    if b > 140 and r < 80:
                        puntos_azules += 1
                        break
            if puntos_azules > mejor_score:
                mejor_score = puntos_azules
                mejor_j = idx_j
        pares_correctos[idx_i] = mejor_j

    return {
        "izquierda": textos_izq,
        "derecha": textos_der,
        "pares": pares_correctos  # {0: 1, 1: 0, 2: 2, 3: 3}
    }

def clasificar_por_ruta(ruta_completa):
    ruta_upper = ruta_completa.upper()
    if "MILITAR" in ruta_upper or "COFE" in ruta_upper.split(os.sep)[-2]:
        subcarpeta = os.path.basename(os.path.dirname(ruta_completa)).replace("_", " ")
        return ("MILITAR", 100, subcarpeta if subcarpeta.upper() != "MILITAR COFE" else "Inspectoría COFE")
    
    niveles = [
        (["0_", "PROPEDEUTICO", "NIVELACION"], 0, "Propedéutico"),
        (["1_", "PRIMER", "1ER"], 1, "1.º Semestre"),
        (["2_", "SEGUNDO", "2DO"], 2, "2.º Semestre"),
        (["3_", "TERCER", "3ER"], 3, "3.º Semestre"),
        (["4_", "CUARTO", "4TO"], 4, "4.º Semestre"),
        (["5_", "QUINTO", "5TO"], 5, "5.º Semestre"),
        (["6_", "SEXTO", "6TO"], 6, "6.º Semestre"),
        (["7_", "SEPTIMO", "7MO"], 7, "7.º Semestre"),
        (["8_", "OCTAVO", "8VO"], 8, "8.º Semestre"),
        (["9_", "NOVENO", "9NO"], 9, "9.º Semestre"),
        (["10_", "DECIMO", "COMPLEXIVO"], 10, "Examen Complexivo"),
    ]
    for claves, orden, etiqueta in niveles:
        if any(c in ruta_upper for c in claves):
            return ("UNEMI", orden, etiqueta)
    return ("UNEMI", 50, "General UNEMI")

def cerrar_pregunta(pregunta_actual, preguntas):
    if not pregunta_actual:
        return
    if pregunta_actual["tipo"] == "relacionar":
        if pregunta_actual.get("relacion"):
            preguntas.append(pregunta_actual)
        return

    opciones = pregunta_actual["opciones"]
    scores = pregunta_actual["_scores"]
    if len(opciones) < 2:
        return

    # Detectar si es selección múltiple (checkbox ☑):
    # Cuando hay más de una casilla con visto, varias opciones tienen score alto similar
    max_s = max(scores) if scores else 0
    min_s = min(scores) if scores else 0
    umbral = min_s + (max_s - min_s) * 0.55

    marcadas = [i for i, s in enumerate(scores) if s >= umbral and s > min_s + 15]
    if not marcadas and scores:
        marcadas = [scores.index(max_s)]

    # Si hay más de 1 marcada, es selección múltiple (checkbox)
    if len(marcadas) > 1:
        pregunta_actual["tipo"] = "multiple"
    pregunta_actual["correctas"] = marcadas

    for k in ["_scores", "_y_fin_pregunta", "_page_pregunta", "_bloques_relacion"]:
        pregunta_actual.pop(k, None)
    preguntas.append(pregunta_actual)

def procesar_pdf(ruta_pdf):
    doc = fitz.open(ruta_pdf)
    nombre_archivo = os.path.splitext(os.path.basename(ruta_pdf))[0]
    id_banco = re.sub(r'[^a-z0-9]+', '-', nombre_archivo.lower()).strip('-')
    preguntas = []
    pregunta_actual = None
    
    for page in doc:
        bloques = page.get_text("blocks")
        bloques.sort(key=lambda b: (round(b[1], 1), round(b[0], 1)))
        
        for b in bloques:
            x0, y0, x1, y1, texto, _, tipo = b
            if tipo != 0:
                continue
            texto_limpio = limpiar_texto(texto)
            if not texto_limpio or texto_limpio.lower() in ["seleccione una:", "seleccione una o más de una:"]:
                continue
                
            # Nuevo enunciado de pregunta (margen izquierdo)
            if x0 < 55:
                # Si veníamos acumulando bloques de relación de columnas, procesarlos antes de cerrar
                if pregunta_actual and pregunta_actual["tipo"] == "relacionar":
                    rel = extraer_relacion_columnas(
                        pregunta_actual["_page_pregunta"],
                        pregunta_actual["_y_fin_pregunta"],
                        y0,
                        pregunta_actual["_bloques_relacion"]
                    )
                    pregunta_actual["relacion"] = rel
                    for k in ["_scores", "_y_fin_pregunta", "_page_pregunta", "_bloques_relacion"]:
                        pregunta_actual.pop(k, None)

                cerrar_pregunta(pregunta_actual, preguntas)
                
                es_relacion = "RELACIONE" in texto_limpio.upper() or "EMPAREJE" in texto_limpio.upper()
                pregunta_actual = {
                    "tipo": "relacionar" if es_relacion else "unica",
                    "pregunta": texto_limpio,
                    "imagen": None,
                    "opciones": [],
                    "correctas": [0],
                    "_scores": [],
                    "_y_fin_pregunta": y1,
                    "_page_pregunta": page,
                    "_bloques_relacion": []
                }
            elif pregunta_actual is not None:
                if pregunta_actual["tipo"] == "relacionar":
                    pregunta_actual["_bloques_relacion"].append(b)
                else:
                    if len(pregunta_actual["opciones"]) == 0 and pregunta_actual["_page_pregunta"] == page:
                        img_url = extraer_imagen_entre(
                            page,
                            pregunta_actual["_y_fin_pregunta"],
                            y0,
                            id_banco,
                            len(preguntas) + 1
                        )
                        pregunta_actual["imagen"] = img_url

                    oscuros = analizar_marcador(page, y0, y1, x0)
                    pregunta_actual["opciones"].append(texto_limpio)
                    pregunta_actual["_scores"].append(oscuros)

    if pregunta_actual:
        if pregunta_actual["tipo"] == "relacionar":
            rel = extraer_relacion_columnas(
                pregunta_actual["_page_pregunta"],
                pregunta_actual["_y_fin_pregunta"],
                800,
                pregunta_actual["_bloques_relacion"]
            )
            pregunta_actual["relacion"] = rel
            for k in ["_scores", "_y_fin_pregunta", "_page_pregunta", "_bloques_relacion"]:
                pregunta_actual.pop(k, None)
        cerrar_pregunta(pregunta_actual, preguntas)

    categoria, orden_num, etiqueta_semestre = clasificar_por_ruta(ruta_pdf)
    
    return {
        "id": id_banco,
        "orden": orden_num,
        "titulo": nombre_archivo.upper().replace("_", " "),
        "subtitulo": f"{etiqueta_semestre.upper()} • BANCO COFE",
        "categoria": categoria,
        "semestre": etiqueta_semestre,
        "preguntas": preguntas
    }

todos_los_bancos = []
for raiz, _, archivos in os.walk(CARPETA_PDFS):
    for archivo in sorted(archivos):
        if archivo.lower().endswith(".pdf"):
            ruta_completa = os.path.join(raiz, archivo)
            banco = procesar_pdf(ruta_completa)
            if banco["preguntas"]:
                todos_los_bancos.append(banco)
                print(f"✔ [{banco['categoria']} | {banco['semestre']}] {banco['titulo']} ({len(banco['preguntas'])} preg.)")

todos_los_bancos.sort(key=lambda x: (x["orden"], x["titulo"]))

with open(ARCHIVO_MAESTRO_WEB, "w", encoding="utf-8") as f:
    json.dump(todos_los_bancos, f, ensure_ascii=False, indent=2)

print(f"\n🚀 ¡Listo! {len(todos_los_bancos)} simuladores sincronizados en {ARCHIVO_MAESTRO_WEB}")