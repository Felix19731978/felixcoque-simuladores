import io
import json
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

import pymupdf

import convertidor


class ConvertidorPageBreakTests(unittest.TestCase):
    def test_main_replaces_master_json_only_after_a_complete_write(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_dir = root / "pdfs"
            pdf_dir.mkdir()
            (pdf_dir / "banco.pdf").touch()
            image_dir = root / "images"
            output_path = root / "bancos.json"
            output_path.write_text('[{"previous": true}]', encoding="utf-8")
            bank = {
                "id": "banco",
                "orden": 1,
                "titulo": "BANCO",
                "subtitulo": "1.º SEMESTRE",
                "categoria": "UNEMI",
                "semestre": "1.º Semestre",
                "preguntas": [{"pregunta": "Pregunta de prueba"}],
            }

            with (
                patch.object(convertidor, "CARPETA_PDFS", str(pdf_dir)),
                patch.object(convertidor, "CARPETA_IMAGENES", str(image_dir)),
                patch.object(convertidor, "ARCHIVO_MAESTRO_WEB", str(output_path)),
                patch.object(convertidor, "procesar_pdf", return_value=bank),
            ):
                with patch.object(convertidor.json, "dump", side_effect=TypeError("fallo de serialización")):
                    with redirect_stdout(io.StringIO()), self.assertRaises(TypeError):
                        convertidor.main()

                self.assertEqual(json.loads(output_path.read_text(encoding="utf-8")), [{"previous": True}])
                self.assertEqual(list(root.glob(".bancos-*.tmp")), [])

                replace_impl = convertidor.os.replace
                with patch.object(convertidor.os, "replace", wraps=replace_impl) as replace_json:
                    with redirect_stdout(io.StringIO()):
                        convertidor.main()

            replace_json.assert_called_once()
            self.assertEqual(json.loads(output_path.read_text(encoding="utf-8")), [bank])
            self.assertEqual(list(root.glob(".bancos-*.tmp")), [])

    def test_only_matching_instructions_are_classified_as_relation_questions(self):
        self.assertTrue(convertidor.es_pregunta_relacion("Relacione las columnas"))
        self.assertTrue(convertidor.es_pregunta_relacion("26. Empareje según corresponda"))
        self.assertTrue(convertidor.es_pregunta_relacion("Empareja cada tipo de proyecto con su descripción"))
        self.assertTrue(convertidor.es_pregunta_relacion("Una según corresponda"))
        self.assertTrue(convertidor.es_pregunta_relacion("Seleccione según corresponda a cada definición"))
        self.assertTrue(convertidor.es_pregunta_relacion("Selecciona según corresponda a cada definición"))
        self.assertFalse(convertidor.es_pregunta_relacion("¿Qué tipo de relaciones pueden establecerse entre actores?"))
        self.assertFalse(convertidor.es_pregunta_relacion("En el modelo relacional, ¿cómo se representan las entidades?"))
        self.assertTrue(convertidor.es_limite_pregunta_relacion("El campo protocolo del encabezado IPv4 sirve para:"))
        self.assertTrue(convertidor.es_limite_pregunta_relacion("Método de Simpson: ¿Cuál es la condición?"))
        self.assertTrue(convertidor.es_limite_pregunta_relacion("Para la función f(x), calcule el error absoluto."))

    def test_extracts_green_connector_relationships_between_text_columns(self):
        document = pymupdf.open()
        page = document.new_page(width=600, height=300)
        page.insert_text((100, 100), "Definición extensa uno")
        page.insert_text((100, 180), "Definición extensa dos")
        page.insert_text((365, 100), "Opción derecha uno")
        page.insert_text((365, 180), "Opción derecha dos")
        page.draw_line((230, 96), (360, 176), color=(0, 0.8, 0), width=2)
        page.draw_line((230, 176), (360, 96), color=(0, 0.8, 0), width=2)

        relacion = convertidor.extraer_relacion_columnas(page, 0, 300, page.get_text("blocks"))
        document.close()

        self.assertIsNotNone(relacion)
        self.assertEqual(relacion["pares"], {0: 1, 1: 0})

    def test_cached_marker_pixmap_matches_clipped_marker_analysis(self):
        document = pymupdf.open()
        page = document.new_page(width=600, height=300)
        page.draw_circle((61, 110), 5, color=(0, 0, 0), width=0.8)
        page.draw_circle((61, 110), 2, color=(0, 0, 0), fill=(0, 0, 0))
        page.draw_circle((61, 145), 5, color=(0, 0, 0), width=0.8)
        pixmap = page.get_pixmap(colorspace=pymupdf.csGRAY, alpha=False)

        clipped_score = convertidor.analizar_marcador(page, 100, 120, 73)
        cached_score = convertidor.analizar_marcador(page, 100, 120, 73, pixmap)
        unmarked_clipped_score = convertidor.analizar_marcador(page, 135, 155, 73)
        unmarked_cached_score = convertidor.analizar_marcador(page, 135, 155, 73, pixmap)
        document.close()

        self.assertEqual(cached_score, clipped_score)
        self.assertEqual(unmarked_cached_score, unmarked_clipped_score)

    def test_closes_completed_relation_before_a_new_page_question(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "relacion-seguida-de-pregunta.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page(width=600, height=300)
                page.insert_text((34, 50), "Relacione las columnas")
                page.insert_text((100, 100), "Definición extensa uno")
                page.insert_text((100, 180), "Definición extensa dos")
                page.insert_text((365, 100), "Opción derecha uno")
                page.insert_text((365, 180), "Opción derecha dos")
                page.draw_line((230, 96), (360, 176), color=(0, 0.8, 0), width=2)
                page.draw_line((230, 176), (360, 96), color=(0, 0.8, 0), width=2)

                page = document.new_page(width=600, height=300)
                page.insert_text((34, 50), "Calcule la respuesta del problema:")
                page.insert_text((73, 100), "Respuesta uno")
                page.insert_text((73, 125), "Respuesta dos")
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 2)
        relation, question = bank["preguntas"]
        self.assertEqual(relation["tipo"], "relacionar")
        self.assertEqual(relation["relacion"]["pares"], {0: 1, 1: 0})
        self.assertEqual(question["pregunta"], "Calcule la respuesta del problema:")
        self.assertEqual(question["opciones"], ["Respuesta uno", "Respuesta dos"])

    def test_combines_relationship_rows_that_continue_on_the_next_page(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "relacion-continua.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page(width=600, height=400)
                page.insert_text((34, 50), "Relacione las columnas")
                page.insert_text((150, 100), "Elemento uno")
                page.insert_text((365, 100), "Opción uno")
                page.draw_line((205, 96), (360, 96), color=(0, 0.8, 0), width=2)

                page = document.new_page(width=600, height=400)
                page.insert_text((150, 100), "Elemento dos")
                page.insert_text((150, 180), "Elemento tres")
                page.insert_text((365, 100), "Opción dos")
                page.insert_text((365, 180), "Opción tres")
                page.draw_line((205, 96), (360, 176), color=(0, 0.8, 0), width=2)
                page.draw_line((205, 176), (360, 96), color=(0, 0.8, 0), width=2)
                page.insert_text((34, 250), "¿Cuál es la siguiente pregunta?")
                page.insert_text((73, 280), "Respuesta uno")
                page.insert_text((73, 305), "Respuesta dos")
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 2)
        relation, question = bank["preguntas"]
        self.assertEqual(relation["tipo"], "relacionar")
        self.assertEqual(relation["relacion"]["izquierda"], ["Elemento uno", "Elemento dos", "Elemento tres"])
        self.assertEqual(relation["relacion"]["pares"], {0: 0, 1: 2, 2: 1})
        self.assertEqual(question["opciones"], ["Respuesta uno", "Respuesta dos"])

    def test_recognizes_matching_choices_at_the_top_of_a_continuation_page(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "opciones-emparejamiento-continuadas.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page(width=600, height=400)
                page.insert_text((34, 50), "Empareja los documentos con su propósito")

                page = document.new_page(width=600, height=400)
                page.insert_text((73, 100), "A1, B2, C3")
                page.insert_text((73, 125), "A3, B1, C2")
                page.draw_circle((61, 95), 5, color=(0, 0, 0), width=0.8)
                page.draw_circle((61, 95), 2, color=(0, 0, 0), fill=(0, 0, 0))
                page.draw_circle((61, 120), 5, color=(0, 0, 0), width=0.8)
                page.insert_text((34, 180), "¿Cuál es la siguiente pregunta?")
                page.insert_text((73, 210), "Respuesta uno")
                page.insert_text((73, 235), "Respuesta dos")
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 2)
        relation_choice, question = bank["preguntas"]
        self.assertEqual(relation_choice["tipo"], "unica")
        self.assertEqual(relation_choice["opciones"], ["A1, B2, C3", "A3, B1, C2"])
        self.assertEqual(relation_choice["correctas"], [0])
        self.assertEqual(question["opciones"], ["Respuesta uno", "Respuesta dos"])

    def test_uses_marked_matching_sequence_when_columns_are_not_extractable(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "relacion-con-opciones.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page()
                page.insert_text((34, 50), "Relacione la característica según corresponda")
                page.insert_text((34, 80), "A Componentes 1 Para mejor legibilidad")
                page.insert_text((73, 130), "A2 - B3 - C1")
                page.insert_text((73, 155), "A1 - B3 - C2")
                page.draw_circle((61, 125), 5, color=(0, 0, 0), width=0.8)
                page.draw_circle((61, 125), 2, color=(0, 0, 0), fill=(0, 0, 0))
                page.draw_circle((61, 150), 5, color=(0, 0, 0), width=0.8)
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 1)
        question = bank["preguntas"][0]
        self.assertEqual(question["tipo"], "unica")
        self.assertEqual(question["opciones"], ["A2 - B3 - C1", "A1 - B3 - C2"])
        self.assertEqual(question["correctas"], [0])

    def test_joins_prompt_blocks_but_keeps_numbered_questions_separate(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "preguntas-con-enunciado-dividido.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page()
                page.insert_text((34, 50), "Using the Mealy model, select the correct diagram:")
                page.insert_text((34, 80), "Draw a state machine that detects the sequence 0 0 1.")
                page.insert_text((73, 120), "Option A")
                page.insert_text((73, 143), "Option B")
                page.insert_text((34, 180), "3. What is the next question?")
                page.insert_text((73, 220), "Choice 1")
                page.insert_text((73, 243), "Choice 2")
                document.save(pdf_path)
                document.close()

                bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 2)
        first, second = bank["preguntas"]
        self.assertEqual(first["pregunta"], "Using the Mealy model, select the correct diagram: Draw a state machine that detects the sequence 0 0 1.")
        self.assertEqual(first["opciones"], ["Option A", "Option B"])
        self.assertEqual(second["pregunta"], "3. What is the next question?")
        self.assertEqual(second["opciones"], ["Choice 1", "Choice 2"])

    def test_keeps_questions_and_options_across_page_metadata(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "preguntas-partidas.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page()
                page.insert_text((34, 755), "What is the first question?")
                page.insert_text((73, 777), "Option A")
                page.insert_text((24, 818), "https://www.daypo.com/crear.html#1227110 1/4")

                page = document.new_page()
                page.insert_textbox(pymupdf.Rect(24, 12, 370, 40), "26/11/26, 23:26\nCrear Test")
                page.insert_text((73, 48), "Option B")
                page.insert_text((73, 71), "Option C")
                page.insert_text((73, 94), "Option D")
                page.insert_text((550, 818), "2/4")

                page = document.new_page()
                page.insert_text((34, 755), "A second question continues")
                page.insert_text((137, 813), "É")
                page.insert_text((24, 818), "https://www.daypo.com/crear.html#1227110 3/4")

                page = document.new_page()
                page.insert_textbox(pymupdf.Rect(24, 12, 370, 40), "26/11/26, 23:26\nCrear Test")
                page.insert_text((34, 48), "on the following page?")
                page.insert_text((73, 71), "Choice 1")
                page.insert_text((73, 94), "Choice 2")
                page.insert_text((73, 117), "Choice 3")
                page.insert_text((73, 140), "Choice 4")
                document.save(pdf_path)
                document.close()

                bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(len(bank["preguntas"]), 2)
        first, second = bank["preguntas"]
        self.assertEqual(first["pregunta"], "What is the first question?")
        self.assertEqual(first["opciones"], ["Option A", "Option B", "Option C", "Option D"])
        self.assertEqual(second["pregunta"], "A second question continues on the following page?")
        self.assertEqual(second["opciones"], ["Choice 1", "Choice 2", "Choice 3", "Choice 4"])

    def test_extracts_question_image_from_the_page_with_its_options(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "imagen-en-pagina-siguiente.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page(width=600, height=400)
                page.insert_text((34, 350), "Which image belongs to this question?")

                page = document.new_page(width=600, height=400)
                image = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 20, 10), 0)
                image.clear_with(240)
                page.insert_image(
                    pymupdf.Rect(100, 30, 300, 120),
                    stream=image.tobytes("png"),
                )
                page.insert_text((73, 160), "Option A")
                page.insert_text((73, 185), "Option B")
                page.insert_text((34, 220), "Which question follows?")
                page.insert_text((73, 250), "Answer A")
                page.insert_text((73, 275), "Answer B")
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
                first = bank["preguntas"][0]
                image_saved = (image_dir / Path(first["imagen"]).name).is_file()
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        self.assertEqual(first["opciones"], ["Option A", "Option B"])
        self.assertIsNotNone(first["imagen"])
        self.assertTrue(image_saved)

    def test_joins_an_option_continuation_without_counting_it_as_a_new_choice(self):
        with tempfile.TemporaryDirectory() as directorio:
            root = Path(directorio)
            pdf_path = root / "opcion-continua-en-pagina-siguiente.pdf"
            image_dir = root / "images"
            image_dir.mkdir()
            old_image_dir = convertidor.CARPETA_IMAGENES
            convertidor.CARPETA_IMAGENES = str(image_dir)

            try:
                document = pymupdf.open()
                page = document.new_page(width=600, height=400)
                page.insert_text((34, 50), "Choose the correct description:")
                page.draw_circle((61, 343), 5, color=(0, 0, 0), width=0.8)
                page.insert_text((73, 350), "A long option begins at the bottom")

                page = document.new_page(width=600, height=400)
                page.insert_text((73, 40), "and continues at the top of the next page")
                page.draw_circle((61, 85), 5, color=(0, 0, 0), width=0.8)
                page.insert_text((73, 97), "A separate option")
                page.insert_text((34, 130), "Which question follows?")
                page.draw_circle((61, 155), 5, color=(0, 0, 0), width=0.8)
                page.insert_text((73, 160), "Answer A")
                page.draw_circle((61, 180), 5, color=(0, 0, 0), width=0.8)
                page.insert_text((73, 185), "Answer B")
                document.save(pdf_path)
                document.close()

                with redirect_stdout(io.StringIO()):
                    bank = convertidor.procesar_pdf(str(pdf_path))
            finally:
                convertidor.CARPETA_IMAGENES = old_image_dir

        first, second = bank["preguntas"]
        self.assertEqual(first["opciones"], [
            "A long option begins at the bottom and continues at the top of the next page",
            "A separate option",
        ])
        self.assertEqual(second["pregunta"], "Which question follows?")
        self.assertEqual(second["opciones"], ["Answer A", "Answer B"])


if __name__ == "__main__":
    unittest.main()
