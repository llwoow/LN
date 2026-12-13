"""Verify that the Hainan outline retains its structure and has no teaching payloads."""
import collections
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = runpy.run_path(str(ROOT/'scripts/build-reference-index.py'))
assignment = REFERENCE['assignment']


class HighSchoolIntegrity(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.courses = assignment(ROOT/'courses/highschool/courses.js')

    def test_nine_subjects_fifty_books_and_original_235_nodes(self):
        self.assertEqual(len(self.courses), 9)
        self.assertEqual(sum(len([s for s in c['sections'] if s['kind']=='outline']) for c in self.courses), 235)
        self.assertEqual(sum(len({s['group'] for s in c['sections'] if s['kind']=='outline'}) for c in self.courses), 50)
        self.assertEqual(collections.Counter(c['track'] for c in self.courses), {'语言':2,'数理化生':4,'政史地':3})
        for course in self.courses:
            folder = ROOT/'courses'/course['id']
            source = json.loads((folder/'source-index.json').read_text(encoding='utf-8'))
            expected = [(n['知识节点编号'].lower(), n['模块或主题']) for n in source['nodes']]
            self.assertEqual([(s['id'], s['title']) for s in course['sections'] if s['kind']=='outline'], expected)
            self.assertEqual(assignment(folder/'manifest.js'), course)

    def test_outline_nodes_have_no_teaching_payload(self):
        index = assignment(ROOT/'generated/reference-index.js')
        for course in self.courses:
            self.assertFalse(course['outlineOnly'])
            studies = [s for s in course['sections'] if s.get('supplement') == 'study']
            self.assertEqual(len(studies), 1, course['id'])
            study = studies[0]
            self.assertIn(study['id'], index[course['id']]['sections'])
            self.assertTrue(any(link['to'] == study['id'] for link in course['knowledgeMap']['links']))
            for section in course['sections']:
                if section['kind'] == 'outline':
                    self.assertNotIn('src', section)
                    self.assertNotIn(section['id'], index[course['id']]['sections'])

    def test_teaching_catalogs_exclude_outline_courses(self):
        outline = {course['id'] for course in self.courses if course['outlineOnly']}
        practice = assignment(ROOT/'courses/practice/bank.js')
        resources = assignment(ROOT/'courses/resources/catalog.js')
        self.assertFalse(any(q['course'] in outline for q in practice['questions']))
        self.assertFalse(any(t['course'] in outline for r in practice['sources'] + resources['resources'] for t in r['targets']))
        for course in self.courses:
            study = next(s for s in course['sections'] if s.get('supplement') == 'study')
            self.assertTrue(any(q['course'] == course['id'] and study['id'] in q['sections'] for q in practice['questions']))
            self.assertTrue(any(t['course'] == course['id'] and t['section'] == study['id'] for r in resources['resources'] for t in r['targets']))

    def test_original_evidence_and_version_differences_are_retained(self):
        data = json.loads((ROOT/'courses/highschool/catalog.json').read_text(encoding='utf-8'))
        for key, count in [('教材册次与知识',104), ('外研七册单元',42), ('来源目录',28), ('待核事项',5)]:
            self.assertEqual(len(data[key]), count)
        sources=data['来源目录']
        self.assertTrue(all(s['网址'].startswith('https://') for s in sources))
        self.assertIn('source-citation',(ROOT/'src/library/highschool-library.js').read_text())
        self.assertNotIn('hainan-2027-report.pdf',(ROOT/'src/library/highschool-library.js').read_text())

    def test_learning_paths_keep_their_titles_and_valid_ordered_nodes(self):
        self.assertEqual(sum(len(c['knowledgeMap']['paths']) for c in self.courses), 17)
        for course in self.courses:
            ids = {s['id'] for s in course['sections']}
            for path in course['knowledgeMap']['paths']:
                self.assertTrue(path['title'])
                self.assertNotIn('summary', path)
                self.assertGreaterEqual(len(path['steps']), 2)
                self.assertEqual(len(path['steps']), len({s['section'] for s in path['steps']}))
                for step in path['steps']:
                    self.assertIn(step['section'], ids)
                    self.assertNotIn('focus', step)


if __name__ == '__main__':
    unittest.main()
