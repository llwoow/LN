"""Index existing equation/figure/table labels without rewriting scientific content."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote
import argparse
import collections
import difflib
import json
import re

ROOT = Path(__file__).resolve().parents[1]
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}
NUMBER = r'(?:\d+|[A-Za-z])(?:[.\-]\d+)+(?:[a-z])?'

class Element:
    def __init__(self, tag, attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []
    @property
    def classes(self): return set(self.attrs.get('class', '').split())
    def walk(self):
        yield self
        for child in self.children:
            if isinstance(child, Element): yield from child.walk()
    def text(self):
        if self.tag in {'annotation', 'svg'} or 'katex-mathml' in self.classes: return ''
        return ''.join(child.text() if isinstance(child, Element) else child for child in self.children)

class Document(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Element('root'); self.stack = [self.root]; self.feed(html)
    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs, self.stack[-1]); self.stack[-1].children.append(node)
        if tag not in VOID: self.stack.append(node)
    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID: self.stack.pop()
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1, 0, -1):
            if self.stack[i].tag == tag: self.stack = self.stack[:i]; break
    def handle_data(self, value): self.stack[-1].children.append(value)

def assignment(path):
    source = path.read_text('utf-8-sig').strip()
    # Match the actual assignment, not a closing bracket/equal sign inside a formula.
    match = re.search(r'window\.\w+(?:\[(?:"[^"\n]*"|\'[^\'\n]*\')\])?\s*=\s*(?=[{\[])',source)
    if not match:raise ValueError('Expected a JSON data assignment: '+str(path))
    result,end=json.JSONDecoder().raw_decode(source,match.end())
    if source[end:].strip()!=';':raise ValueError('Unexpected text after JSON data: '+str(path))
    return result
def normalize(value): return re.sub(r'[‐‑–—－-]', '.', value.strip())
def label(value):
    match = re.fullmatch(r'(?:公式|式|图|表)?\s*[（(]?\s*(' + NUMBER + r')\s*[)）]?', value.strip())
    return normalize(match[1]) if match else None

def build_index():
    courses = {}; documents = {}; incoming = {}
    for path in sorted((ROOT / 'courses').glob('*/manifest.js')):
        course = assignment(path); courses[course['id']] = course
        for section in course['sections']:
            if section['kind'] == 'outline': continue
            payload = assignment(ROOT / section['src'])
            if 'html' in payload: documents[(course['id'], section['id'])] = Document(payload['html']).root
    for (course_id, section_id), document in documents.items():
        for node in document.walk():
            href = node.attrs.get('href', '')
            if node.tag == 'a' and href.startswith('#course/'):
                parts = [unquote(part) for part in href.split('/')]
                number = label(node.text())
                if len(parts) >= 4 and number: incoming[(parts[1], parts[2], parts[3])] = number
    result = {}
    for course_id, course in courses.items():
        output = {'sections': {}, 'targets': []}; counters = collections.Counter()
        for section in course['sections']:
            document = documents.get((course_id, section['id']))
            if document is None: continue
            nodes = list(document.walk()); displays = [n for n in nodes if bool({'math-block','math-display'} & n.classes) or {'math','display'} <= n.classes]
            chapter = re.search(r'第(\d+)章', section['group'])
            prefix = chapter[1] if chapter else str(course['sections'].index(section) + 1)
            # Preserve the imported transformer's section-scoped labels (e.g. S.1, 3.1).
            if section['id'].startswith('transformer-'):
                suffix = section['id'].split('-',1)[1]; prefix = suffix if suffix.isdigit() else ('S' if suffix == 'symbols' else 'A')
            if section.get('textbookSection'): prefix = section['textbookSection']
            current = {'equations': [], 'figures': [], 'tables': []}
            headings = [
                {'anchor': n.attrs['id'], 'title': ' '.join(n.text().split()),
                 'kind': n.attrs.get('data-knowledge-kind', '概念'),
                 'terms': n.attrs.get('data-knowledge-terms', '')}
                for n in nodes if n.tag in {'h2', 'h3', 'h4'} and n.attrs.get('id') and n.text().strip()
            ]
            if headings: current['headings'] = headings
            def append(kind, node, number, index, aliases=()):
                existing = node.attrs.get('id')
                anchor = existing or (kind + '-' + re.sub(r'[^a-zA-Z0-9_-]', '-', number) if number else kind + '-unnumbered-' + str(index + 1))
                used = {target['anchor'] for target in output['targets'] if target['section'] == section['id']}
                if anchor in used: anchor += '-' + str(index + 1)
                target = {'kind': kind, 'number': number, 'anchor': anchor, 'section': section['id'], 'group': section['group'], 'aliases': list(aliases)}
                if node.attrs.get('data-knowledge-terms'):
                    target['terms'] = node.attrs['data-knowledge-terms']
                current[{'equation':'equations','figure':'figures','table':'tables'}[kind]].append(target); output['targets'].append(target)
            # New history blocks are imported as a separate reading layer.
            # Their generated labels must never renumber the previously published
            # lesson's equations, figures or tables.
            def historical(node):
                while node is not None:
                    if node.attrs.get('data-history-block') is not None:
                        return True
                    node = node.parent
                return False
            hist_counts = collections.Counter()
            hist_prefix = str(course['sections'].index(section) + 1)
            source_equation_index = 0
            for i, node in enumerate(displays):
                tags = [n for n in node.walk() if 'katex-tag' in n.classes or 'tag' in n.classes]
                number = label(node.attrs.get('data-equation', '')) or node.attrs.get('data-equation-source-label') or (label(tags[0].text()) if tags else None)
                if historical(node) and not (number or '').startswith('U.90.'):
                    hist_counts['equation'] += 1
                    number = 'U.91.' + hist_prefix + '.' + str(hist_counts['equation'])
                aliases = []
                siblings = [n for n in node.parent.children if isinstance(n,Element)]
                position = siblings.index(node)
                if position and 'equation-anchor' in siblings[position-1].classes and siblings[position-1].attrs.get('id'): aliases.append(siblings[position-1].attrs['id'])
                # New teaching equations are separately numbered. Keep the original
                # positional anchors of unnumbered source equations unchanged.
                original_index = source_equation_index
                if not (number or '').startswith('U.'):
                    source_equation_index += 1
                append('equation', node, number, original_index, aliases)
            for kind, tag in [('figure', 'figure'), ('table', 'table')]:
                for i, node in enumerate(n for n in nodes if n.tag == tag):
                    aliases = []
                    existing = node.attrs.get('id')
                    parent = node.parent
                    while parent and parent.tag not in {'root', 'section', 'article'}:
                        if parent.attrs.get('id', '').startswith('tab:'):
                            aliases.append(parent.attrs['id']); break
                        parent = parent.parent
                    number = incoming.get((course_id, section['id'], existing)) or next((incoming[(course_id, section['id'], alias)] for alias in aliases if (course_id, section['id'], alias) in incoming), None)
                    if not number:
                        captions = [n for n in node.walk() if n.tag in {'figcaption', 'caption'}]
                        match = re.match(r'\s*(?:图|表)\s*(' + NUMBER + ')', captions[0].text()) if captions else None
                        number = normalize(match[1]) if match else None
                    if historical(node) and not (number or '').startswith('H.90.'):
                        hist_counts[kind] += 1
                        number = 'H.91.' + hist_prefix + '.' + str(hist_counts[kind])
                    counter_key = (section['group'], prefix, kind)
                    if number and number.startswith(prefix + '.') and number.split('.')[-1].isdigit(): counters[counter_key] = max(counters[counter_key], int(number.split('.')[-1]))
                    if not number:
                        counters[counter_key] += 1; number = prefix + '.' + str(counters[counter_key])
                    append(kind, node, number, i, aliases)
                    # Normalize for resolution while keeping the source's printed label.
                    printed_captions=[n for n in node.walk() if n.tag in {'figcaption','caption'}]
                    printed=re.match(r'\s*(?:图|表)\s*(' + NUMBER + ')',printed_captions[0].text()) if printed_captions else None
                    if printed and normalize(printed[1])==number and printed[1]!=number:
                        output['targets'][-1]['displayNumber']=printed[1]

            output['sections'][section['id']] = current
        result[course_id] = output
    return result

def render_index(): return '// Generated by scripts/build-reference-index.py; source labels are preserved.\nwindow.LN_PUBLICATION_INDEX=' + json.dumps(build_index(), ensure_ascii=False, separators=(',', ':')) + ';\n'

if __name__ == '__main__':
    parser = argparse.ArgumentParser(); parser.add_argument('--output', type=Path, default=ROOT/'generated/reference-index.js'); parser.add_argument('--check', action='store_true'); args=parser.parse_args()
    source = render_index()
    if args.check:
        actual = args.output.read_text() if args.output.exists() else ''
        if actual != source:
            diff = difflib.unified_diff(actual.splitlines(True), source.splitlines(True),
                                        fromfile=str(args.output), tofile='generated reference index')
            print(''.join(diff))
            raise SystemExit('Reference index is stale. Run python scripts/build-reference-index.py.')
        print('Reference index matches current material.')
    else:
        args.output.write_text(source)
        data=build_index();print('Indexed ' + str(sum(len(c['targets']) for c in data.values())) + ' equation, figure and table targets.')
