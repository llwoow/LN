"""Prepare LN's existing static application for hosting."""
from pathlib import Path
import json
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, str(root / 'scripts/build-transformer-homework.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-physics001.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-english2027.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-highschool.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-course-readings.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-robot-drive.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-power-semiconductors.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/check-teaching.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-resource-library.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-practice.py')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-dc-chapter.py'), '--check'], check=True)
subprocess.run([sys.executable, str(root / 'scripts/check-publication.py')], check=True)
out = root / 'dist'
if out.exists():
    shutil.rmtree(out)
out.mkdir()
# Keep the existing public URLs while grouping sources by feature.
entry = (root / 'index.html').read_text()
for folder in ('src', 'generated'):
    for path in sorted((root / folder).rglob('*')):
        if path.suffix not in ('.js', '.css'):
            continue
        ref = '"' + path.relative_to(root).as_posix() + '"'
        if ref not in entry:
            continue
        target = out / path.name
        if target.exists():
            raise ValueError(f'Duplicate site asset: {target.name}')
        entry = entry.replace(ref, '"' + path.name + '"')
        if folder == 'src':
            shutil.copy2(path, target)
(out / 'index.html').write_text(entry)
shutil.copytree(root / 'audit', out / 'audit', ignore=shutil.ignore_patterns('*.md', 'inventory.json'))
subprocess.run([sys.executable, str(root / 'scripts/build-course-audit.py'), '--output', str(out / 'audit/inventory.json')], check=True)
for name in ('assets', 'courses'):
    shutil.copytree(root / name, out / name,
                    ignore=shutil.ignore_patterns('*.md', '*.pdf', '*.xlsx', '*.xls', '*.doc', '*.docx', '*.ppt', '*.pptx', '*.zip', '*.7z', '*.rar', '__pycache__', 'verification', 'originals', 'readings', 'studies'))
# The authored standalone answer is a separate reading/print artifact, not source PDFs.
answer_source = root / 'answers/power-semiconductors/chapter-2'
answer_out = out / 'answers/power-semiconductors/chapter-2'
answer_out.mkdir(parents=True, exist_ok=True)
shutil.copy2(answer_source / '答案.html', answer_out / '答案.html')
shutil.copytree(answer_source / 'assets', answer_out / 'assets')
model = Path('courses/hs-physics/physics-001/verification/motion_models.py')
(out/model).parent.mkdir(parents=True,exist_ok=True)
shutil.copy2(root/model,out/model)
# Original documents are optional reviewed supplements, not the reader.
rights = json.loads((root / 'config/publication-rights.json').read_text())
shutil.copy2(root / 'config/publication-rights.json', out / 'publication-rights.json')
for entry in rights['documents']:
    path = Path(entry['path'])
    if path.is_absolute() or '..' in path.parts:
        raise ValueError('Invalid document supplement path')
    if entry.get('publish') is True and entry.get('reviewed') is True:
        (out / path).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(root / path, out / path)
# Source-tree existence is insufficient: every advertised download must ship.
resources = json.loads((root / 'courses/resources/catalog.json').read_text())
for resource in resources['resources']:
    for download in resource['downloads']:
        if not (out / download['path']).is_file():
            raise ValueError('Download absent from static output: ' + download['path'])
subprocess.run([sys.executable, str(root / 'scripts/build-reference-index.py'), '--output', str(out / 'reference-index.js')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-glossary.py'), '--output', str(out / 'glossary-index.js')], check=True)
subprocess.run([sys.executable, str(root / 'scripts/build-search-content.py'), str(out)], check=True)
subprocess.run([sys.executable, str(root / 'scripts/check-publication.py'), '--dist'], check=True)
print('Static site prepared in dist/')
