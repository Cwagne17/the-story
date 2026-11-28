import importlib.util
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET

spec = importlib.util.spec_from_file_location("import_scripture", Path(__file__).resolve().parents[2] / "scripts/import-scripture.py")
converter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(converter)


class ScriptureImportTests(unittest.TestCase):
    def test_rejects_duplicate_and_malformed_markers(self):
        for labels in (("1", "1"), ("2-1", "3"), ("x", "2")):
            with self.subTest(labels=labels), self.assertRaises(ValueError):
                paragraph = ET.fromstring(f'<para style="p"><verse number="{labels[0]}"/>One.<verse number="{labels[1]}"/>Two.</para>')
                converter.chapter_blocks("gen", [paragraph], 1)

    def test_preserves_numbered_styled_text_across_nested_verse_boundaries(self):
        paragraph = ET.fromstring('<para style="q1"><char style="wj"><verse number="1"/>One.<verse number="2"/>Two!<note style="f"><char style="ft">Variant</char></note></char></para>')
        result = converter.chapter_blocks("gen", [paragraph], 1)
        segments = result["blocks"][0]["segments"]
        self.assertEqual([item["verse"] for item in segments], ["1", "2"])
        self.assertEqual(segments[0]["parts"][0]["parts"], ["One."])
        self.assertEqual(segments[1]["parts"][0]["parts"], ["Two!"])
        self.assertEqual(segments[1]["parts"][1]["parts"][0]["kind"], "note")
