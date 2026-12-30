"""Evidence discipline and real-manifest coverage for LN audit inventory."""
import json
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[1]
inventory = runpy.run_path(str(ROOT / 'scripts/build-course-audit.py'))


class CourseAuditTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = inventory['make_inventory'](ROOT)
        cls.rows = cls.data['sections']

    def test_exact_scope(self):
        manifests = [inventory['assignment'](p.read_text(encoding='utf-8'))
                     for p in (ROOT / 'courses').glob('*/manifest.js')]
        expected = {(course['id'], section['id']) for course in manifests for section in course['sections']}
        self.assertEqual({(row['courseId'], row['id']) for row in self.rows}, expected)
        self.assertIn(('electrical-machines', 'mmf-sec47'), expected)
        self.assertIn(('hs-physics', 'physics-001-q11'), expected)

    def test_automatic_control_outline_is_not_verified(self):
        control = [row for row in self.rows if row['courseId'] == 'automatic-control']
        manifest = inventory['assignment']((ROOT / 'courses/automatic-control/manifest.js').read_text(encoding='utf-8'))
        self.assertEqual({row['id'] for row in control}, {section['id'] for section in manifest['sections']})
        self.assertEqual({row['id'] for row in control if row['kind'] == 'outline'},
                         {section['id'] for section in manifest['sections'] if section['kind'] == 'outline'})
        by_id={s['id']:s for s in manifest['sections']}
        for row in control:
            if row['kind']=='outline':
                if by_id[row['id']].get('outlineTarget'):
                    self.assertEqual(row['status'],'部分接入',row['id'])
                    self.assertEqual(row['mappedTarget'],by_id[row['id']]['outlineTarget'])
                else:self.assertEqual(row['status'],'骨架状态')
        self.assertFalse(any(row['status'] == '已验证' for row in self.rows))

    def test_grounded_paths_and_anchor_links(self):
        for row in self.rows:
            if row['status'] == '部分接入':
                self.assertTrue((ROOT / row['sourcePath']).is_file())
                self.assertEqual(len(row['sourceDigest']), 64)
            self.assertEqual(row['entryHash'], '#course/' + row['courseId'] + '/' + row['id'])
        transformer = next(row for row in self.rows if row['id'] == 'transformer-sec27')
        self.assertTrue(transformer['subsections'], 'HTML headings should be parsed from real lesson data')

    def test_emc_entries_are_file_checked_not_declared_complete(self):
        emc = [row for row in self.rows if row['courseId'] == 'electromagnetic-compatibility']
        curriculum = json.loads((ROOT / 'courses/electromagnetic-compatibility/curriculum.json').read_text())
        self.assertEqual({row['id'] for row in emc},
                         {section['id'] for section in curriculum['sections']} | {'emc-4-training', 'emc-4-review', 'emc-6-review', 'emc-7-review',
                          'emc-7-training', 'emc-9-review', 'emc-10-review', 'emc-1-history-review', 'emc-2-history-review', 'emc-3-history-review', 'emc-5-history-review', 'emc-8-history-review'})
        self.assertTrue(any(row['signals']['图示标记'] for row in emc))
        self.assertTrue(all(row['status'] != '已验证' for row in emc))


if __name__ == '__main__':
    unittest.main()
