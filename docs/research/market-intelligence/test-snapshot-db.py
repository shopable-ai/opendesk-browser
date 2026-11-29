#!/usr/bin/env python3
import importlib.util
import sqlite3
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('snapshot_db',Path(__file__).with_name('snapshot-db.py'))
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
A='a'*32; B='b'*32

class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.db=m.connect(':memory:')
    def tearDown(self):
        self.db.close()
    def doc(self,day='2026-11-28',users=200000,rating=3.2,ratings=120,**kw):
        return dict(schemaVersion='1.0.0',source='synthetic-test',day=day,locale='en-US',metric='store_reported_users',scope='selected-sample',basis='test-v1',sourceURL='https://example.org/test',rightsNote='synthetic fixture',authorizedLocalUse=True,rows=[dict(id=A,name='A',users=users,rating=rating,ratingCount=ratings)]) | kw
    def test_replay(self):
        d=self.doc(); self.assertEqual(m.ingest(self.db,d)['status'],'imported'); self.assertEqual(m.ingest(self.db,d)['status'],'already-imported')
    def test_conflict(self):
        m.ingest(self.db,self.doc())
        with self.assertRaises(ValueError): m.ingest(self.db,self.doc(users=300000))
        self.assertEqual(self.db.execute('SELECT users FROM observations').fetchone()[0],200000)
    def test_duplicate_conflict(self):
        d=self.doc(); d['rows'] += [dict(d['rows'][0],users=1)]
        with self.assertRaises(ValueError): m.ingest(self.db,d)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM observations').fetchone()[0],0)
    def test_duplicate_identical(self):
        d=self.doc(); d['rows'] *= 2; self.assertEqual(m.ingest(self.db,d)['rows'],1)
    def test_invalid_rights_and_values(self):
        for d in [self.doc(authorizedLocalUse=False), self.doc(users=True),self.doc(rating=6),self.doc(users=-1),self.doc(day='2026-02-30'),self.doc(metric='DAU')]:
            with self.assertRaises(ValueError): m.ingest(self.db,d)
    def test_provider_change_is_not_exact_history(self):
        d=self.doc(); d['rows'][0].update(sourceURL='https://example.org/row',reported30dUsersDelta=50000,reported30dRatingsDelta=-2); m.ingest(self.db,d)
        r=m.report(self.db,tuple(d[k] for k in m.KEYS))['scaleRanking'][0]
        self.assertEqual(r['source_url'],'https://example.org/row'); self.assertEqual(r['providerReportedChanges']['reported30dUsersDelta'],50000); self.assertEqual(r['providerReportedChanges']['reported30dRatingsDelta'],-2); self.assertIsNone(r['growth30']['usersDelta'])
    def test_windows(self):
        for d in [self.doc(day='2026-11-21',users=100000,ratings=100),self.doc(day='2026-10-29',users=0,ratings=80),self.doc()]: m.ingest(self.db,d)
        r=m.report(self.db,tuple(self.doc()[k] for k in m.KEYS))['scaleRanking'][0]
        self.assertEqual(r['growth7']['usersDelta'],100000); self.assertEqual(r['growth7']['usersPct'],100.0); self.assertEqual(r['growth30']['usersDelta'],200000); self.assertIsNone(r['growth30']['usersPct']); self.assertIsNone(r['growth90']['usersDelta'])
    def test_no_cross_source_or_basis(self):
        for d in [self.doc(day='2026-11-21',source='other'),self.doc(day='2026-11-21',basis='other'),self.doc(day='2026-11-21',locale='zh-CN'),self.doc()]: m.ingest(self.db,d)
        r=m.report(self.db,tuple(self.doc()[k] for k in m.KEYS))['scaleRanking'][0]; self.assertIsNone(r['growth7']['usersDelta'])
    def test_null_rank_and_threshold(self):
        d=self.doc(); d['rows'] += [dict(id=B,name='B',users=None,rating=None,ratingCount=None)]; m.ingest(self.db,d)
        r=m.report(self.db,tuple(d[k] for k in m.KEYS)); self.assertEqual([x['id'] for x in r['scaleRanking']],[A,B]); self.assertEqual(r['lowRatedCandidates'],[A]); self.assertIsNone(r['scaleRanking'][1]['users'])

if __name__=='__main__': unittest.main(verbosity=2)
