#!/usr/bin/env python3
"""Verified Extension Tracker release -> private DuckDB -> limited ID/numeric reports."""
import argparse
import csv
import datetime as dt
import hashlib
import importlib.util
import json
import re
import shutil
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

HOST = 'https://data.extensiontracker.com/'
ROOT = Path(__file__).resolve().parent
WINDOWS = (7, 30, 90)
ID = re.compile(r'[a-p]{32}\Z')


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def day(value):
    d = dt.date.fromisoformat(value)
    if d.isoformat() != value:
        raise ValueError('noncanonical date')
    return d


def get(url, path, expected=None):
    if not url.startswith(HOST):
        raise ValueError('unexpected download host')
    def verify(p):
        if expected and (p.stat().st_size != expected['bytes'] or digest(p) != expected['sha256']):
            raise ValueError(f'byte count or SHA-256 mismatch: {p.name}')
    if path.exists():
        verify(path)
        return
    tmp = path.with_suffix(path.suffix + '.part')
    with tmp.open('xb') as f:
        try:
            with urlopen(url, timeout=60) as r:
                if r.geturl() != url:
                    raise ValueError('unexpected redirect')
                shutil.copyfileobj(r, f, 1024 * 1024)
            f.flush()
            verify(tmp)
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    tmp.rename(path)


def entries(manifest):
    d = manifest['date']; day(d)
    if manifest['license'] != 'CC BY 4.0':
        raise ValueError('license requires review')
    wanted = [f'{k}-{d}.parquet' for k in ('extensions', 'history', 'changes')] + [f'coverage-{d}.json', 'SCHEMA.md']
    files = {f['name']: f for f in manifest['files']}
    if len(files) != len(manifest['files']):
        raise ValueError('duplicate manifest entry')
    for name in wanted:
        f = files[name]
        if f['url'] != HOST + d + '/' + name or type(f['bytes']) is not int or f['bytes'] <= 0 or not re.fullmatch('[0-9a-f]{64}', f['sha256']):
            raise ValueError(f'invalid manifest entry: {name}')
        if name.endswith('.parquet') and (type(f['rows']) is not int or f['rows'] <= 0):
            raise ValueError('invalid row count')
    return {name: files[name] for name in wanted}


def metrics_sql():
    cols = ['e.*', 'CASE WHEN cur.users=e.users THEN 1 ELSE 0 END AS current_match']
    joins = ['LEFT JOIN history cur ON cur.id=e.id AND cur.day=e.data_day']
    for w in WINDOWS:
        h = f'h{w}'
        joins.append(f'LEFT JOIN history {h} ON {h}.id=e.id AND {h}.day=e.day{w}')
        delta = f'CASE WHEN cur.users=e.users AND {h}.users IS NOT NULL THEN e.users-{h}.users END'
        cols += [f'{h}.users AS base{w}', f'{delta} AS delta{w}', f'100.0*({delta})/NULLIF({h}.users,0) AS pct{w}']
    return 'SELECT ' + ', '.join(cols) + ' FROM extensions e ' + ' '.join(joins) + " WHERE e.status='live'"


def ranking_specs():
    yield 'users-top1000', 'users IS NOT NULL', 'users DESC,id', 'users DESC'
    yield 'low-rating', 'users>=100000 AND rating>0 AND rating<=3.5 AND rating_count>=100', 'users DESC,rating,id', 'users DESC,rating'
    yield 'stale-365d', 'users>=1000 AND updated_day<=stale_day AND data_day>=fresh_day AND updated_day<=data_day', 'users DESC,updated_day,id', 'users DESC,updated_day'
    yield 'new-products-30d', 'published_day BETWEEN day30 AND data_day AND users IS NOT NULL', 'users DESC,id', 'users DESC'
    for w in WINDOWS:
        yield f'growth-{w}d-absolute', f'delta{w}>0', f'delta{w} DESC,id', f'delta{w} DESC'
        yield f'growth-{w}d-percent', f'pct{w}>0 AND base{w}>=100', f'pct{w} DESC,id', f'pct{w} DESC'
        yield f'new-growth-{w}d', f'published_day BETWEEN day30 AND data_day AND delta{w}>0', f'delta{w} DESC,id', f'delta{w} DESC'


def mapping(root=ROOT):
    links = defaultdict(set)
    for o in json.loads((root/'opportunities.json').read_text())['opportunities']:
        for i in o['competitorIds']:
            if ID.fullmatch(i) and re.fullmatch(r'OPP-\d+', o['opportunityId']):
                links[i].add(('OPP', o['opportunityId']))
    with (root/'growth-intelligence/data/product-cases.csv').open(newline='', encoding='utf-8') as f:
        for o in csv.DictReader(f):
            i = o['store_id']
            if ID.fullmatch(i):
                links[i].add(('GI', o['case_id']))
                links[i].update(('GI-adjacent-OPP', x) for x in o['canonical_refs'].split(';') if re.fullmatch(r'OPP-\d+', x))
    return links


def write_query(db, out, name, sql, params=()):
    c = db.execute(sql, params)
    columns = [x[0] for x in c.description]
    rows = c.fetchall()
    with (out/(name+'.csv')).open('x', newline='', encoding='utf-8') as f:
        w = csv.writer(f); w.writerow(columns); w.writerows(rows)
    return len(rows)


def scalar(db, sql):
    return db.execute(sql).fetchone()[0]


def crosscheck(db, release):
    """Independent existing SQLite exact-day engine, bounded deterministic sample."""
    spec = importlib.util.spec_from_file_location('snapshot_db', ROOT/'snapshot-db.py')
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    sample = db.execute('SELECT id,data_day,' + ','.join(f'delta{w},pct{w}' for w in WINDOWS) + ' FROM metrics WHERE current_match=1 ORDER BY users DESC,id LIMIT 20').fetchall()
    if not sample:
        raise ValueError('no current matched observations for cross-check')
    ids = [r[0] for r in sample]
    rows = db.execute('SELECT id,day,users,rating,rating_count FROM history WHERE id IN (' + ','.join('?' for _ in ids) + ')', ids).fetchall()
    groups = defaultdict(list)
    for i,d,u,r,n in rows:
        groups[d].append(dict(id=i,name=i,users=u,rating=r,ratingCount=n))
    docs = {}
    with m.connect(':memory:') as sq:
        for d, rr in groups.items():
            doc = dict(schemaVersion='1.0.0',source='extension-tracker',day=d,locale='provider-unspecified',metric='store_reported_users',scope='selected-sample',basis='history-exact-day',sourceURL=HOST+release+'/manifest.json',rightsNote='Extension Tracker CC BY 4.0',authorizedLocalUse=True,rows=rr)
            m.ingest(sq,doc); docs[d]=doc
        for i,d,*expected in sample:
            report=m.report(sq,tuple(docs[d][k] for k in m.KEYS))
            actual=next(r for r in report['scaleRanking'] if r['id']==i)
            for j,w in enumerate(WINDOWS):
                a=actual[f'growth{w}']; delta,pct=expected[2*j:2*j+2]
                if a['usersDelta']!=delta or (a['usersPct'] is None)!=(pct is None) or (pct is not None and abs(a['usersPct']-pct)>1e-8*max(1,abs(pct))):
                    raise ValueError(f'SQLite cross-check mismatch: {i}/{d}/{w}')
    return {'extensions':len(sample),'windows':len(sample)*len(WINDOWS)}


def run(cache, out):
    import duckdb
    cache.mkdir(parents=True, exist_ok=True)
    # A fresh temporary latest descriptor; dated manifest is authoritative.
    latest_path = cache / ('latest-' + dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%f')+'.json')
    get(HOST+'latest.json', latest_path)
    latest = json.loads(latest_path.read_text()); files = entries(latest); release = latest['date']
    folder = cache/release; folder.mkdir(exist_ok=True)
    get(HOST+release+'/manifest.json', folder/'manifest.json')
    fixed=json.loads((folder/'manifest.json').read_text())
    if fixed['date']!=release or entries(fixed)!=files:
        raise ValueError('latest and dated manifests disagree')
    for name,f in files.items():
        get(f['url'],folder/name,f)
        print(json.dumps({'verified':name,'bytes':f['bytes'],'sha256':f['sha256']}),flush=True)
    db=duckdb.connect(':memory:'); db.execute("SET TimeZone='UTC'")
    quality={'release':release,'source':HOST+release+'/manifest.json','credit':'Extension Tracker (https://extensiontracker.com), CC BY 4.0','files':files,'counts':{},'thresholds':{'new_days':30,'stale_days':365,'fresh_days':31,'low_rating_max':3.5,'low_rating_users_min':100000,'low_rating_count_min':100,'percent_base_min':100,'stale_users_min':1000}}
    for k in ('extensions','history','changes'):
        name=f'{k}-{release}.parquet'
        db.read_parquet(str(folder/name)).create_view(k+'_raw')
        count=scalar(db,f'SELECT COUNT(*) FROM {k}_raw')
        if count!=files[name]['rows']:
            raise ValueError(f'row count mismatch: {k}')
        quality['counts'][k]={'raw':count}
        quality.setdefault('schemas',{})[k]=db.execute(f'DESCRIBE {k}_raw').fetchall()
    dates='CAST(data_as_of AS DATE)'
    ds=', '.join(f'CAST({dates}-{w} AS VARCHAR) AS day{w}' for w in WINDOWS)
    stale=(day(release)-dt.timedelta(days=365)).isoformat(); fresh=(day(release)-dt.timedelta(days=31)).isoformat()
    db.execute(f"CREATE TABLE extensions AS SELECT DISTINCT id,status,category,users,rating,rating_count,CAST({dates} AS VARCHAR) data_day,CAST(CAST(published_at AS DATE) AS VARCHAR) published_day,CAST(CAST(updated_at AS DATE) AS VARCHAR) updated_day,{ds},'{stale}' stale_day,'{fresh}' fresh_day FROM extensions_raw")
    db.execute('CREATE TABLE history AS SELECT DISTINCT id,CAST(date AS VARCHAR) day,users,rating,rating_count FROM history_raw')
    db.execute('CREATE TABLE changes AS SELECT DISTINCT id,date,field,old_value,new_value FROM changes_raw')
    for table,key in [('extensions','id'),('history','id,day'),('changes','id,date,field,old_value,new_value')]:
        n=scalar(db,f'SELECT COUNT(*) FROM {table}')
        quality['counts'][table].update(unique_projection=n,duplicate_projection=quality['counts'][table]['raw']-n)
        if scalar(db,f"SELECT COUNT(*) FROM {table} WHERE id IS NULL OR NOT regexp_full_match(id,'[a-p]{{32}}')"):
            raise ValueError(f'invalid ID: {table}')
        if table!='changes':
            if scalar(db,f'SELECT COUNT(*) FROM (SELECT {key} FROM {table} GROUP BY {key} HAVING COUNT(*)>1)'):
                raise ValueError(f'conflicting projected key: {table}')
            date_col='data_day' if table=='extensions' else 'day'
            if scalar(db,f"SELECT COUNT(*) FROM {table} WHERE users<0 OR rating_count<0 OR rating<0 OR rating>5 OR (rating IS NOT NULL AND NOT isfinite(rating)) OR {date_col}>'{release}'" ):
                raise ValueError(f'invalid metrics/date: {table}')
    if scalar(db,'SELECT COUNT(*) FROM history WHERE day IS NULL'):
        raise ValueError('null history date')
    quality['status_counts']=dict(db.execute('SELECT status,COUNT(*) FROM extensions GROUP BY status').fetchall())
    coverage=json.loads((folder/f'coverage-{release}.json').read_text())
    if coverage['date']!=release:
        raise ValueError('coverage date mismatch')
    if coverage['withdrawn']==0 and quality['status_counts']!=coverage['items']['extension']:
        raise ValueError('coverage status counts mismatch')
    quality['coverage']=coverage['items']['extension']; quality['withdrawn']=coverage['withdrawn']
    quality['history_dates']=db.execute('SELECT MIN(day),MAX(day) FROM history').fetchone()
    quality['manifest_sha256']=digest(folder/'manifest.json')
    quality['latest_sha256']=digest(latest_path)
    quality['history_orphans']=scalar(db,'SELECT COUNT(*) FROM history h LEFT JOIN extensions e ON h.id=e.id WHERE e.id IS NULL')
    db.execute('CREATE TABLE metrics AS '+metrics_sql())
    quality['live_missing']={k:scalar(db,f'SELECT COUNT(*) FROM metrics WHERE {k} IS NULL') for k in ('users','rating','rating_count','data_day','published_day','updated_day')}
    quality['current_match']=scalar(db,'SELECT COUNT(*) FROM metrics WHERE current_match=1')
    quality['live_data_days']=dict(db.execute('SELECT data_day,COUNT(*) FROM metrics GROUP BY data_day').fetchall()) if not quality['live_missing']['data_day'] else dict(db.execute("SELECT COALESCE(data_day,'unknown'),COUNT(*) FROM metrics GROUP BY COALESCE(data_day,'unknown')").fetchall())
    quality['growth_coverage']={str(w):{'exact':scalar(db,f'SELECT COUNT(*) FROM metrics WHERE delta{w} IS NOT NULL'),'missing':scalar(db,f'SELECT COUNT(*) FROM metrics WHERE delta{w} IS NULL'),'percent_available':scalar(db,f'SELECT COUNT(*) FROM metrics WHERE pct{w} IS NOT NULL')} for w in WINDOWS}
    quality['sqlite_crosscheck']=crosscheck(db,release)
    out.mkdir(parents=True,exist_ok=False)
    columns='id,category,users,rating,rating_count,data_day,published_day,updated_day,'+','.join(f'day{w},base{w},delta{w},pct{w}' for w in WINDOWS)
    quality['rankings']={}
    for name,where,order,rank in ranking_specs():
        quality['rankings'][name]={'eligible':scalar(db,'SELECT COUNT(*) FROM metrics WHERE '+where),'exported':write_query(db,out,name,f'SELECT RANK() OVER(ORDER BY {rank}) rank,{columns} FROM metrics WHERE {where} ORDER BY {order} LIMIT 1000')}
    links=mapping(); db.execute('CREATE TABLE links(id VARCHAR,kind VARCHAR,ref VARCHAR)')
    flat=[(i,k,r) for i,refs in sorted(links.items()) for k,r in sorted(refs)]
    if flat: db.executemany('INSERT INTO links VALUES (?,?,?)',flat)
    quality['link_rows']=write_query(db,out,'market-evidence-links','SELECT l.*,m.users,m.data_day,m.delta7,m.delta30,m.delta90 FROM links l LEFT JOIN metrics m ON l.id=m.id ORDER BY l.id,l.kind,l.ref')
    (out/'quality.json').write_text(json.dumps(quality,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'completed':str(out),'quality':quality['counts']},ensure_ascii=False))


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--cache',type=Path,required=True); p.add_argument('--output',type=Path,required=True); a=p.parse_args()
    repo=next((x for x in ROOT.parents if (x/'.git').exists()),ROOT)
    for path in (a.cache,a.output):
        if path.resolve().is_relative_to(repo):
            p.error('cache/output must be outside repository; review and copy limited reports explicitly')
    run(a.cache.resolve(),a.output.resolve())


if __name__=='__main__': main()
