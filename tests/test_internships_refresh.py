"""Behavior checks for public-board refresh failure retention and deduplication."""
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

SPEC = importlib.util.spec_from_file_location('refresh', Path(__file__).resolve().parents[1] / 'scripts/refresh-internships.py')
refresh = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(refresh)


class RefreshTests(unittest.TestCase):
    def test_board_failure_retains_date_and_success_reconciles_idempotently(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'docs/internships').mkdir(parents=True)
            refresh.ROOT, refresh.DATA = root, root / 'data.json'
            data = {'companies': ['Fixture', 'Failed'], 'kinds': ['Employer job board'], 'roles': [
                [0, 'Intern', 'NY', '', 'Software', '', '', 'https://jobs.lever.co/fixture/keep', 0, '2026-11-01'],
                [0, 'Old Intern', 'NY', '', 'Software', '', '', 'https://jobs.lever.co/fixture/gone', 0, '2026-11-01'],
                [1, 'Intern', 'NY', '', 'Software', '', '', 'https://jobs.lever.co/failed/keep', 0, '2026-11-01']]}
            refresh.DATA.write_text(json.dumps(data))

            def fetch(key):
                if key[1] == 'failed':
                    return key, None, {'status': 'failed'}
                return key, [('Intern', 'https://jobs.lever.co/fixture/keep', 'NY'),
                             ('Software Intern Summer 2027', 'https://jobs.lever.co/fixture/new', 'Remote')], {'status': 'ok'}

            original = refresh.fetch
            refresh.fetch = fetch
            try:
                refresh.main()
                first = json.loads(refresh.DATA.read_text())
                self.assertEqual(len(first['roles']), 3)
                self.assertFalse(any('/gone' in r[7] for r in first['roles']))
                self.assertEqual(next(r for r in first['roles'] if '/failed/' in r[7])[9], '2026-11-01')
                self.assertEqual(next(r for r in first['roles'] if '/new' in r[7])[3], 'Summer 2027')
                refresh.main()
                self.assertEqual(json.loads(refresh.DATA.read_text()), first)
            finally:
                refresh.fetch = original

    def test_only_explicit_ended_terms_are_excluded(self):
        refresh.TODAY = '2026-11-29'
        self.assertTrue(refresh.past_term('Intern Summer 2025', ''))
        self.assertTrue(refresh.past_term('Intern', 'Spring 2026 / Summer 2026'))
        self.assertFalse(refresh.past_term('Intern', 'Summer 2026 / Summer 2027'))
        self.assertFalse(refresh.past_term('Fall 2026 intern', ''))
        self.assertFalse(refresh.past_term('Intern, class of 2026', ''))


if __name__ == '__main__':
    unittest.main()
