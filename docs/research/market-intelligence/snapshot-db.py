#!/usr/bin/env python3
"""Offline local-only market snapshot store. No network, no credentials."""
import argparse
import datetime as dt
import hashlib
import json
import re
import sqlite3
from pathlib import Path

DDL = '''
CREATE TABLE IF NOT EXISTS snapshots (
 source TEXT NOT NULL, day TEXT NOT NULL, locale TEXT NOT NULL,
 metric TEXT NOT NULL, scope TEXT NOT NULL, basis TEXT NOT NULL,
 sha256 TEXT NOT NULL, provenance TEXT NOT NULL, row_count INTEGER NOT NULL,
 PRIMARY KEY(source,day,locale,metric,scope,basis)
);
CREATE TABLE IF NOT EXISTS observations (
 source TEXT NOT NULL, day TEXT NOT NULL, locale TEXT NOT NULL,
 metric TEXT NOT NULL, scope TEXT NOT NULL, basis TEXT NOT NULL,
 id TEXT NOT NULL, name TEXT NOT NULL, users INTEGER, rating REAL, rating_count INTEGER,
 source_url TEXT NOT NULL, reported TEXT NOT NULL,
 PRIMARY KEY(source,day,locale,metric,scope,basis,id),
 FOREIGN KEY(source,day,locale,metric,scope,basis)
 REFERENCES snapshots(source,day,locale,metric,scope,basis)
);
'''
KEYS = ('source','day','locale','metric','scope','basis')
WHERE = ' AND '.join(f'{k}=?' for k in KEYS)


def nonnegative(x):
    return x is None or type(x) is int and x >= 0 and x <= 9223372036854775807


def validate(doc):
    if doc.get('schemaVersion') != '1.0.0':
        raise ValueError('unsupported schemaVersion')
    for k in (*KEYS, 'sourceURL', 'rightsNote'):
        if not isinstance(doc.get(k), str) or not doc[k].strip():
            raise ValueError(f'missing {k}')
    if dt.date.fromisoformat(doc['day']).isoformat() != doc['day']:
        raise ValueError('day must be YYYY-MM-DD')
    if doc['metric'] != 'store_reported_users':
        raise ValueError('incompatible users metric')
    if doc['scope'] not in ('selected-sample','category-sample','provider-top-n','provider-census'):
        raise ValueError('invalid scope')
    if doc.get('authorizedLocalUse') is not True:
        raise ValueError('explicit local-use rights confirmation required')
    if not isinstance(doc.get('rows'), list) or not doc['rows']:
        raise ValueError('empty or invalid rows')
    rows = {}
    for x in doc['rows']:
        if not isinstance(x, dict) or not re.fullmatch('[a-p]{32}', x.get('id','')):
            raise ValueError('invalid extension ID')
        if not isinstance(x.get('name'), str) or not x['name'].strip():
            raise ValueError('invalid name')
        if not all(k in x for k in ('users','rating','ratingCount')):
            raise ValueError('missing metric: use null')
        if not nonnegative(x['users']) or not nonnegative(x['ratingCount']):
            raise ValueError('invalid count')
        r = x['rating']
        if r is not None and (type(r) not in (float,int) or not 0 <= r <= 5):
            raise ValueError('invalid rating')
        url = x.get('sourceURL',doc['sourceURL'])
        if not isinstance(url,str) or not url.startswith(('https://','http://')):
            raise ValueError('invalid row sourceURL')
        reported = {}
        for w in (7,30,90):
            for metric in ('Users','Ratings'):
                field = f'reported{w}d{metric}Delta'
                v = x.get(field)
                if v is not None and (type(v) is not int or abs(v)>9223372036854775807):
                    raise ValueError('invalid reported change')
                reported[field] = v
        value = (x['id'],x['name'],x['users'],r,x['ratingCount'],url,json.dumps(reported,sort_keys=True))
        if x['id'] in rows and rows[x['id']] != value:
            raise ValueError('conflicting duplicate ID')
        rows[x['id']] = value
    return sorted(rows.values())


def connect(path):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    db.execute('PRAGMA foreign_keys=ON')
    db.executescript(DDL)
    return db


def ingest(db, doc):
    rows = validate(doc)
    key = tuple(doc[k] for k in KEYS)
    meta = {k:doc[k] for k in (*KEYS,'sourceURL','rightsNote','authorizedLocalUse')}
    digest = hashlib.sha256(json.dumps([meta,rows],sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    with db:
        existing = db.execute('SELECT sha256 FROM snapshots WHERE '+WHERE,key).fetchone()
        if existing:
            if existing[0] != digest:
                raise ValueError('same snapshot key, different content; keep original and review')
            return {'status':'already-imported','rows':len(rows),'sha256':digest}
        db.execute('INSERT INTO snapshots VALUES (?,?,?,?,?,?,?,?,?)',(*key,digest,json.dumps(meta,ensure_ascii=False,sort_keys=True),len(rows)))
        db.executemany('INSERT INTO observations VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',[(*key,*row) for row in rows])
    return {'status':'imported','rows':len(rows),'sha256':digest}


def report(db, key):
    snap = db.execute('SELECT * FROM snapshots WHERE '+WHERE,key).fetchone()
    if not snap:
        raise ValueError('snapshot not found')
    rows = [dict(r) for r in db.execute('SELECT id,name,users,rating,rating_count,source_url,reported FROM observations WHERE '+WHERE+' ORDER BY users IS NULL, users DESC,id',key)]
    base_day = dt.date.fromisoformat(key[1])
    for r in rows:
        r['providerReportedChanges'] = json.loads(r.pop('reported'))
        for w in (7,30,90):
            prior_key = (key[0],(base_day-dt.timedelta(days=w)).isoformat(),*key[2:])
            old = db.execute('SELECT users,rating_count FROM observations WHERE '+WHERE+' AND id=?',(*prior_key,r['id'])).fetchone()
            u, rc = (old['users'],old['rating_count']) if old else (None,None)
            delta = r['users']-u if u is not None and r['users'] is not None else None
            r[f'growth{w}'] = {'baseDay':prior_key[1],'usersDelta':delta,'usersPct':100*delta/u if delta is not None and u>0 else None,'ratingsDelta':r['rating_count']-rc if rc is not None and r['rating_count'] is not None else None}
    return {'snapshot':dict(snap),'scopeWarning':'Rank within this imported snapshot only; not a certified global ranking. Null is unknown. Zero displayed change may reflect store rounding.','scaleRanking':rows,'lowRatedCandidates':[r['id'] for r in rows if r['users'] is not None and r['users']>=100000 and r['rating'] is not None and r['rating']<=3.5 and r['rating_count'] is not None and r['rating_count']>=100]}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--db', required=True, help='Private local SQLite database outside the repository')
    s = p.add_subparsers(dest='command',required=True)
    i = s.add_parser('ingest'); i.add_argument('input')
    r = s.add_parser('report'); r.add_argument('key',nargs=6,metavar='KEY')
    a = p.parse_args()
    db = connect(a.db)
    try:
        result = ingest(db,json.loads(Path(a.input).read_text(encoding='utf-8'))) if a.command=='ingest' else report(db,tuple(a.key))
        print(json.dumps(result,ensure_ascii=False,indent=2))
    finally:
        db.close()


if __name__ == '__main__':
    main()
