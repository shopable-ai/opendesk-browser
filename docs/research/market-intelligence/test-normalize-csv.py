#!/usr/bin/env python3
import hashlib
import importlib.util
import json
import unittest
from pathlib import Path

root = Path(__file__).parent
spec = importlib.util.spec_from_file_location('normalize_csv', root / 'normalize-csv.py')
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
raw = (root / 'history-sample.r1c.csv').read_bytes()
meta = json.loads((root / 'history-sample.r1c.meta.json').read_text())

class CsvTest(unittest.TestCase):
    def test_actual_history(self):
        docs, digest = m.normalize(raw, meta)
        self.assertEqual(len(docs), 9)
        self.assertEqual(digest, hashlib.sha256(raw).hexdigest())
        with m.db.connect(':memory:') as db:
            for doc in docs.values():
                self.assertEqual(m.db.ingest(db, doc)['status'], 'imported')
                self.assertEqual(m.db.ingest(db, doc)['status'], 'already-imported')
            latest = docs['2026-11-26']
            r = m.db.report(db, tuple(latest[k] for k in m.db.KEYS))['scaleRanking'][0]
            self.assertEqual(r['growth7']['usersDelta'], -100000)
            self.assertAlmostEqual(r['growth7']['usersPct'], -16.6666666667)
            self.assertEqual(r['growth7']['ratingsDelta'], -2)
            self.assertIsNone(r['growth30']['usersDelta'])
            self.assertIsNone(r['growth90']['usersDelta'])
    def test_rights(self):
        with self.assertRaises(ValueError): m.normalize(raw, {**meta, 'authorizedLocalUse': False})
    def test_wrong_header(self):
        with self.assertRaises(ValueError): m.normalize(raw.replace(b'ratingCount,', b'privateEmail,', 1), meta)
    def test_invalid_count(self):
        with self.assertRaises(ValueError): m.normalize(raw.replace(b',700000,', b',700K,', 1), meta)
    def test_empty_numeric_is_null(self):
        docs, _ = m.normalize(raw.replace(b',700000,', b',,', 1), meta)
        self.assertIsNone(docs['2026-10-01']['rows'][0]['users'])
    def test_malformed_row(self):
        with self.assertRaises(ValueError): m.normalize(raw + b'2026-11-27,bad\n', meta)

if __name__ == '__main__': unittest.main(verbosity=2)
