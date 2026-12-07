from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
from stat import S_IFMT, S_IFREG
import sys
import zipfile


def write_zip(root, output):
    with zipfile.ZipFile(output, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for path in sorted(root.rglob('*')):
            if not path.is_file():
                continue
            info = zipfile.ZipInfo(path.relative_to(root).as_posix(), date_time=(2020, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes())
    with zipfile.ZipFile(output) as archive:
        if archive.testzip() is not None:
            raise ValueError('ZIP integrity check failed')


def select(record, fields):
    return {key: record[key] for key in fields if key in record}


def scope_declaration(path, content):
    if path in ('official-tools/catalog.json', 'official-pages/catalog.json'):
        fields = ('id', 'toolId', 'programId', 'kind', 'installationPolicy', 'status',
                  'packagePath', 'capabilities', 'sites')
        return [select(app, fields) for app in json.loads(content)['apps']]
    if path.startswith('official-tools/') and path.endswith('.opendesk-tool.json'):
        package = json.loads(content)
        declaration = select(package, ('id', 'format', 'capabilities', 'requires', 'contributes'))
        if isinstance(package.get('pageModule'), dict):
            declaration['pageModule'] = select(package['pageModule'], ('programId', 'entryFormat', 'pageRules'))
        return declaration
    if path.startswith('official-pages/') and path.endswith('.opendesk-page.json'):
        return select(json.loads(content), ('programId', 'entryFormat', 'pageRules'))
    if path.startswith('tasks/builtin/') and path.endswith('.json'):
        return select(json.loads(content)['manifest'], ('taskId', 'siteOrigins', 'permissions', 'targetDisposition'))
    return None


def inventory(output):
    # Use the same archive bytes for raw SHA-256, CRC and every file hash.
    raw = output.read_bytes()
    metadata_paths = {
        'manifest.json': 'manifest',
        'framework/browser-edition.json': 'edition',
        'marketplace/channel.json': 'marketChannel',
    }
    metadata = {}
    builtin_resources = None
    official_tools = []
    files = {}
    declarations = {}
    with zipfile.ZipFile(BytesIO(raw)) as archive:
        for info in archive.infolist():
            name = info.orig_filename
            path = PurePosixPath(name)
            if (path.as_posix() != name or path.is_absolute() or '\\' in name or '\0' in name
                    or ':' in name or '..' in path.parts or info.is_dir()
                    or S_IFMT(info.external_attr >> 16) not in (0, S_IFREG)):
                raise ValueError(f'Unsupported ZIP member: {name!r}')
            if name in files:
                raise ValueError(f'Duplicate ZIP member: {name!r}')
            content = archive.read(info)
            files[name] = dict(path=name, bytes=len(content), sha256=sha256(content).hexdigest())
            if name in metadata_paths:
                metadata[metadata_paths[name]] = json.loads(content)
            if name == 'libs/builtin-resources.json':
                builtin_resources = json.loads(content)
            if name == 'official-tools/catalog.json':
                fields = ('toolId', 'version', 'packagePath', 'sha256')
                official_tools = [select(app, fields) for app in json.loads(content)['apps']]
            declaration = scope_declaration(name, content)
            if declaration is not None:
                declarations[name] = declaration
    if metadata.keys() != set(metadata_paths.values()) or not all(isinstance(value, dict) for value in metadata.values()):
        raise ValueError('Missing or invalid ZIP Manifest, edition or market channel')
    for tool in official_tools:
        path = tool.get('packagePath')
        if path not in files or files[path]['sha256'] != tool.get('sha256'):
            raise ValueError(f'Official tool catalog does not match ZIP payload: {path!r}')
    # Match the JS package fingerprint's path sort, including Unicode code units.
    names = sorted(files, key=lambda name: name.encode('utf-16-be'))
    return dict(zipSha256=sha256(raw).hexdigest(), bytes=len(raw), files=[files[name] for name in names],
                declarations=declarations, builtinResources=builtin_resources, officialTools=official_tools, **metadata)


if __name__ == '__main__':
    first, second = sys.argv[1:]
    if first == '--inventory':
        try:
            print(json.dumps(inventory(Path(second))))
        except (ValueError, OSError, zipfile.BadZipFile, RuntimeError) as error:
            sys.exit(f'ZIP inventory failed for {second}: {error}')
    else:
        write_zip(Path(first), Path(second))
