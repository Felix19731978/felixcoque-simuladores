import os
import re
import json
import unicodedata
import fitz  # PyMuPDF

PDF_DIR = "pdfs"
OUTPUT_JSON = "src/data/bancos.json"
IMAGES_BASE_DIR = "public/images"

# Metadatos oficiales de Daypo: (fecha_creacion, vistas_iniciales, preguntas_esperadas)
METADATA_DAYPO = {
    "practicas-laborales-i-cofe": ("2026-11-15", 12, 5),
    "inteligencia-artificial-cofe": ("2026-10-06", 72, 160),
    "computacion-forense-cofe": ("2026-10-05", 54, 85),
    "deontologia-cofe": ("2026-10-04", 49, 113),
    "auditoria-ti-cofe": ("2026-10-03", 32, 84),
    "escalabilidad-de-redes-cofe": ("2026-07-15", 358, 73),
    "emprendimiento-e-innovacion-cofe": ("2026-02-24", 138, 145),
    "practicas-de-servicio-comunitario-cofe": ("2025-12-16", 375, 46),
    "administracion-y-organizacion-empresarial-cofe": ("2025-12-16", 266, 181),
    "gestion-de-proyectos-informaticos-cofe": ("2025-12-16", 204, 176),
    "inteligencia-de-negocios-cofe": ("2025-12-16", 249, 23),
    "seguridad-informatica-cofe": ("2025-12-16", 348, 56),
    "desarrollo-de-aplicaciones-web-cofe": ("2025-07-23", 730, 287),
    "mineria-de-datos-cofe": ("2025-07-23", 633, 145),
    "tecnologias-de-conmutacion-y-enrutamiento-cofe": ("2025-07-23", 936, 81),
    "ingenieria-de-software-ii-cofe": ("2025-07-23", 941, 392),
    "diseno-de-investigacion-cofe": ("2025-07-23", 376, 140),
    "liderazgo-cofe": ("2025-07-23", 228, 86),
    "ofimatica-cofe": ("2025-02-05", 159, 90),
    "gestion-de-bases-de-datos-cofe": ("2024-12-17", 590, 118),
    "interfaces-y-multimedias-cofe": ("2024-12-13", 595, 255),
    "ingenieria-de-sofware-i-cofe": ("2024-12-12", 701, 336),
    "ingenieria-de-software-i-cofe": ("2024-12-12", 701, 336),
    "tecnologia-para-la-web-cofe": ("2024-12-11", 786, 151),
    "redes-de-computadoras-cofe": ("2024-12-05", 798, 276),
    "administracion-de-sistemas-operativos-cofe": ("2024-12-04", 469, 69),
    "sistemas-de-bases-de-datos-cofe": ("2024-11-18", 890, 440),
    "interaccion-humano-computador-cofe": ("2024-11-06", 848, 256),
    "metodos-numericos-cofe": ("2024-08-06", 1201, 161),
    "comunicacion-de-datos-cofe": ("2024-08-06", 780, 296),
    "sistemas-operativos-cofe": ("2024-08-06", 974, 196),
    "realidad-nacional-y-geopolitica-cofe": ("2024-07-30", 1192, 213),
    "estructura-de-datos-cofe": ("2024-07-09", 1947, 100),
    "sistemas-digitales-cofe": ("2024-06-26", 1172, 110),
    "ecuaciones-diferenciales-cofe": ("2024-06-25", 601, 140),
    "apreciacion-del-arte-y-cultura-cofe": ("2024-06-23", 335, 130),
    "metodos-y-tecnicas-de-investigacion-cofe": ("2024-05-10", 617, 280),
    "arquitectura-del-computador-cofe": ("2024-04-17", 642, 120),
    "matematicas-discretas-cofe": ("2024-01-18", 269, 41),
    "probabilidad-y-estadistica-cofe": ("2024-01-18", 662, 32),
    "electricidad-y-magnetismo-cofe": ("2024-01-15", 1167, 84),
    "programacion-orientada-a-objetos-cofe": ("2024-01-14", 706, 32),
    "epistemologia-cofe": ("2024-01-12", 2210, 61),
    "propedeutico-unidades-3-4-cofe": ("2023-01-04", 1290, 79),
    "inspectora-cartilla-de-genero-cofe": ("2022-03-26", 577, 25),
    "inspeccion-cartilla-de-genero-cofe": ("2022-03-26", 577, 25),
    "cartilla-de-genero-cofe": ("2022-03-26", 577, 25),
    "disciplina-militar-cofe": ("2022-03-26", 227, 26),
    "compras-publicas-cofe": ("2022-03-25", 197, 45),
    "historia-militar-del-ecuador-y-el-mundo-cofe": ("2022-03-24", 796, 40),
    "sistema-integrado-de-seguridad-cofe": ("2022-03-24", 307, 48),
    "codigo-organico-integral-penal-coip-cofe": ("2022-03-14", 842, 40),
    "derecho-a-las-operaciones-militares-cofe": ("2022-03-14", 307, 37),
    "leyes-de-transito-cofe": ("2022-03-13", 357, 60),
    "leyes-de-transito-test-para-motociclistas-cofe": ("2021-08-31", 232, 75),
    "seminario-compras-publicas-cofe": ("2021-08-25", 3717, 104),
    "historia-militar-cam-xxiii-cofe": ("2019-11-28", 763, 101),
    "liderazgo-cam-xxiii-cofe": ("2019-11-15", 597, 110),
    "samtc-cam-xxiii-cofe": ("2019-11-13", 658, 100),
    "plt-cam-xxiii-cofe": ("2019-11-12", 1085, 100),
    "historia-militar-cam-xxii-cofe": ("2019-05-31", 2679, 250),
    "liderazgo-militar-cam-xxii-cofe": ("2019-05-20", 2858, 250),
    "plt-cam-xxii-cofe": ("2019-05-16", 4673, 250),
    "samtc-cam-xxii-cofe": ("2019-05-14", 1971, 250),
    "banco-de-preguntas-de-subm-sgos-cofe": ("2019-04-12", 215, 300),
    "samtc-cam-xxi-cofe": ("2017-12-27", 2888, 296),
    "historia-cam-xxi-cofe": ("2017-12-27", 3519, 300),
    "liderazgo-cam-xxi-cofe": ("2017-12-26", 6737, 300),
    "plt-cam-xxi-cofe": ("2017-12-26", 7352, 300),
}

def slugify(text):
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("utf-8")
    return re.sub(r"[^a-zA-Z0-9]+", "-", text.lower()).strip("-")

def buscar_metadata(sim_id):
    # Busca coincidencia exacta o quitando prefijos numéricos como "4-samtc-cam-xxiii-cofe" -> "samtc-cam-xxiii-cofe"
    sin_prefijo = re.sub(r"^\d+-", "", sim_id)
    for clave in (sim_id, sin_prefijo):
        if clave in METADATA_DAYPO:
            return METADATA_DAYPO[clave]
    for k, v in METADATA_DAYPO.items():
        if k in sim_id or sim_id in k:
            return v
    return ("2026-12-01", 0, None)

def limpiar_titulo_carpeta(nombre):
    return re.sub(r"^\d+_", "", nombre).replace("_", " ").strip()

def rect_intersecta(r1, r2, margen=2):
    return not (
        r1.x1 < r2.x0 + margen or
        r1.x0 > r2.x1 - margen or
        r1.y1 < r2.y0 + margen or
        r1.y0 > r2.y1 - margen
    )

def es_opcion_marcada(page, y_top):
    clip = fitz.Rect(50, y_top - 1, 69, y_top + 15)
    pix = page.get_pixmap(clip=clip, dpi=150, colorspace=fitz.csGRAY)
    samples = pix.samples
    if not samples:
        return False
    oscuros = sum(1 for b in samples if b < 130)
    ratio = oscuros / len(samples)
    return ratio > 0.17

def limpiar_espacios_ocr(texto):
    return re.sub(r"\s+", " ", texto).strip()

def parece_enunciado_pregunta(texto):
    if texto.startswith("¿") or texto.endswith("?") or texto.endswith(":"):
        return True
    patrones_inicio = (
        r"^(Determine|Determinar|Encuentre|Encontrar|Calcule|Calcular|Señale|Identifique|"
        r"Seleccione|Utilizando|De acuerdo|Según|En el siguiente|Del siguiente|En una|En un|"
        r"Sobre un|Un |Una |Dos |La |El |Los |Las |Qué |Cuál |Cuáles |Cómo |Por qué |Suponiendo|Que suceder)"
    )
    return bool(re.match(patrones_inicio, texto, re.IGNORECASE))

def extraer_pdf(ruta_pdf, categoria, subcategoria):
    doc = fitz.open(ruta_pdf)
    nombre_archivo = os.path.splitext(os.path.basename(ruta_pdf))[0]
    sim_id = slugify(nombre_archivo)
    img_dir = os.path.join(IMAGES_BASE_DIR, sim_id)
    os.makedirs(img_dir, exist_ok=True)

    elementos = []

    for num_pag, page in enumerate(doc):
        y_offset = num_pag * 10000
        alto_pag = page.rect.height

        rects_imagenes = []
        for img_info in page.get_images(full=True):
            xref = img_info[0]
            for r in page.get_image_rects(xref):
                if r.width > 45 and r.height > 30:
                    rects_imagenes.append(r)
                    elementos.append(("imagen", y_offset + r.y0, page, r))

        for b in page.get_text("blocks"):
            if b[6] != 0:
                continue
            r_blk = fitz.Rect(b[0], b[1], b[2], b[3])
            texto_raw = b[4].strip()

            if r_blk.y0 < 22 or r_blk.y1 > alto_pag - 25:
                continue
            if "daypo.com" in texto_raw.lower() or texto_raw in ["Crear Test"]:
                continue
            if re.match(r"^\d{1,2}/\d{1,2}/\d{2,4},\s*\d{1,2}:\d{2}", texto_raw):
                continue
            if re.match(r"^\d+/\d+$", texto_raw):
                continue
            if any(rect_intersecta(r_blk, r_img) for r_img in rects_imagenes):
                continue

            texto = limpiar_espacios_ocr(texto_raw)
            if not texto:
                continue
            if 48 <= r_blk.x0 <= 69 and len(texto) <= 2:
                continue

            elementos.append(("bloque", y_offset + r_blk.y0, page, r_blk, texto))

    elementos.sort(key=lambda e: e[1])

    preguntas = []
    actual = None
    imagen_pendiente = None
    contador_img = 0

    for el in elementos:
        tipo = el[0]

        if tipo == "imagen":
            _, _, page, r_img = el
            contador_img += 1
            nombre_img = f"p{contador_img}.png"
            ruta_fs = os.path.join(img_dir, nombre_img)
            page.get_pixmap(clip=r_img, dpi=150).save(ruta_fs)
            ruta_web = f"/images/{sim_id}/{nombre_img}"

            if actual and len(actual["opciones"]) == 0:
                actual["imagen"] = ruta_web
            else:
                imagen_pendiente = ruta_web

        elif tipo == "bloque":
            _, _, page, r_blk, texto = el

            m = re.match(r"^([☐☑✓✔○◉●])\s*(.*)$", texto)
            simbolo = m.group(1) if m else ""
            texto_limpio = m.group(2).strip() if m else texto

            es_nueva_pregunta = (
                (r_blk.x0 < 52 and not simbolo) or
                (actual is not None and len(actual["opciones"]) >= 4 and not simbolo and parece_enunciado_pregunta(texto_limpio))
            )

            if es_nueva_pregunta or (actual is None and not simbolo and r_blk.x0 < 68):
                if actual and len(actual["opciones"]) >= 2:
                    if len(actual["correctas"]) > 1:
                        actual["tipo"] = "multiple"
                    if not actual["correctas"]:
                        actual["correctas"] = [0]
                    preguntas.append(actual)
                    actual = None

                if actual is None:
                    actual = {
                        "pregunta": texto_limpio,
                        "opciones": [],
                        "correctas": [],
                        "imagen": imagen_pendiente,
                        "tipo": "unica"
                    }
                    imagen_pendiente = None
                else:
                    actual["pregunta"] += " " + texto_limpio

            elif r_blk.x0 >= 68 or simbolo:
                if actual is None:
                    actual = {
                        "pregunta": "Observe la imagen y seleccione la respuesta correcta:",
                        "opciones": [],
                        "correctas": [],
                        "imagen": imagen_pendiente,
                        "tipo": "unica"
                    }
                    imagen_pendiente = None

                marcada = (simbolo in ["☑", "✓", "✔", "◉", "●"]) or es_opcion_marcada(page, r_blk.y0)
                actual["opciones"].append(texto_limpio)
                if marcada:
                    actual["correctas"].append(len(actual["opciones"]) - 1)

    if actual and len(actual["opciones"]) >= 2:
        if len(actual["correctas"]) > 1:
            actual["tipo"] = "multiple"
        if not actual["correctas"]:
            actual["correctas"] = [0]
        preguntas.append(actual)

    fecha, vistas, esperadas = buscar_metadata(sim_id)

    return {
        "id": sim_id,
        "titulo": nombre_archivo,
        "categoria": categoria,
        "subcategoria": subcategoria,
        "fechaCreacion": fecha,
        "vistas": vistas,
        "preguntasEsperadas": esperadas,
        "preguntas": preguntas
    }

def main():
    bancos = []
    desajustes = []

    for root, _, files in os.walk(PDF_DIR):
        for file in sorted(files):
            if not file.lower().endswith(".pdf"):
                continue
            ruta_pdf = os.path.join(root, file)
            partes = os.path.relpath(root, PDF_DIR).split(os.sep)
            categoria = partes[0] if len(partes) > 0 and partes[0] != "." else "GENERAL"
            subcategoria = limpiar_titulo_carpeta(partes[1]) if len(partes) > 1 else "General"

            banco = extraer_pdf(ruta_pdf, categoria, subcategoria)
            extraidas = len(banco["preguntas"])
            esperadas = banco["preguntasEsperadas"]

            estado = f"{extraidas}/{esperadas}" if esperadas else f"{extraidas}"
            print(f"[{categoria} / {subcategoria}] {file} -> {estado} preguntas | {banco['vistas']} vistas")

            if esperadas and extraidas != esperadas:
                desajustes.append((file, extraidas, esperadas))

            bancos.append(banco)

    with open(OUTPUT_JSON, "w", encoding="utf-8") as f:
        json.dump(bancos, f, ensure_ascii=False, indent=2)

    print(f"\n¡Listo! Se actualizaron {len(bancos)} simuladores en '{OUTPUT_JSON}'.")
    if desajustes:
        print("\n⚠️ Simuladores con diferencia frente a Daypo:")
        for nombre, ext, esp in desajustes:
            print(f"  - {nombre}: extraídas {ext} vs esperadas {esp}")
    else:
        print("✅ ¡100% de coincidencia exacta con los conteos de Daypo!")

if __name__ == "__main__":
    main()