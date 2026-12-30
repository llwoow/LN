"""EMC curriculum integrity tests (structural only, not content certification)."""
from pathlib import Path
import json
import re
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "courses" / "electromagnetic-compatibility"
INDEX = runpy.run_path(str(ROOT / "scripts" / "build-reference-index.py"))
ASSIGN = INDEX["assignment"]


class EMCCourseIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.curriculum = json.loads((DIR / "curriculum.json").read_text(encoding="utf-8"))
        cls.course = ASSIGN(DIR / "manifest.js")
        cls.graph = ASSIGN(DIR / "knowledge-map.js")

    def test_textbook_outline_and_routes(self):
        self.assertEqual(len(self.curriculum["chapters"]), 10)
        self.assertEqual(len(self.curriculum["sections"]), 40)
        self.assertEqual(sum(len(section["subsections"]) for section in self.curriculum["sections"]), 107)
        self.assertEqual({s["id"] for s in self.course["sections"] if s.get("textbookSection")},
                         {s["id"] for s in self.curriculum["sections"]})
        ids = [s["id"] for s in self.course["sections"]]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(ids[ids.index("emc-4-5") + 1], "emc-4-review")
        self.assertEqual(ids[ids.index("emc-4-review") + 1], "emc-4-training")
        for entry in self.curriculum["sections"]:
            self.assertRegex(entry["number"], r"^\d{1,2}\.\d{1,2}$")
            section = next(s for s in self.course["sections"] if s["id"] == entry["id"])
            self.assertEqual(section["title"], entry["number"] + " " + entry["title"])
            self.assertEqual(section["group"], entry["group"])
            self.assertEqual(section["kind"], "html")
            self.assertEqual(section["textbookSection"], entry["number"])

    def test_lesson_files_have_no_repeated_course_references_and_keep_subsection_anchors(self):
        for entry in self.curriculum["sections"]:
            with self.subTest(section=entry["id"]):
                section = next(s for s in self.course["sections"] if s["id"] == entry["id"])
                payload = ASSIGN(ROOT / section["src"])
                content = payload["html"]
                self.assertNotIn('class="reading-reference"', content)
                regular_doc=INDEX["Document"](content).root
                for node in reversed(list(regular_doc.walk())):
                    if 'ln-source-reading' in node.attrs.get('class','').split() and node.parent is not None: node.parent.children.remove(node)
                regular=regular_doc.text()
                self.assertNotIn("印刷第", regular)
                self.assertNotIn("课件对应", regular)
                self.assertIn(entry["number"] + " " + entry["title"], content)
                for item in entry["subsections"]:
                    anchor = "part-" + item["number"].replace(".", "-")
                    self.assertIn('id="' + anchor + '"', content)
                    self.assertIn(item["number"] + " " + item["title"], content)

    def test_course_source_is_declared_once_in_course_metadata(self):
        self.assertEqual(self.course["reference"], "《电磁兼容原理及应用》及课程资料")

    def test_knowledge_map_only_links_real_reading_sections(self):
        ids = {s["id"] for s in self.course["sections"] if s.get("textbookSection")}
        ids.add("emc-9-review")
        nodes = self.graph["nodes"]
        self.assertEqual(len(nodes), len(ids))
        self.assertEqual({n["section"] for n in nodes}, ids)
        self.assertTrue(ids <= {s["id"] for s in self.course["sections"]})
        for link in self.graph["links"]:
            self.assertIn(link["from"], ids)
            self.assertIn(link["to"], ids)
            self.assertTrue(link["description"])

    def test_glossary_matches_actual_source_passages(self):
        glossary = json.loads((DIR / "glossary.json").read_text(encoding="utf-8"))
        self.assertTrue(glossary["lazy"])
        for entry in glossary["terms"]:
            with self.subTest(term=entry["id"]):
                section = next(s for s in self.course["sections"] if s["id"] == entry["section"])
                html = ASSIGN(ROOT / section["src"])["html"]
                self.assertIn(entry["match"], re.sub(r"<[^>]+>", "", html))

    def test_original_figures_are_captioned_and_indexed(self):
        ref = ASSIGN(ROOT / "generated/reference-index.js")["electromagnetic-compatibility"]
        for section, anchor, label in (
            ("emc-2-2", "emc-capacitive-figure", "2.2.1"),
            ("emc-2-2", "emc-mutual-figure", "2.2.2"),
            ("emc-4-4", "emc-shield-wave", "4.4.1"),
            ("emc-5-4", "emc-mains-filter", "5.4.1"),
            ("emc-10-3", "emc-switching-lc", "10.3.1"),
            ("emc-10-3", "emc-gis-reflection", "10.3.2"),
            ("emc-4-3", "emc-magnetic-reluctance", "4.3.1"),
            ("emc-4-3", "emc-eddy-shortturn", "4.3.2"),
            ("emc-6-2", "emc-current-probe-schematic", "6.2.1"),
            ("emc-6-2", "emc-emi-receiver-chain", "6.2.2"),
            ("emc-8-1", "emc-rcl-nonideal", "8.1.1"),
            ("emc-8-1", "emc-decoupling-loop", "8.1.2"),
            ("emc-8-2", "emc-line-terminations", "8.2.1"),
            ("emc-8-2", "emc-wave-bounce", "8.2.2"),
            ("emc-8-3", "emc-pcb-return-figure", "8.3.1"),
        ):
            html = ASSIGN(ROOT / next(s["src"] for s in self.course["sections"] if s["id"] == section))["html"]
            self.assertIn('id="' + anchor + '"', html)
            self.assertIn("图 " + label, html)
            self.assertIn((anchor, label), [(f["anchor"], f["number"]) for f in ref["sections"][section]["figures"]])



    def test_deep_lesson_math_and_interactives(self):
        import xml.etree.ElementTree as ET
        ref = ASSIGN(ROOT / "generated/reference-index.js")["electromagnetic-compatibility"]
        for section_id in ("emc-2-2", "emc-4-3", "emc-4-4", "emc-5-4", "emc-6-2", "emc-8-1", "emc-8-2", "emc-10-3"):
            section = next(s for s in self.course["sections"] if s["id"] == section_id)
            html = ASSIGN(ROOT / section["src"])["html"]
            self.assertIn('data-emc-lab=', html)
            self.assertGreaterEqual(html.count('class="math display"'), 3)
            displays = list(re.finditer(r'<math\b[^>]*>.*?</math>', html, re.S))
            # Recovered original manuscripts also contain inline semantic MathML.
            # Only numbered display equations belong in the reference index.
            numbered = re.findall(r'\bdata-equation="([^"]+)"', html)
            self.assertEqual(len(numbered), len(ref["sections"][section_id]["equations"]))
            self.assertEqual({n for n in numbered if n.startswith("U.")}, {eq["number"] for eq in ref["sections"][section_id]["equations"] if str(eq["number"]).startswith("U.") and not str(eq["number"]).startswith("U.91.")})
            history = [eq for eq in ref["sections"][section_id]["equations"] if str(eq["number"]).startswith("U.91.")]
            self.assertEqual(len(history), sum(n.startswith("H.") for n in numbered))
            self.assertEqual(len({eq["anchor"] for eq in history}), len(history))
            for display in displays:
                ET.fromstring(display.group(0))
            self.assertIn("<figure ", html)


    def test_active_filter_lesson_has_three_types_cancellation_and_combination(self):
        section = next(s for s in self.course["sections"] if s["id"] == "emc-5-5")
        html = ASSIGN(ROOT / section["src"])["html"]
        for phrase in ("有源电感滤波器", "有源电容滤波器", "有源对消滤波器",
                       "自动频率控制（AFC）", "环路增益"):
            with self.subTest(phrase=phrase):
                self.assertIn(phrase, html)
        self.assertIn('data-equation="D.5.5.2"', html)
        self.assertIn('data-equation="D.5.5.4"', html)
        self.assertIn('data-emc-lab', html)
        self.assertIn('id="emc55-cancellation-figure"', html)
        ref = ASSIGN(ROOT / "generated/reference-index.js")["electromagnetic-compatibility"]
        self.assertEqual([x["number"] for x in ref["sections"]["emc-5-5"]["equations"] if (x["number"] or "").startswith("D.5.5.")],
                         ["D.5.5.1", "D.5.5.2", "D.5.5.3", "D.5.5.4", "D.5.5.5"])
        self.assertEqual([x["number"] for x in ref["sections"]["emc-5-5"]["figures"] if (x["number"] or "").startswith("5.5.")],
                         ["5.5.1", "5.5.2", "5.5.3", "5.5.4"])
        glossary = json.loads((DIR / "glossary.json").read_text(encoding="utf-8"))
        self.assertTrue({"active-filter", "active-inductor-filter", "active-capacitor-filter",
                         "active-cancellation-filter", "afc", "loop-gain"}.issubset(
                             {x["id"] for x in glossary["terms"]}))

if __name__ == "__main__":
    unittest.main()
