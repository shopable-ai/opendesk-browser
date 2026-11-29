#!/usr/bin/env python3
"""Convert a locally authorized, normalized CSV into dated snapshots; never downloads."""
import argparse
import csv
import hashlib
import importlib.util
import io
import json
from pathlib import Path

spec = importlib.util.spec_from_file_location('snapshot_db', Path(__file__).with_name('snapshot-db.py'))
db = importlib.util.module_from_spec(spec)
spec.loader.exec_module(db)
REQUIRED = {'day', 'id', 'name', 'users', 'rating', 'ratingCount', 'sourceURL'}
META = {'schemaVersion', 'source', 'locale', 'metric', 'scope', 'basis', 'sourceURL', 'rightsNote', 'authorizedLocalUse'}


def normalize(raw, meta):
    if set(meta) != META or meta.get('authorizedLocalUse') is not True:
        raise ValueError('explicit rights and exact metadata fields required')
    reader = csv.DictReader(io.StringIO(raw.decode('utf-8-sig'), newline=''))
    if not reader.fieldnames or len(reader.fieldnames) != len(REQUIRED) or set(reader.fieldnames) != REQUIRED:
        raise ValueError('normalized headers required; map provider CSV explicitly first')
    groups = {}
    def number(value, cast):
        if value is None:
            raise ValueError('missing column value')
        value = value.strip()
        if value == '':
            return None
        return cast(value)
    for row in reader:
        if None in row or any(v is None for v in row.values()):
            raise ValueError('malformed CSV row')
        day = row.pop('day').strip()
        for key, cast in (('users', int), ('ratingCount', int), ('rating', float)):
            row[key] = number(row[key], cast)
        groups.setdefault(day, {**meta, 'day': day, 'rows': []})['rows'].append(row)
    if not groups:
        raise ValueError('empty input')
    digest = hashlib.sha256(raw).hexdigest()
    for doc in groups.values():
        db.validate(doc)
        doc['inputFileSha256'] = digest
    return dict(sorted(groups.items())), digest


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('input_csv'); p.add_argument('metadata_json'); p.add_argument('output_dir')
    a = p.parse_args()
    docs, digest = normalize(Path(a.input_csv).read_bytes(), json.loads(Path(a.metadata_json).read_text(encoding='utf-8')))
    output = Path(a.output_dir)
    output.mkdir(parents=True, exist_ok=True)
    pending = [(output / f'{day}.json', json.dumps(doc, ensure_ascii=False, indent=2) + '\n') for day, doc in docs.items()]
    for path, content in pending:
        if path.exists() and path.read_text(encoding='utf-8') != content:
            raise ValueError(f'output conflict: {path.name}; use separate directory')
    for path, content in pending:
        if not path.exists():
            with path.open('x', encoding='utf-8') as f:
                f.write(content)
    print(json.dumps({'inputFileSha256': digest, 'dates': list(docs), 'inputRows': sum(len(x['rows']) for x in docs.values())}))


if __name__ == '__main__':
    main()
