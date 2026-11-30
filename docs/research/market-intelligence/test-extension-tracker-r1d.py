#!/usr/bin/env python3
"""Synthetic fixtures: shared ranking SQL on SQLite; byte integrity and ID links."""
import csv
import hashlib
import importlib.util
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

spec=importlib.util.spec_from_file_location('r1d',Path(__file__).with_name('extension-tracker-r1d.py'))
m=importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
A,B,C,D,E=[c*32 for c in 'abcde']

class TestR1D(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        self.db.execute('CREATE TABLE extensions(id,status,category,users,rating,rating_count,data_day,published_day,updated_day,day7,day30,day90,stale_day,fresh_day)')
        self.db.execute('CREATE TABLE history(id,day,users,rating,rating_count)')
        for i,status,u,r,pub,updated in [(A,'live',200000,3.2,'2026-11-01','2026-11-20'),(B,'live',200000,0,'2024-01-01','2025-01-01'),(C,'removed',900000,2,'2024-01-01','2025-01-01'),(D,'live',1000,4,'2026-11-22','2026-11-22'),(E,'live',1000,4,'2024-01-01','2026-11-25')]:
            self.db.execute('INSERT INTO extensions VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)',(i,status,'tools',u,r,120,'2026-11-29',pub,updated,'2026-11-22','2026-10-30','2026-08-31','2025-11-29','2026-10-29'))
        self.db.executemany('INSERT INTO history VALUES (?,?,?,NULL,NULL)',[(A,'2026-11-29',200000),(A,'2026-11-22',100000),(A,'2026-10-31',80000),(B,'2026-11-29',200000),(B,'2026-10-30',0),(D,'2026-11-29',1000),(D,'2026-11-22',100),(E,'2026-11-29',999),(E,'2026-11-22',100)])
        self.db.execute('CREATE TABLE metrics AS '+m.metrics_sql())
    def tearDown(self): self.db.close()
    def row(self,i):
        return self.db.execute('SELECT delta7,pct7,delta30,pct30,delta90 FROM metrics WHERE id=?',(i,)).fetchone()
    def test_exact_day(self): self.assertEqual(self.row(A),(100000,100.0,None,None,None))
    def test_zero_base(self): self.assertEqual(self.row(B),(None,None,200000,None,None))
    def test_current_mismatch(self): self.assertEqual(self.row(E),(None,None,None,None,None))
    def test_all_rankings(self):
        expected={'users-top1000':[A,B,D,E],'low-rating':[A],'stale-365d':[B],'new-products-30d':[A,D],'growth-7d-absolute':[A,D],'growth-7d-percent':[D,A],'new-growth-7d':[A,D],'growth-30d-absolute':[B]}
        for name,where,order,rank in m.ranking_specs():
            got=self.db.execute(f'SELECT id,RANK() OVER(ORDER BY {rank}) FROM metrics WHERE {where} ORDER BY {order} LIMIT 1000').fetchall()
            self.assertEqual([x[0] for x in got],expected.get(name,[]),name)
            if name=='users-top1000': self.assertEqual([x[1] for x in got],[1,1,3,3])
    def test_bytes(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t)/'a'; p.write_bytes(b'abc'); h=hashlib.sha256(b'abc').hexdigest()
            m.get(m.HOST+'a',p,{'bytes':3,'sha256':h})
            for e in ({'bytes':4,'sha256':h},{'bytes':3,'sha256':'0'*64}):
                with self.assertRaises(ValueError): m.get(m.HOST+'a',p,e)
            self.assertEqual(p.read_bytes(),b'abc')
    def test_manifest(self):
        d='2026-11-29'; names=[f'{x}-{d}.parquet' for x in ('extensions','history','changes')]+[f'coverage-{d}.json','SCHEMA.md']
        doc=dict(date=d,license='CC BY 4.0',files=[dict(name=n,url=m.HOST+d+'/'+n,bytes=3,rows=1,sha256='a'*64) for n in names])
        self.assertEqual(len(m.entries(doc)),5)
        with self.assertRaises(ValueError): m.entries({**doc,'license':'unknown'})
        with self.assertRaises(ValueError): m.entries({**doc,'files':doc['files']+[doc['files'][0]]})
        doc['files'][0]['url']='https://example.org/a'
        with self.assertRaises(ValueError): m.entries(doc)
    def test_exact_id_mapping(self):
        with tempfile.TemporaryDirectory() as t:
            p=Path(t); (p/'growth-intelligence/data').mkdir(parents=True)
            (p/'opportunities.json').write_text(json.dumps({'opportunities':[{'opportunityId':'OPP-024','competitorIds':[A]},{'opportunityId':'MI-CAND-001','competitorIds':[B]}]}))
            with (p/'growth-intelligence/data/product-cases.csv').open('w',newline='') as f:
                w=csv.writer(f); w.writerow(['store_id','case_id','canonical_refs']); w.writerows([[A,'GI-001','OPP-024;OPP-022'],['','GI-002','OPP-023']])
            self.assertEqual(dict(m.mapping(p)),{A:{('OPP','OPP-024'),('GI','GI-001'),('GI-adjacent-OPP','OPP-024'),('GI-adjacent-OPP','OPP-022')}})

if __name__=='__main__': unittest.main(verbosity=2)
