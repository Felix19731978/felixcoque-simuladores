import json
import re

with open("src/data/bancos.json", "r", encoding="utf-8") as f:
    bancos = json.load(f)

# Patrones reales detectados en tu bancos.json
patron_pregunta_pegada = re.compile(
    r"(Seleccione una:|Determine |Determinar |Encuentre |Dos capacitores|Según el circuito|Dado el siguiente código|¿Qué hace el siguiente código\?|Resuelva el siguiente|En el siguiente circuito|El anterior cuadro|RESPUESTAS:)",
    re.IGNORECASE,
)
patron_ruido_pdf = re.compile(
    r"(página\s*\d+|universidad\s+estatal|unemi|facultad|carrera|asignatura|docente|período)",
    re.IGNORECASE,
)

total_bancos = len(bancos)
total_preguntas = 0
total_defectuosas = 0

with open("reporte_auditoria.txt", "w", encoding="utf-8") as out:
    out.write(f"AUDITORÍA DE BANCOS.JSON ({total_bancos} simuladores)\n")
    out.write("=" * 70 + "\n\n")

    for banco in bancos:
        preguntas = banco.get("preguntas", [])
        total_preguntas += len(preguntas)
        errores = []

        for i, p in enumerate(preguntas, start=1):
            enunciado = str(p.get("pregunta", "")).strip()
            opciones = p.get("opciones", [])
            tipo = p.get("tipo", "unica")
            imagen = p.get("imagen")
            correctas = p.get("correctas", [])

            # 1. Dos preguntas pegadas en el mismo enunciado (muy común en Ecuaciones Diferenciales)
            if "RESPUESTAS:" in enunciado or len(patron_pregunta_pegada.findall(enunciado)) > 1:
                errores.append(f"P{i}: DOS PREGUNTAS PEGADAS en enunciado -> '{enunciado[:75]}...'")

            # 2. Enunciado incompleto o solo dice 'Determinar' / 'Resuelva' sin imagen
            if enunciado.lower() in ["determinar", "resuelva", "sea", "complete"] and not imagen:
                errores.append(f"P{i}: ENUNCIADO VACÍO/INCOMPLETO ('{enunciado}') y sin imagen")

            # 3. Pregunta siguiente absorbida dentro de las opciones (muy común en Electricidad y POO)
            if tipo != "relacionar" and len(opciones) > 4:
                # Filtramos las que son 5 opciones reales vs las que tienen 8, 9, 13 o 24 opciones pegadas
                if len(opciones) >= 7 or any(patron_pregunta_pegada.search(str(op)) for op in opciones):
                    errores.append(f"P{i}: PREGUNTAS ABSORBIDAS EN OPCIONES ({len(opciones)} opciones, tipo='{tipo}')")
                else:
                    errores.append(f"P{i}: Tiene {len(opciones)} opciones (revisar si sobra 1)")

            # 4. Menos de 4 opciones (excluyendo Verdadero/Falso de 2 opciones y relacionar)
            if tipo != "relacionar" and len(opciones) < 4:
                es_vf = len(opciones) == 2 and any("verdadero" in str(o).lower() or "veradero" in str(o).lower() for o in opciones)
                if not es_vf:
                    errores.append(f"P{i}: SOLO {len(opciones)} OPCIONES -> {opciones}")

            # 5. Opciones que solo dicen "a.", "b.", "c.", "d." sin imagen asociada
            if all(re.match(r"^[a-dA-D]\.$", str(op).strip()) for op in opciones) and opciones and not imagen:
                errores.append(f"P{i}: Opciones son 'a., b., c., d.' pero NO tiene imagen")

            # 6. Posible encabezado o pie de página colado
            for idx_op, op in enumerate(opciones, start=1):
                if patron_ruido_pdf.search(str(op)) and len(str(op)) > 40:
                    errores.append(f"P{i} Op{idx_op}: Posible ruido PDF -> '{str(op)[:60]}'")

            # 7. Índices de respuesta fuera de rango
            if tipo != "relacionar" and any(c < 0 or c >= len(opciones) for c in correctas):
                errores.append(f"P{i}: Índice 'correctas' fuera de rango ({correctas} vs {len(opciones)} opciones)")

        if errores:
            total_defectuosas += len(errores)
            out.write(f"■ {banco['titulo']} (id: {banco['id']} | total: {len(preguntas)} preg.)\n")
            for e in errores:
                out.write(f"   - {e}\n")
            out.write("\n")

    out.write("=" * 70 + "\n")
    out.write(f"RESUMEN: {total_preguntas} preguntas totales | {total_defectuosas} hallazgos detectados.\n")

print(f"Listo. Se generó 'reporte_auditoria.txt' con {total_defectuosas} hallazgos en {total_bancos} simuladores.")