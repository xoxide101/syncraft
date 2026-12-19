// Tests for the equation and diagram figures in the core: the TeX subset, the
// Mermaid subset, and the document lines and Markdown import that carry them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { texFigure, texToText, MATH_EXAMPLES, TEX_MAX } from '../js/core/math.js';
import { mermaidFigure, diagramKind, DIAGRAM_EXAMPLES } from '../js/core/diagram.js';
import { DOC_KINDS, cleanDoc, sectionsFromText, docTextMax } from '../js/model.js';

test('every math example draws an svg figure', () => {
  for (const example of MATH_EXAMPLES) {
    const fig = texFigure(example.tex, { display: true });
    assert.equal(fig.ok, true, example.name + ': ' + fig.error);
    assert.match(fig.svg, /^<svg /);
    assert.ok(fig.width > 20 && fig.height > 20, example.name + ' has a size');
    assert.equal(fig.svg.includes('NaN'), false, example.name + ' has no NaN');
  }
});

test('a fraction stacks its parts and draws a bar', () => {
  const fig = texFigure('\\frac{a}{b}');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, /<line /);
  assert.match(fig.svg, />a</);
  assert.match(fig.svg, />b</);
  const yOf = (needle) => Number(new RegExp('y="([-0-9.]+)"[^>]*>' + needle + '<').exec(fig.svg)[1]);
  const bar = Number(/<line [^>]*y1="([-0-9.]+)"/.exec(fig.svg)[1]);
  assert.ok(yOf('a') < bar && bar < yOf('b'), 'a is above the bar, b below');
});

test('a square root draws a radical path that ends in a bar', () => {
  const fig = texFigure('\\sqrt{x^2 + 1}');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, /<path /);
  assert.match(fig.svg, />x</);
  assert.match(fig.svg, />2</);
  const withIndex = texFigure('\\sqrt[3]{x}');
  assert.equal(withIndex.ok, true);
  assert.match(withIndex.svg, />3</);
});

test('a sum puts its limits on the figure in display mode', () => {
  const display = texFigure('\\sum_{i=1}^{n} i');
  assert.equal(display.ok, true);
  assert.match(display.svg, />∑</);
  assert.match(display.svg, />n</);
  assert.match(display.svg, />i</);
  const inline = texFigure('\\sum_{i=1}^{n} i', { display: false });
  assert.equal(inline.ok, true);
  assert.ok(display.height > inline.height, 'display sum is taller');
});

test('greek letters, functions and accents draw', () => {
  const fig = texFigure('\\alpha \\le \\beta, \\quad \\sin \\theta, \\vec{v}, \\hat{x}');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, />α</);
  assert.match(fig.svg, />≤</);
  assert.match(fig.svg, />β</);
  assert.match(fig.svg, />sin</);
  assert.match(fig.svg, />θ</);
});

test('matrices and cases draw their rows and brackets', () => {
  const matrix = texFigure('\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}');
  assert.equal(matrix.ok, true);
  for (const ch of ['a', 'b', 'c', 'd']) assert.match(matrix.svg, new RegExp('>' + ch + '<'));
  const cases = texFigure('f(x) = \\begin{cases} x & x \\ge 0 \\\\ -x & x < 0 \\end{cases}');
  assert.equal(cases.ok, true);
  assert.match(cases.svg, />{</);
});

test('left and right delimiters wrap a tall fraction', () => {
  const fig = texFigure('\\left( \\frac{a}{b} \\right)');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, />\(</);
  assert.match(fig.svg, />\)</);
});

test('unknown commands stay as literal text, nothing is thrown', () => {
  const fig = texFigure('\\unknowncmd{x}');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, /\\unknowncmd/);
});

test('hostile and long math input stays safe', () => {
  assert.equal(texFigure('').ok, false);
  assert.equal(texFigure('').error, 'The equation is empty.');
  const deep = texFigure('{'.repeat(200) + 'x' + '}'.repeat(200));
  assert.equal(deep.ok, true);
  assert.equal(deep.svg.includes('NaN'), false);
  const long = texFigure('x^'.repeat(TEX_MAX));
  assert.equal(long.ok, true);
  assert.ok(long.width < 100000);
  assert.equal(texFigure('\\frac{1}{2').ok, true);
});

test('a plain-text fallback reads greek and command names', () => {
  assert.match(texToText('\\alpha + \\frac{a}{b}'), /α/);
});

test('every diagram example draws an svg figure', () => {
  for (const example of DIAGRAM_EXAMPLES) {
    const fig = mermaidFigure(example.source);
    assert.equal(fig.ok, true, example.name + ': ' + fig.error);
    assert.match(fig.svg, /^<svg /);
    assert.ok(fig.width > 40 && fig.height > 40, example.name + ' has a size');
    assert.equal(fig.svg.includes('NaN'), false, example.name + ' has no NaN');
  }
});

test('flowchart draws nodes, edges and edge labels', () => {
  const fig = mermaidFigure('flowchart LR\n  A[Idea] --> B[Plan]\n  B -->|go| C{Test}\n  C --> A');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, />Idea</);
  assert.match(fig.svg, />Plan</);
  assert.match(fig.svg, />Test</);
  assert.match(fig.svg, /class="dg-edge"/);
  assert.match(fig.svg, />go</);
  assert.match(fig.svg, /<polygon /);
  assert.match(fig.svg, /<marker /);
  const round = mermaidFigure('graph TD\n  Start((Round)) --> End(Round)');
  assert.equal(round.ok, true);
  assert.match(round.svg, /<ellipse /);
});

test('flowchart reads & chains and reports an empty diagram', () => {
  const fig = mermaidFigure('flowchart TD\n  A & B --> C');
  assert.equal(fig.ok, true);
  assert.match(fig.svg, />A</);
  assert.match(fig.svg, />B</);
  assert.match(fig.svg, />C</);
  assert.equal(mermaidFigure('').ok, false);
  assert.equal(mermaidFigure('').error, 'The diagram is empty.');
  assert.equal(mermaidFigure('flowchart TD').ok, false);
});

test('sequence diagram draws actors, lifelines and messages', () => {
  const fig = mermaidFigure('sequenceDiagram\n  participant A as You\n  participant B as App\n  A->>B: Open note\n  B-->>A: Show page\n  Note right of A: done');
  assert.equal(fig.ok, true);
  for (const word of ['You', 'App', 'Open note', 'Show page', 'done']) assert.match(fig.svg, new RegExp('>' + word + '<'));
  assert.match(fig.svg, /stroke-dasharray="4 4"/);
  assert.match(fig.svg, /<marker /);
  const loop = mermaidFigure('sequenceDiagram\n  A->>B: start\n  loop Each day\n    A->>A: think\n  end');
  assert.equal(loop.ok, true);
  assert.match(loop.svg, />loop Each day</);
});

test('pie chart and xychart draw bars, lines and legends', () => {
  const pie = mermaidFigure('pie title Kinds\n  "Ideas" : 12\n  "Plans" : 8');
  assert.equal(pie.ok, true);
  assert.match(pie.svg, />Kinds</);
  assert.match(pie.svg, />Ideas</);
  assert.match(pie.svg, /<path /);
  const bar = mermaidFigure('xychart-beta\n  title "Pages"\n  x-axis [Jan, Feb]\n  y-axis 0 --> 10\n  bar [4, 9]');
  assert.equal(bar.ok, true);
  assert.match(bar.svg, />Pages</);
  assert.match(bar.svg, /<rect /);
  assert.match(bar.svg, />Jan</);
  const line = mermaidFigure('xychart-beta\n  line [1, 4, 2, 6]');
  assert.equal(line.ok, true);
  assert.match(line.svg, /<polyline /);
});

test('a diagram type that is not drawn says why', () => {
  const fig = mermaidFigure('journey\n  title A day');
  assert.equal(fig.ok, false);
  assert.match(fig.error, /journey/);
  assert.match(fig.error, /flowchart/);
  assert.match(fig.error, /gantt/);
});

test('mind map draws a root, branches and links', () => {
  const fig = mermaidFigure('mindmap\n  root((A notebook))\n    Pages\n      Words\n      Equations\n    Shapes\n    Files');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'mindmap');
  for (const word of ['A notebook', 'Pages', 'Words', 'Equations', 'Shapes', 'Files']) assert.match(fig.svg, new RegExp('>' + word + '<'));
  assert.match(fig.svg, /<path class="dg-edge"/);
  assert.equal(fig.svg.includes('NaN'), false);
});

test('state diagram draws start and end points and transitions', () => {
  const fig = mermaidFigure('stateDiagram-v2\n  [*] --> Ready\n  Ready --> Editing: type\n  Editing --> Saved: pause\n  Saved --> Editing: type again\n  Saved --> [*]');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'state');
  for (const word of ['Ready', 'Editing', 'Saved', 'type', 'pause', 'type again']) assert.match(fig.svg, new RegExp('>' + word + '<'));
  assert.match(fig.svg, /r="7" fill="currentColor"/);
  assert.match(fig.svg, /class="dg-edge"/);
  assert.equal(mermaidFigure('stateDiagram-v2\n  %% nothing').ok, false);
});

test('quadrant chart draws quadrants, axis ends and points', () => {
  const fig = mermaidFigure('quadrantChart\n  title Ideas to try\n  x-axis Low effort --> High effort\n  y-axis Low value --> High value\n  quadrant-1 Do next\n  quadrant-2 Plan\n  quadrant-3 Skip\n  quadrant-4 Maybe\n  Page links: [0.75, 0.82]\n  Ink tools: [0.58, 0.72]');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'quadrant');
  for (const word of ['Ideas to try', 'Low effort', 'High effort', 'Low value', 'High value', 'Do next', 'Plan', 'Skip', 'Maybe', 'Page links', 'Ink tools']) assert.match(fig.svg, new RegExp('>' + word + '<'));
  assert.match(fig.svg, /<circle /);
  assert.equal(mermaidFigure('quadrantChart\n  title Empty').error, 'The quadrant chart has no points.');
});

test('gantt chart draws sections, tasks and after links', () => {
  const fig = mermaidFigure('gantt\n  title A small project\n  dateFormat YYYY-MM-DD\n  section Make\n  Sketch :done, a1, 2026-10-01, 2d\n  Write :active, a2, after a1, 3d\n  section Review\n  Share :a3, after a2, 1d');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'gantt');
  for (const word of ['A small project', 'Make', 'Sketch', 'Write', 'Review', 'Share', 'Oct 1']) assert.match(fig.svg, new RegExp('>' + word + '<'));
  assert.match(fig.svg, /<rect class="dg-node"/);
  assert.equal(fig.svg.includes('NaN'), false);
  assert.equal(mermaidFigure('gantt\n  title Plan').error, 'The Gantt chart has no tasks.');
});

test('class diagram draws classes, members and relationships', () => {
  const fig = mermaidFigure('classDiagram\n  class Animal {\n    +String name\n    +eat()\n  }\n  Animal <|-- Duck\n  Duck : +swim()\n  Animal *-- Leg : has');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'class');
  for (const word of ['Animal', 'Duck', 'Leg', '+String name', '+eat()', '+swim()', 'has']) assert.match(fig.svg, new RegExp('>' + word.replace(/[+()]/g, '\\$&') + '<'));
  assert.match(fig.svg, /class="dg-edge"/);
  assert.match(fig.svg, /<marker /);
  assert.equal(mermaidFigure('classDiagram\n  %% nothing').ok, false);
});

test('ER diagram draws entities, attributes and cardinality', () => {
  const fig = mermaidFigure('erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  CUSTOMER {\n    string name\n    string email\n  }\n  ORDER {\n    int id PK\n    date created\n  }');
  assert.equal(fig.ok, true);
  assert.equal(fig.kind, 'er');
  for (const word of ['CUSTOMER', 'ORDER', 'places', 'string name', 'int id PK', '||', 'o{']) assert.ok(fig.svg.includes('>' + word + '<'), word);
  assert.match(fig.svg, /class="dg-edge"/);
  assert.equal(fig.svg.includes('NaN'), false);
  assert.equal(mermaidFigure('erDiagram\n  %% nothing').ok, false);
});

test('diagramKind names every diagram type', () => {
  assert.equal(diagramKind('flowchart LR\n  A --> B'), 'flowchart');
  assert.equal(diagramKind('stateDiagram-v2\n  A --> B'), 'state');
  assert.equal(diagramKind('classDiagram\n  A <|-- B'), 'class');
  assert.equal(diagramKind('erDiagram\n  A ||--o{ B : has'), 'er');
  assert.equal(diagramKind('gantt\n  title T'), 'gantt');
  assert.equal(diagramKind('mindmap\n  root'), 'mindmap');
  assert.equal(diagramKind('quadrantChart\n  title T'), 'quadrant');
  assert.equal(diagramKind('journey\n  title T'), '');
});

test('document lines know Equation and Diagram', () => {
  const kinds = DOC_KINDS.map((kind) => kind.v);
  assert.ok(kinds.includes('math'));
  assert.ok(kinds.includes('diagram'));
  assert.equal(DOC_KINDS.find((kind) => kind.v === 'math').label, 'Equation');
  assert.equal(DOC_KINDS.find((kind) => kind.v === 'diagram').label, 'Diagram');
  assert.equal(docTextMax('math'), 4000);
  assert.equal(docTextMax('p'), 400);
});

test('a document keeps long equation and diagram lines and drops the rest at 400', () => {
  const long = 'x'.repeat(900);
  const doc = cleanDoc({
    sections: [
      { id: 'a', kind: 'p', text: long },
      { id: 'b', kind: 'math', text: long },
      { id: 'c', kind: 'diagram', text: long },
      { id: 'd', kind: 'nonsense', text: 'kept as text' },
    ],
  });
  assert.equal(doc.sections[0].text.length, 400);
  assert.equal(doc.sections[1].kind, 'math');
  assert.equal(doc.sections[1].text.length, 900);
  assert.equal(doc.sections[2].kind, 'diagram');
  assert.equal(doc.sections[2].text.length, 900);
  assert.equal(doc.sections[3].kind, 'p');
});

test('Markdown import turns $$ blocks and mermaid fences into figures', () => {
  const markdown = [
    '# Page',
    '',
    '$$',
    'x = \\frac{-b}{2a}',
    '$$',
    '',
    '```mermaid',
    'flowchart LR',
    '  A --> B',
    '```',
    '',
    '$$E = mc^2$$',
    '',
    '- item',
  ].join('\n');
  const sections = sectionsFromText(markdown);
  const kinds = sections.map((sec) => sec.kind);
  assert.ok(kinds.includes('math'));
  assert.ok(kinds.includes('diagram'));
  assert.ok(kinds.includes('bullet'));
  const math = sections.find((sec) => sec.kind === 'math');
  assert.match(math.text, /\\frac\{-b\}\{2a\}/);
  const diagram = sections.find((sec) => sec.kind === 'diagram');
  assert.match(diagram.text, /flowchart LR/);
  assert.match(diagram.text, /A --> B/);
  const single = sections.filter((sec) => sec.kind === 'math').pop();
  assert.equal(single.text, 'E = mc^2');
  // A plain code fence is still code.
  const code = sectionsFromText('```js\nconst a = 1;\n```').map((sec) => sec.kind);
  assert.deepEqual(code, ['code']);
});
