import pymupdf as fitz
import json
import math
import os
import re
import tempfile
from itertools import permutations

CARPETA_PDFS = "pdfs"
CARPETA_IMAGENES = os.path.join("public", "imagenes_preguntas")
ARCHIVO_MAESTRO_WEB = os.path.join("src", "data", "bancos.json")


def limpiar_texto(texto):
    return re.sub(r'\s+', ' ', texto).strip()


def es_metadato_pagina(texto, x0, ancho_pagina):
    texto = limpiar_texto(texto)
    if re.search(r'https?://(?:www\.)?daypo\.com/crear\.html', texto, re.IGNORECASE):
        return True
    if re.fullmatch(r'\d{1,2}/\d{1,2}/\d{2,4},?\s+\d{1,2}:\d{2}(?:\s+Crear\s+Test)?', texto, re.IGNORECASE):
        return True
    if re.fullmatch(r'Crear\s+Test', texto, re.IGNORECASE):
        return True
    return x0 >= ancho_pagina * 0.75 and bool(re.fullmatch(r'\d{1,3}\s*/\s*(?:\d{1,3})?', texto))


def es_residuo_pie_pagina(texto, x0, y0, alto_pagina):
    return (
        x0 > 55
        and y0 >= alto_pagina - 50
        and bool(re.fullmatch(r'[ÁÉÍÓÚÜÑ](?:\s+[ÁÉÍÓÚÜÑ]){0,2}', texto, re.IGNORECASE))
    )


def analizar_marcador(page, y_top, y_bottom, x_max_opcion, pixmap=None):
    """
    Analiza la zona izquierda de la opción a 150 DPI para detectar
    el radio button ◉ o checkbox ☑ marcado frente a los vacíos.
    """
    y_centro = (y_top + y_bottom) / 2
    rect = fitz.Rect(max(0, x_max_opcion - 42), max(0, y_centro - 9), x_max_opcion - 3, y_centro + 9)
    if pixmap is None:
        pix = page.get_pixmap(clip=rect, dpi=150, colorspace=fitz.csGRAY)
        return sum(1 for pixel in pix.samples if pixel < 110)

    pix = pixmap
    escala = pix.width / page.rect.width
    x0 = max(0, math.floor(rect.x0 * escala))
    y0 = max(0, math.floor(rect.y0 * escala))
    x1 = min(pix.width, math.ceil(rect.x1 * escala))
    y1 = min(pix.height, math.ceil(rect.y1 * escala))
    oscuro_count = 0
    for y in range(y0, y1):
        inicio = y * pix.stride + x0
        oscuro_count += sum(1 for pixel in pix.samples[inicio:inicio + x1 - x0] if pixel < 110)
    return oscuro_count


def extraer_imagen_entre(page, y_inicio, y_fin, id_banco, num_pregunta, imagenes_pagina=None):
    imagenes = imagenes_pagina if imagenes_pagina is not None else page.get_image_info(xrefs=True)
    for img_info in sorted(imagenes, key=lambda info: info["bbox"][1]):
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


def cajas_marcadores_opciones(page, imagenes_pagina):
    cajas = []
    for img_info in imagenes_pagina:
        caja = fitz.Rect(img_info["bbox"])
        if 8 <= caja.width <= 30 and 8 <= caja.height <= 30 and caja.x0 < 80:
            cajas.append(caja)

    for dibujo in page.get_drawings():
        caja = dibujo["rect"]
        if 8 <= caja.width <= 30 and 8 <= caja.height <= 30 and caja.x0 < 80:
            cajas.append(caja)
    return cajas


def bloque_tiene_marcador_opcion(bloque, cajas_marcadores):
    x0, y0, _, y1 = bloque[:4]
    return any(
        -4 <= x0 - caja.x1 <= 15
        and caja.y0 < y1
        and caja.y1 > y0
        for caja in cajas_marcadores
    )


def separar_bloques_de_dos_columnas(page, bloques):
    indices_cruzados = {bloque[5] for bloque in bloques if bloque[0] < 250 <= bloque[2]}
    if not indices_cruzados:
        return bloques

    palabras_por_bloque = {}
    for palabra in page.get_text("words"):
        if palabra[5] in indices_cruzados:
            palabras_por_bloque.setdefault(palabra[5], []).append(palabra)

    separados = []
    for bloque in bloques:
        palabras = palabras_por_bloque.get(bloque[5], [])
        lineas = {}
        for palabra in palabras:
            lineas.setdefault(palabra[6], []).append(palabra)

        columnas = {"izquierda": [], "derecha": []}
        for linea in lineas.values():
            columna = "izquierda" if max(p[2] for p in linea) < 250 else "derecha"
            columnas[columna].append(linea)

        una_fila_por_columna = (
            1 <= len(columnas["izquierda"]) <= 3
            and 1 <= len(columnas["derecha"]) <= 3
            and (len(columnas["izquierda"]) == 1 or len(columnas["derecha"]) == 1)
        )
        if una_fila_por_columna:
            filas = {
                lado: [palabra for linea in lineas_lado for palabra in linea]
                for lado, lineas_lado in columnas.items()
            }
            centros = {
                lado: (min(p[1] for p in palabras) + max(p[3] for p in palabras)) / 2
                for lado, palabras in filas.items()
            }
            if abs(centros["izquierda"] - centros["derecha"]) <= 15:
                for lado in ("izquierda", "derecha"):
                    fila = sorted(filas[lado], key=lambda palabra: (palabra[1], palabra[7]))
                    separados.append((
                        min(p[0] for p in fila),
                        min(p[1] for p in fila),
                        max(p[2] for p in fila),
                        max(p[3] for p in fila),
                        limpiar_texto(" ".join(p[4] for p in fila)),
                        bloque[5],
                        bloque[6],
                    ))
                continue
        separados.append(bloque)
    return separados


def es_opcion_emparejamiento(texto):
    secuencia = texto.translate(str.maketrans({"–": "-", "—": "-", "−": "-"}))
    return bool(re.fullmatch(
        r"[A-E]\s*\d+(?:\s*[-,;]\s*[A-E]\s*\d+){1,5}",
        secuencia,
        re.IGNORECASE,
    ))


def extraer_relacion_columnas(page, y_inicio, y_fin, bloques_zona):
    def agrupar_columna(bloques):
        grupos = []
        for bloque in sorted(bloques, key=lambda b: b[1]):
            texto = limpiar_texto(bloque[4])
            if grupos and bloque[1] <= grupos[-1]["y1"] + 4:
                grupo = grupos[-1]
                grupo["x0"] = min(grupo["x0"], bloque[0])
                grupo["y0"] = min(grupo["y0"], bloque[1])
                grupo["x1"] = max(grupo["x1"], bloque[2])
                grupo["y1"] = max(grupo["y1"], bloque[3])
                grupo["texto"] = limpiar_texto(f'{grupo["texto"]} {texto}')
            else:
                grupos.append({
                    "x0": bloque[0],
                    "y0": bloque[1],
                    "x1": bloque[2],
                    "y1": bloque[3],
                    "texto": texto,
                })
        return grupos

    bloques_zona = separar_bloques_de_dos_columnas(page, bloques_zona)
    izq = agrupar_columna([b for b in bloques_zona if b[0] < 250])
    der = agrupar_columna([b for b in bloques_zona if b[0] >= 250])

    if not izq or not der or len(izq) != len(der):
        return None
    textos_izq = [grupo["texto"] for grupo in izq]
    textos_der = [grupo["texto"] for grupo in der]
    x_izq_nodo = max(grupo["x1"] for grupo in izq) + 5
    x_der_nodo = min(grupo["x0"] for grupo in der) - 5
    if x_izq_nodo >= x_der_nodo:
        return None

    limite_y0 = min((grupo["y0"] + grupo["y1"]) / 2 for grupo in izq + der) - 5
    limite_y1 = max((grupo["y0"] + grupo["y1"]) / 2 for grupo in izq + der) + 5
    clip = fitz.Rect(x_izq_nodo - 5, limite_y0, x_der_nodo + 5, limite_y1)
    pix = page.get_pixmap(clip=clip, colorspace=fitz.csRGB, alpha=False)
    samples = pix.samples

    def hay_conector(x, y):
        centro_x = round(x - pix.x)
        centro_y = round(y - pix.y)
        for py in range(max(0, centro_y - 2), min(pix.height, centro_y + 3)):
            for px in range(max(0, centro_x - 2), min(pix.width, centro_x + 3)):
                offset = py * pix.stride + px * pix.n
                rojo, verde, azul = samples[offset:offset + 3]
                if (verde > 120 and rojo < 120 and azul < 160) or (
                    azul > 140 and rojo < 120 and verde < 190
                ):
                    return True
        return False

    puntajes = []
    for grupo_izq in izq:
        fila = []
        y_izq = (grupo_izq["y0"] + grupo_izq["y1"]) / 2
        for grupo_der in der:
            y_der = (grupo_der["y0"] + grupo_der["y1"]) / 2
            puntos = 0
            for paso in range(1, 16):
                proporcion = paso / 16.0
                x = x_izq_nodo + proporcion * (x_der_nodo - x_izq_nodo)
                y = y_izq + proporcion * (y_der - y_izq)
                puntos += hay_conector(x, y)
            fila.append(puntos)
        puntajes.append(fila)

    mejor_asignacion = max(
        permutations(range(len(der))),
        key=lambda asignacion: sum(puntajes[i][j] for i, j in enumerate(asignacion)),
    )
    if sum(puntajes[i][j] for i, j in enumerate(mejor_asignacion)) == 0:
        return None
    pares_correctos = dict(enumerate(mejor_asignacion))

    return {
        "izquierda": textos_izq,
        "derecha": textos_der,
        "pares": pares_correctos
    }


def extraer_opciones_emparejamiento(page, bloques):
    opciones = []
    scores = []
    for bloque in bloques:
        texto = limpiar_texto(bloque[4])
        if not es_opcion_emparejamiento(texto):
            continue
        opciones.append(texto)
        scores.append(analizar_marcador(page, bloque[1], bloque[3], bloque[0]))
    return opciones, scores


def agregar_bloque_relacion(pregunta, page, bloque):
    grupo = pregunta["_bloques_relacion_por_pagina"].setdefault(
        page.number,
        {"page": page, "bloques": []},
    )
    grupo["bloques"].append(bloque)
    pregunta["_page_pregunta"] = page


def preparar_pregunta_relacion(pregunta):
    relaciones = []
    opciones = []
    scores = []
    for grupo in pregunta["_bloques_relacion_por_pagina"].values():
        page = grupo["page"]
        bloques = grupo["bloques"]
        relacion = extraer_relacion_columnas(
            page,
            pregunta["_y_fin_pregunta"],
            800,
            bloques,
        )
        if relacion:
            relaciones.append(relacion)
        else:
            opciones_pagina, scores_pagina = extraer_opciones_emparejamiento(page, bloques)
            opciones.extend(opciones_pagina)
            scores.extend(scores_pagina)

    if relaciones:
        izquierda = []
        derecha = []
        pares = {}
        for relacion in relaciones:
            offset_izquierda = len(izquierda)
            offset_derecha = len(derecha)
            izquierda.extend(relacion["izquierda"])
            derecha.extend(relacion["derecha"])
            pares.update({
                offset_izquierda + indice_izquierda: offset_derecha + indice_derecha
                for indice_izquierda, indice_derecha in relacion["pares"].items()
            })
        pregunta["relacion"] = {
            "izquierda": izquierda,
            "derecha": derecha,
            "pares": pares,
        }
    elif opciones:
        pregunta["tipo"] = "unica"
        pregunta["opciones"] = opciones
        pregunta["_scores"] = scores

    for clave in [
        "_y_inicio_pregunta",
        "_y_fin_pregunta",
        "_page_inicio_pregunta",
        "_page_pregunta",
        "_ultima_opcion_pagina",
        "_ultima_opcion_y1",
        "_bloques_relacion_por_pagina",
    ]:
        pregunta.pop(clave, None)
    if pregunta["tipo"] == "relacionar":
        pregunta.pop("_scores", None)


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


def cerrar_pregunta(pregunta_actual, preguntas, id_banco):
    if not pregunta_actual:
        return
    if pregunta_actual["tipo"] == "relacionar":
        if pregunta_actual.get("relacion"):
            preguntas.append(pregunta_actual)
        else:
            print(f"⚠ [{id_banco}] Pregunta de relación omitida sin pares: {pregunta_actual['pregunta']}")
        return

    opciones = pregunta_actual["opciones"]
    scores = pregunta_actual["_scores"]
    if len(opciones) < 2:
        print(f"⚠ [{id_banco}] Pregunta omitida con {len(opciones)} opciones: {pregunta_actual['pregunta']}")
        return

    max_s = max(scores) if scores else 0
    min_s = min(scores) if scores else 0
    umbral = min_s + (max_s - min_s) * 0.55

    marcadas = [i for i, s in enumerate(scores) if s >= umbral and s > min_s + 20]
    if not marcadas and scores:
        marcadas = [scores.index(max_s)]
        if max_s - min_s < 20:
            print(f"⚠ [{id_banco}] Marca débil en pregunta: {pregunta_actual['pregunta'][:60]}... (scores={scores})")

    if len(marcadas) > 1:
        pregunta_actual["tipo"] = "multiple"
    pregunta_actual["correctas"] = marcadas

    for k in [
        "_scores",
        "_y_inicio_pregunta",
        "_y_fin_pregunta",
        "_page_inicio_pregunta",
        "_page_pregunta",
        "_ultima_opcion_pagina",
        "_ultima_opcion_y1",
        "_bloques_relacion_por_pagina",
    ]:
        pregunta_actual.pop(k, None)
    preguntas.append(pregunta_actual)


def es_pregunta_relacion(texto):
    instruccion = (
        r"(?:RELACIONE|RELACIONA|EMPAREJE|EMPAREJA|"
        r"SELECCION(?:E|A)\s+SEG[ÚU]N\s+CORRESPONDA|"
        r"UNA\s+SEG[ÚU]N\s+CORRESPONDA|UNE\s+SEG[ÚU]N\s+CORRESPONDA)"
    )
    return bool(re.match(rf"^\s*(?:\d+\s*[.)-]\s*)?{instruccion}\b", texto, re.IGNORECASE))


def detectar_dos_columnas_debajo(bloques, idx_actual, y1_enunciado, page):
    """
    Detecta si inmediatamente debajo de un enunciado (ej. 'Tipos de memoria:')
    existen bloques dispuestos en dos columnas paralelas (x0 < 250 y x0 >= 250)
    propios de ejercicios de unir con flechas.
    """
    izq = []
    der = []
    for k in range(idx_actual + 1, len(bloques)):
        x0, y0, x1, y1, texto, _, tipo = bloques[k]
        if tipo != 0:
            continue
        t = limpiar_texto(texto)
        if not t or es_metadato_pagina(t, x0, page.rect.width) or es_residuo_pie_pagina(t, x0, y0, page.rect.height):
            continue
        if y0 > y1_enunciado + 260:
            break
        if x0 < 55 and not der and y0 > y1_enunciado + 25:
            break
        if x0 < 250:
            izq.append((y0, y1))
        else:
            der.append((y0, y1))
    return len(izq) >= 2 and len(der) >= 2


def es_inicio_pregunta_numerada(texto):
    return bool(re.match(r"^\s*\d{1,4}[.)-]+\s+", texto))


def es_limite_pregunta_relacion(texto):
    return (
        es_pregunta_relacion(texto)
        or es_inicio_pregunta_numerada(texto)
        or texto.startswith("¿")
        or "¿" in texto
        or "?" in texto
        or bool(re.match(r"^(?:QUÉ|QUE|CUÁL|CUAL|QUIÉN|QUIEN|CÓMO|COMO|CUÁNDO|CUANDO|POR QUÉ)\b", texto, re.IGNORECASE))
        or texto.endswith(("?", ":"))
        or bool(re.match(r"^(?:COMPLETE|INDIQUE|CALCULE|DETERMINE|ESCRIBA|PARA LA FUNCI[ÓO]N|TEMA:|SE PROGRAMA)\b", texto, re.IGNORECASE))
    )


def tiene_columnas_relacion_al_inicio(bloques, page):
    inicio = []
    for bloque in bloques:
        x0, y0, x1, y1, texto, _, tipo = bloque
        texto = limpiar_texto(texto)
        if (
            tipo != 0
            or not texto
            or y0 > 200
            or es_metadato_pagina(texto, x0, page.rect.width)
            or es_residuo_pie_pagina(texto, x0, y0, page.rect.height)
        ):
            continue
        if y0 <= 260 and es_opcion_emparejamiento(texto):
            return True
        inicio.append(bloque)

    izquierda = [bloque for bloque in inicio if bloque[0] < 250]
    derecha = [bloque for bloque in inicio if bloque[0] >= 250]
    return any(
        abs((izq[1] + izq[3]) / 2 - (der[1] + der[3]) / 2) <= 45
        for izq in izquierda
        for der in derecha
    )


def procesar_pdf(ruta_pdf):
    doc = fitz.open(ruta_pdf)
    nombre_archivo = os.path.splitext(os.path.basename(ruta_pdf))[0]
    id_banco = re.sub(r'[^a-z0-9]+', '-', nombre_archivo.lower()).strip('-')
    preguntas = []
    pregunta_actual = None
    imagenes_por_pagina = {}

    for page in doc:
        bloques = page.get_text("blocks")
        bloques.sort(key=lambda b: (round(b[1], 1), round(b[0], 1)))
        numero_pagina_actual = page.number
        imagenes_pagina = imagenes_por_pagina.get(page.number)
        cajas_marcadores = None
        pixmap_marcadores = None

        if (
            pregunta_actual
            and pregunta_actual["tipo"] == "relacionar"
            and pregunta_actual["_page_pregunta"].number != page.number
            and not tiene_columnas_relacion_al_inicio(bloques, page)
        ):
            preparar_pregunta_relacion(pregunta_actual)
            cerrar_pregunta(pregunta_actual, preguntas, id_banco)
            pregunta_actual = None

        for idx_b, b in enumerate(bloques):
            x0, y0, x1, y1, texto, _, tipo = b
            if tipo != 0:
                continue
            texto_limpio = limpiar_texto(texto)
            if not texto_limpio or texto_limpio.lower() in ["seleccione una:", "seleccione una o más de una:"]:
                continue
            if es_metadato_pagina(texto_limpio, x0, page.rect.width):
                continue
            if es_residuo_pie_pagina(texto_limpio, x0, y0, page.rect.height):
                continue

            if 45 <= x0 <= 72 and texto_limpio in ["☐", "☑", "✓", "✔", "○", "◉", "●", "O", "Oa.", "Od.", "C.", "d."]:
                continue

            if (
                pregunta_actual
                and pregunta_actual["tipo"] != "relacionar"
                and not pregunta_actual["opciones"]
                and x0 < 55
                and not es_inicio_pregunta_numerada(texto_limpio)
                and not es_pregunta_relacion(texto_limpio)
                and not detectar_dos_columnas_debajo(bloques, idx_b, y1, page)
            ):
                pregunta_actual["pregunta"] = limpiar_texto(f"{pregunta_actual['pregunta']} {texto_limpio}")
                pregunta_actual["_page_pregunta"] = page
                pregunta_actual["_y_fin_pregunta"] = y1
                continue

            if (
                pregunta_actual
                and pregunta_actual["tipo"] == "relacionar"
                and x0 < 55
                and not es_limite_pregunta_relacion(texto_limpio)
            ):
                agregar_bloque_relacion(pregunta_actual, page, b)
                continue

            pagina_ultima_opcion = (
                pregunta_actual.get("_ultima_opcion_pagina")
                if pregunta_actual and pregunta_actual["tipo"] != "relacionar"
                else None
            )
            y_fin_ultima_opcion = (
                pregunta_actual.get("_ultima_opcion_y1")
                if pregunta_actual and pregunta_actual["tipo"] != "relacionar"
                else None
            )
            if (
                pregunta_actual
                and pregunta_actual["tipo"] != "relacionar"
                and pregunta_actual["opciones"]
                and isinstance(pagina_ultima_opcion, int)
                and isinstance(y_fin_ultima_opcion, (int, float))
                and isinstance(numero_pagina_actual, int)
                and isinstance(x0, (int, float))
                and isinstance(y0, (int, float))
                and pagina_ultima_opcion < numero_pagina_actual
                and x0 >= 55
                and y0 <= 120
                and y_fin_ultima_opcion
                >= doc[pagina_ultima_opcion].rect.height - 120
            ):
                if imagenes_pagina is None:
                    imagenes_pagina = page.get_image_info(xrefs=True)
                    imagenes_por_pagina[page.number] = imagenes_pagina
                if cajas_marcadores is None:
                    cajas_marcadores = cajas_marcadores_opciones(page, imagenes_pagina)
                if cajas_marcadores and not bloque_tiene_marcador_opcion(b, cajas_marcadores):
                    opciones = pregunta_actual["opciones"]
                    opciones[-1] = limpiar_texto(f"{opciones[-1]} {texto_limpio}")
                    pregunta_actual["_ultima_opcion_pagina"] = page.number
                    pregunta_actual["_ultima_opcion_y1"] = y1
                    continue

            # Nuevo enunciado de pregunta (margen izquierdo)
            if x0 < 55:
                if pregunta_actual and pregunta_actual["tipo"] == "relacionar":
                    preparar_pregunta_relacion(pregunta_actual)

                cerrar_pregunta(pregunta_actual, preguntas, id_banco)

                es_relacion = es_pregunta_relacion(texto_limpio) or detectar_dos_columnas_debajo(bloques, idx_b, y1, page)
                pregunta_actual = {
                    "tipo": "relacionar" if es_relacion else "unica",
                    "pregunta": texto_limpio,
                    "imagen": None,
                    "opciones": [],
                    "correctas": [0],
                    "_scores": [],
                    "_y_inicio_pregunta": y1,
                    "_y_fin_pregunta": y1,
                    "_page_inicio_pregunta": page,
                    "_page_pregunta": page,
                    "_ultima_opcion_pagina": None,
                    "_ultima_opcion_y1": None,
                    "_bloques_relacion_por_pagina": {}
                }
            elif pregunta_actual is not None:
                if pregunta_actual["tipo"] == "relacionar":
                    agregar_bloque_relacion(pregunta_actual, page, b)
                else:
                    if len(pregunta_actual["opciones"]) == 0:
                        numero_pagina_inicio = pregunta_actual["_page_inicio_pregunta"].number
                        if isinstance(numero_pagina_inicio, int) and isinstance(numero_pagina_actual, int):
                            for numero_pagina in range(numero_pagina_inicio, numero_pagina_actual + 1):
                                pagina_imagen = doc[numero_pagina]
                                imagenes = imagenes_por_pagina.get(numero_pagina)
                                if imagenes is None:
                                    imagenes = pagina_imagen.get_image_info(xrefs=True)
                                    imagenes_por_pagina[numero_pagina] = imagenes
                                y_inicio = (
                                    pregunta_actual["_y_inicio_pregunta"]
                                    if numero_pagina == numero_pagina_inicio
                                    else 0
                                )
                                y_fin = y0 if numero_pagina == numero_pagina_actual else pagina_imagen.rect.height
                                pregunta_actual["imagen"] = extraer_imagen_entre(
                                    pagina_imagen,
                                    y_inicio,
                                    y_fin,
                                    id_banco,
                                    len(preguntas) + 1,
                                    imagenes,
                                )
                                if pregunta_actual["imagen"]:
                                    break

                    if pixmap_marcadores is None:
                        pixmap_marcadores = page.get_pixmap(dpi=150, colorspace=fitz.csGRAY, alpha=False)

                    m_simbolo = re.match(r"^([☐☑✓✔○◉●])\s*(.+)$", texto_limpio)
                    if m_simbolo:
                        simbolo_txt, texto_opcion = m_simbolo.groups()
                        oscuros = 9999 if simbolo_txt in ["☑", "✓", "✔", "◉", "●"] else 0
                    else:
                        texto_opcion = texto_limpio
                        oscuros = analizar_marcador(page, y0, y1, x0, pixmap_marcadores)

                    pregunta_actual["opciones"].append(texto_opcion)
                    pregunta_actual["_scores"].append(oscuros)
                    pregunta_actual["_ultima_opcion_pagina"] = page.number
                    pregunta_actual["_ultima_opcion_y1"] = y1

    if pregunta_actual:
        if pregunta_actual["tipo"] == "relacionar":
            preparar_pregunta_relacion(pregunta_actual)
        cerrar_pregunta(pregunta_actual, preguntas, id_banco)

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


def main():
    os.makedirs(CARPETA_PDFS, exist_ok=True)
    os.makedirs(CARPETA_IMAGENES, exist_ok=True)
    os.makedirs(os.path.dirname(ARCHIVO_MAESTRO_WEB), exist_ok=True)

    rutas_pdfs = []
    for raiz, _, archivos in os.walk(CARPETA_PDFS):
        rutas_pdfs.extend(
            os.path.join(raiz, archivo)
            for archivo in sorted(archivos)
            if archivo.lower().endswith(".pdf")
        )

    if not rutas_pdfs:
        raise SystemExit(f"No se encontraron PDF en {CARPETA_PDFS}; no se modificó {ARCHIVO_MAESTRO_WEB}.")

    todos_los_bancos = []
    for ruta_pdf in rutas_pdfs:
        banco = procesar_pdf(ruta_pdf)
        if not banco["preguntas"]:
            raise SystemExit(f"El PDF no produjo preguntas: {ruta_pdf}; no se modificó {ARCHIVO_MAESTRO_WEB}.")
        todos_los_bancos.append(banco)
        print(f"✔ [{banco['categoria']} | {banco['semestre']}] {banco['titulo']} ({len(banco['preguntas'])} preg.)")

    todos_los_bancos.sort(key=lambda x: (x["orden"], x["titulo"]))
    ruta_temporal = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            encoding="utf-8",
            dir=os.path.dirname(ARCHIVO_MAESTRO_WEB),
            prefix=".bancos-",
            suffix=".tmp",
            delete=False
        ) as archivo:
            ruta_temporal = archivo.name
            json.dump(todos_los_bancos, archivo, ensure_ascii=False, indent=2)
        os.replace(ruta_temporal, ARCHIVO_MAESTRO_WEB)
    finally:
        if ruta_temporal and os.path.exists(ruta_temporal):
            os.remove(ruta_temporal)

    print(f"\n🚀 ¡Listo! {len(todos_los_bancos)} simuladores sincronizados en {ARCHIVO_MAESTRO_WEB}")


if __name__ == "__main__":
    main()
