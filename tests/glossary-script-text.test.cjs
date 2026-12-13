'use strict';
// Glossary prose writes subscripts and powers as plain text (U_1, L_μ, Λ_m, X_{ab}, e^(j120°)).
// glossary.js turns them into real <sub>/<sup> for the symbol popover and the pinned-card legend,
// and leaves units, Chinese punctuation, identifiers, paths and URLs untouched.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'src/components/glossary.js'), 'utf8');
const start = source.indexOf('  const SCRIPT_LETTER'), end = source.indexOf('  const rich =');
assert.ok(start > 0 && end > start, 'richText block not found in glossary.js');

// A tiny DOM: fragments and elements serialise to HTML so the output can be compared as text.
const node = tag => ({ tag, children: [], append(...items) { this.children.push(...items); },
  get html() { const inner = this.children.map(c => typeof c === 'string' ? c : c.html).join(''); return tag ? '<' + tag + '>' + inner + '</' + tag + '>' : inner; } });
const document = { createDocumentFragment: () => node(''), createElement: tag => node(tag) };
const richText = new Function('document', source.slice(start, end) + '\nreturn richText;')(document);
const html = text => richText(text).html;

const cases = [
  ['U：端电压，单位V；U_1：一次端电压，单位V；E_1：一次感应电动势', 'U：端电压，单位V；U<sub>1</sub>：一次端电压，单位V；E<sub>1</sub>：一次感应电动势'],
  ['I_2：二次电流；N_1：一次绕组匝数；L_μ：磁化电感，单位H；Λ_m：主磁路磁导；R_2：二次绕组电阻',
   'I<sub>2</sub>：二次电流；N<sub>1</sub>：一次绕组匝数；L<sub>μ</sub>：磁化电感，单位H；Λ<sub>m</sub>：主磁路磁导；R<sub>2</sub>：二次绕组电阻'],
  ['H：磁场强度，单位A/m；ψ：磁链，单位Wb·匝；A：截面积，单位m²', 'H：磁场强度，单位A/m；ψ：磁链，单位Wb·匝；A：截面积，单位m²'],
  ['X_{ab}', 'X<sub>ab</sub>'],
  ['τ=R_thC_th', 'τ=R<sub>th</sub>C<sub>th</sub>'],
  ['I_c=I_a/A', 'I<sub>c</sub>=I<sub>a</sub>/A'],
  ['Z_b=U_Lb²/S_b', 'Z<sub>b</sub>=U<sub>Lb</sub>²/S<sub>b</sub>'],
  ['S_Ncosφ₂', 'S<sub>N</sub>cosφ₂'],
  ["I_2'：折算后的二次电流", "I<sub>2</sub>'：折算后的二次电流"],
  ['β_I、β_II', 'β<sub>I</sub>、β<sub>II</sub>'],
  ['Z=2N_c', 'Z=2N<sub>c</sub>'],
  ['F_φ1', 'F<sub>φ1</sub>'],
  ['a=e^(j120°)', 'a=e<sup>j120°</sup>'],
  ['m^2 与 s^-1', 'm<sup>2</sup> 与 s<sup>-1</sup>'],
  ['snake_case、file_name.pdf、https://example.com/a_b 和 x_', 'snake_case、file_name.pdf、https://example.com/a_b 和 x_'],
  ['', ''],
];
for (const [input, expected] of cases) assert.equal(html(input), expected, input);

// Every glossary entry on the site: no raw subscript/superscript markers survive in titles or descriptions.
global.window = {};
require(path.join(__dirname, '..', 'generated/glossary-index.js'));
let converted = 0;
for (const course of Object.values(window.LN_GLOSSARY)) for (const entry of course.entries)
  for (const field of ['title', 'description', 'english']) {
    const value = entry[field] || '';
    if (!/[_^]/.test(value)) continue;
    const out = html(value);
    assert.ok(!/[_^]/.test(out.replace(/<\/?su[bp]>/g, '')), field + ' of ' + entry.id + ': ' + out);
    converted++;
  }
assert.ok(converted >= 20, 'expected glossary prose with subscripts, found ' + converted);
console.log('glossary script text ok (' + converted + ' fields)');
