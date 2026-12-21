// Tests for the research gather module: each saved API answer gives records
// with the same shape and sections, and every source builds the right request.
// The fixtures in testdata/research/ are real answers cut down to one or two
// results, so a change in an API shape shows up here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RESEARCH_SOURCES, RESEARCH_FIELDS, sourceById, sourcesForField, searchUrl, searchSource,
  recordKey, recordSections, recordBlock, recordTags, recordInfo, collectionInfo, recordSource,
  authorsLine, researchText, joinBlock, snippet, stripTags, safeUrl,
} from '../js/research.js';
import { cleanResearch, cleanNotes } from '../js/model.js';

const fixture = (name) => JSON.parse(readFileSync(new URL('../testdata/research/' + name + '.json', import.meta.url), 'utf8'));
const answer = (json, check) => async (url, init) => {
  if (check) check(url, init);
  return { ok: true, status: 200, json: async () => json };
};
const gather = (source, name, limit = 5) => searchSource(source, 'transformer', { fetch: answer(fixture(name)), limit });

test('tags sent as entities are cleaned in titles and sections, and math signs stay', async () => {
  assert.equal(stripTags('RTS,S/AS01&lt;sub&gt;E&lt;/sub&gt; malaria vaccine'), 'RTS,S/AS01 E malaria vaccine');
  assert.equal(stripTags('Effect of <i>A</i> &amp; <b>B</b> on cells'), 'Effect of A & B on cells');
  assert.equal(stripTags('p &lt; 0.05 and q &gt; 1'), 'p < 0.05 and q > 1');
  const json = {
    resultList: {
      result: [{
        id: '1', source: 'MED', pmid: '1', pubYear: '2026',
        title: 'Safety of RTS,S/AS01&lt;sub&gt;E&lt;/sub&gt; vaccine',
        abstractText: 'In children &lt; 5 years, &lt;b&gt;risk&lt;/b&gt; fell (p &lt; 0.01).',
        keywordList: { keyword: ['malaria &amp; vaccines', '<i>Plasmodium</i>'] },
      }],
    },
  };
  const [record] = await searchSource('epmc', 'malaria', { fetch: answer(json), limit: 5 });
  assert.equal(record.title, 'Safety of RTS,S/AS01 E vaccine');
  assert.equal(record.abstract, 'In children < 5 years, risk fell (p < 0.01).');
  assert.deepEqual(record.keywords, ['malaria & vaccines', 'Plasmodium']);
});

test('the source list covers the subjects and every source is complete', () => {
  assert.ok(RESEARCH_SOURCES.length >= 15);
  const ids = RESEARCH_SOURCES.map((source) => source.id);
  assert.equal(new Set(ids).size, ids.length, 'source ids are unique');
  const fields = new Set(RESEARCH_FIELDS.map((field) => field.id));
  for (const source of RESEARCH_SOURCES) {
    assert.ok(source.name && source.about, source.id + ' has a name and a note');
    assert.ok(source.fields.length > 0, source.id + ' has a subject');
    for (const field of source.fields) assert.ok(fields.has(field), source.id + ' field ' + field);
    assert.ok(searchUrl(source.id, 'black holes', 5).startsWith('https://'), source.id + ' has a search address');
  }
  assert.equal(sourceById('openalex').name, 'OpenAlex');
  assert.equal(sourceById('nope'), null);
  const physics = sourcesForField('physics').map((source) => source.id);
  assert.ok(physics.includes('inspire') && physics.includes('arxiv'));
  assert.ok(!physics.includes('eric'), 'education is not a physics source');
  assert.equal(sourcesForField('all').length, RESEARCH_SOURCES.length);
});

test('every source fixture gives records with a title, source name and sections', async () => {
  const cases = [
    ['openalex', 'openalex'], ['arxiv', 'openalex'], ['crossref', 'crossref'], ['epmc', 'epmc'],
    ['ctgov', 'ctgov'], ['doaj', 'doaj'], ['zenodo', 'zenodo'], ['datacite', 'datacite'],
    ['hal', 'hal'], ['inspire', 'inspire'], ['hfpapers', 'hfpapers'], ['archive', 'archive'],
    ['eric', 'eric'], ['usgs', 'usgs'],
  ];
  for (const [source, file] of cases) {
    const rows = await gather(source, file);
    assert.ok(rows.length >= 1, source + ' has records');
    const record = rows[0];
    assert.equal(record.source, source);
    assert.equal(record.sourceName, sourceById(source).name);
    assert.ok(record.title.length > 3, source + ' title: ' + record.title);
    const headings = recordSections(record).map((section) => section.heading);
    assert.ok(headings.includes('Details') && headings.includes('Links'), source + ' sections: ' + headings.join(','));
    const block = recordBlock(record);
    assert.ok(block.includes(record.title.slice(0, 16)), source + ' block has the title');
    assert.equal(/undefined|\[object|NaN/.test(block), false, source + ' block is clean');
    assert.ok(record.url === '' || /^https?:\/\//.test(record.url), source + ' url is safe');
    assert.ok(record.pdf === '' || /^https?:\/\//.test(record.pdf), source + ' pdf is safe');
  }
});

test('OpenAlex gives authors, subjects, keywords, DOI, citations and an abstract', async () => {
  const [record] = await gather('openalex', 'openalex');
  assert.equal(record.title, 'Transformer in Transformer');
  assert.equal(record.year, '2021');
  assert.equal(record.doi, '10.48550/arxiv.2103.00112');
  assert.equal(record.citations, 1416);
  assert.equal(record.openAccess, 'yes');
  assert.ok(record.authors.includes('Kai Han'));
  assert.ok(record.subjects.includes('Computer Science'));
  assert.ok(record.keywords.includes('vision transformer'));
  assert.ok(record.abstract.length > 200);
  assert.match(record.url, /^https:\/\//);
  const headings = recordSections(record).map((section) => section.heading);
  assert.deepEqual(headings, ['Abstract', 'Authors', 'Subjects', 'Keywords', 'Details', 'Links']);
});

test('arXiv reads the same works but links to the arXiv page', async () => {
  const [record] = await gather('arxiv', 'openalex');
  assert.equal(record.source, 'arxiv');
  assert.equal(record.sourceName, 'arXiv');
  assert.equal(record.url, 'https://arxiv.org/abs/2103.00112');
  const details = recordSections(record).find((section) => section.heading === 'Details').lines.join(' ');
  assert.match(details, /Work type: conference paper/);
});

test('Semantic Scholar records keep fields of study, the PDF and the external ids', async () => {
  const payload = {
    data: [{
      paperId: 'abc123', title: 'Attention Is All You Need', abstract: 'A new network.', year: 2017,
      authors: [{ name: 'Ashish Vaswani' }, { name: 'Noam Shazeer' }], venue: 'NeurIPS',
      externalIds: { DOI: '10.5555/3295222.3295349', ArXiv: '1706.03762', PubMed: '12345' },
      fieldsOfStudy: ['Computer Science'], s2FieldsOfStudy: [{ category: 'Computer Science' }],
      citationCount: 90000, openAccessPdf: { url: 'https://example.org/paper.pdf' },
      publicationTypes: ['JournalArticle'], url: 'https://www.semanticscholar.org/paper/abc123',
    }],
  };
  const [record] = await searchSource('s2', 'attention', { fetch: answer(payload) });
  assert.equal(record.title, 'Attention Is All You Need');
  assert.equal(record.doi, '10.5555/3295222.3295349');
  assert.deepEqual(record.subjects, ['Computer Science']);
  assert.equal(record.pdf, 'https://example.org/paper.pdf');
  assert.equal(record.openAccess, 'yes');
  assert.equal(record.citations, 90000);
  assert.ok(record.extra.some((item) => item.label === 'arXiv' && item.value === '1706.03762'));
});

test('Europe PMC, Zenodo, ERIC, USGS and the others keep their own details', async () => {
  const [epmc] = await gather('epmc', 'epmc');
  assert.match(epmc.title, /RNA-RNA Interaction/);
  assert.ok(epmc.authors.includes('Ramachandran A'));
  assert.ok(epmc.subjects.includes('RNA'));
  assert.equal(epmc.doi, '10.1007/978-1-0716-5567-2_17');
  assert.ok(epmc.url.startsWith('https://europepmc.org/article/') || epmc.url.startsWith('https://www.ncbi.nlm.nih.gov/pmc/'));
  const [zenodo] = await gather('zenodo', 'zenodo');
  assert.equal(zenodo.title, 'Abstract Machines Workshop');
  assert.equal(zenodo.doi, '10.5281/zenodo.6786796');
  assert.equal(zenodo.openAccess, 'yes');
  assert.equal(zenodo.url, 'https://zenodo.org/records/6786796');
  const [eric] = await gather('eric', 'eric');
  assert.equal(eric.url, 'https://eric.ed.gov/?id=ED099507');
  assert.equal(eric.year, '1972');
  assert.ok(eric.subjects.includes('Electricity'));
  const [usgs] = await gather('usgs', 'usgs');
  assert.match(usgs.title, /Sediment and nutrient/);
  assert.equal(usgs.year, '1996');
  assert.equal(usgs.type, 'report');
  assert.equal(usgs.sourceName, 'USGS Publications');
  assert.match(usgs.url, /^https:\/\//);
  assert.equal(usgs.pdf === '' || usgs.pdf.startsWith('https://'), true);
  const [ctgov] = await gather('ctgov', 'ctgov');
  assert.equal(ctgov.url, 'https://clinicaltrials.gov/study/NCT07593560');
  assert.ok(ctgov.subjects.includes('Scoliosis'));
  assert.ok(ctgov.extra.some((item) => item.label === 'Status'));
  const [hal] = await gather('hal', 'hal');
  assert.equal(hal.type, 'Article');
  assert.ok(hal.doi.startsWith('10.'));
  const [inspire] = await gather('inspire', 'inspire');
  assert.equal(inspire.url, 'https://inspirehep.net/literature/3196435');
  assert.equal(inspire.type, 'article');
  assert.ok(inspire.extra.some((item) => item.label === 'Volume' && item.value === '36'));
  const [hf] = await gather('hfpapers', 'hfpapers');
  assert.equal(hf.url, 'https://huggingface.co/papers/2004.05150');
  assert.ok(hf.keywords.includes('self-attention'));
});

test('searchSource builds each request and keeps only the asked number of records', async () => {
  let asked = '';
  const rows = await searchSource('openalex', '  black   holes ', {
    limit: 3,
    fetch: answer(fixture('openalex'), (url, init) => {
      asked = url;
      assert.equal(init.credentials, 'omit');
      assert.equal(init.headers.Accept, 'application/json');
    }),
  });
  assert.equal(asked, searchUrl('openalex', 'black holes', 3));
  assert.match(asked, /search=black%20holes/);
  assert.match(asked, /per-page=3/);
  assert.equal(rows.length, 1, 'the fixture holds one record');
  assert.match(searchUrl('arxiv', 'x', 4), /primary_location\.source\.id:S4306400194/);
  assert.match(searchUrl('s2', 'x'), /^https:\/\/api\.semanticscholar\.org\/graph\/v1\/paper\/search\?query=x/);
  assert.match(searchUrl('epmc', 'x'), /europepmc/);
  assert.match(searchUrl('doaj', 'a b'), /\/api\/search\/articles\/a%20b\?pageSize=10/);
  assert.match(searchUrl('datacite', 'x'), /page%5Bsize%5D=10/);
  assert.match(searchUrl('archive', 'x'), /output=json/);
  assert.match(searchUrl('ctgov', 'x'), /clinicaltrials\.gov\/api\/v2\/studies/);
});

test('searchSource says what went wrong in plain words', async () => {
  await assert.rejects(() => searchSource('openalex', '   ', { fetch: answer({}) }), /Type a subject or words/);
  await assert.rejects(() => searchSource('nope', 'x', { fetch: answer({}) }), /not in this list/);
  await assert.rejects(() => searchSource('openalex', 'x', { fetch: async () => { throw new TypeError('offline'); } }), /Could not reach OpenAlex/);
  await assert.rejects(() => searchSource('s2', 'x', { fetch: async () => ({ ok: false, status: 429 }) }), /Semantic Scholar is busy/);
  await assert.rejects(() => searchSource('s2', 'x', { fetch: async () => { throw new TypeError('Failed to fetch'); } }), /Semantic Scholar did not answer/);
  await assert.rejects(() => searchSource('openalex', 'x', { fetch: async () => ({ ok: false, status: 500 }) }), /answered with an error \(500\)/);
  await assert.rejects(() => searchSource('openalex', 'x', { fetch: async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('html'); } }) }), /did not send data/);
  const empty = await searchSource('openalex', 'nothing', { fetch: answer({ results: [] }) });
  assert.deepEqual(empty, []);
});

test('authorsLine, snippet, stripTags and safeUrl keep text short and links safe', () => {
  assert.equal(authorsLine([], 3), '');
  assert.equal(authorsLine(['Ada Lovelace', 'Alan Turing'], 3), 'Ada Lovelace, Alan Turing');
  assert.equal(authorsLine(['A', 'B', 'C'], 2), 'A, B et al. (3 authors)');
  assert.equal(authorsLine(['A', 'B', 'C', 'D'], 2, true), 'A, B, and 2 more');
  assert.equal(snippet('one two three four five', 9), 'one two…');
  assert.equal(snippet('short', 20), 'short');
  assert.equal(stripTags('<jats:p>Hello <b>world</b> &amp; all</jats:p>'), 'Hello world & all');
  assert.equal(snippet(stripTags('<p>Hello&nbsp;there</p>')), 'Hello there');
  assert.equal(safeUrl('https://example.org/a?b=1'), 'https://example.org/a?b=1');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,<b>'), '');
  assert.equal(safeUrl(''), '');
});

test('a record makes tags, info, a source line, sections and one text block', () => {
  const record = {
    source: 'openalex', sourceName: 'OpenAlex', id: 'W1', title: 'A paper on things', year: '2024',
    authors: ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson'], venue: 'Journal of Things',
    type: 'article', abstract: 'The abstract words.', subjects: ['Physics', 'Computer Science'],
    keywords: ['things', 'computer science', 'machines'], doi: '10.1234/things', url: 'https://example.org/paper',
    pdf: 'https://example.org/paper.pdf', citations: 12, openAccess: 'yes', publisher: 'Press', language: 'en',
    extra: [{ label: 'Volume', value: '3' }, { label: 'Volume', value: '3' }],
  };
  assert.deepEqual(recordTags(record), ['Physics', 'Computer Science', 'things', 'machines']);
  assert.equal(recordTags(record).length <= 8, true);
  const longTags = recordTags({
    subjects: ['Computer Vision and Pattern Recognition', 'Transportation engineering'],
    keywords: ['Short', 'Deep learning for everything'],
  });
  assert.deepEqual(longTags, ['Short', 'Computer Vision and', 'Transportation', 'Deep learning for'].slice(0, 8));
  const many = recordTags({ subjects: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'A9', 'A10'], keywords: [] });
  assert.equal(many.length, 8);
  assert.equal(recordInfo(record), 'OpenAlex · 2024 · 12 citations · open access · 2 subjects');
  assert.deepEqual(recordSource(record), { author: 'Ada Lovelace, Alan Turing et al. (4 authors)', title: 'A paper on things', page: '' });
  assert.equal(recordKey(record), 'doi:10.1234/things');
  assert.equal(recordKey({ source: 'eric', id: 'ED1', title: 'T' }), 'eric:ed1');
  const sections = recordSections(record);
  assert.deepEqual(sections.map((section) => section.heading), ['Abstract', 'Authors', 'Subjects', 'Keywords', 'Details', 'Links']);
  assert.equal(sections.find((s) => s.heading === 'Authors').lines[0], 'Ada Lovelace, Alan Turing, Grace Hopper, Katherine Johnson');
  const details = sections.find((s) => s.heading === 'Details').lines;
  assert.ok(details.includes('Venue: Journal of Things'));
  assert.ok(details.includes('DOI: 10.1234/things'));
  assert.ok(details.includes('Cited by: 12'));
  assert.ok(details.includes('Volume: 3'));
  assert.equal(details.filter((line) => line === 'Volume: 3').length, 1, 'an extra line is not repeated');
  assert.deepEqual(sections.find((s) => s.heading === 'Links').lines, ['https://example.org/paper', 'PDF: https://example.org/paper.pdf']);
  const block = recordBlock(record);
  assert.match(block, /^A paper on things \(2024\) — OpenAlex/);
  assert.match(block, /Authors: Ada Lovelace, Alan Turing, Grace Hopper, Katherine Johnson/);
  assert.match(block, /Source: OpenAlex — https:\/\/example\.org\/paper/);
  assert.match(block, /Abstract\nThe abstract words\./);
  assert.match(block, /VOLUME|Volume: 3/);
  assert.ok(block.endsWith('PDF: https://example.org/paper.pdf'));
  assert.equal(recordSections({}).length, 0);
  assert.equal(recordBlock({ title: 'Only a title' }), 'Only a title — Source');
});

test('a long abstract is cut in the card block and extra records are numbered', () => {
  const long = { source: 'openalex', sourceName: 'OpenAlex', title: 'Long one', abstract: 'word '.repeat(900).trim() };
  const block = recordBlock(long);
  const abstractPart = block.split('Abstract\n')[1].split('\n\n')[0];
  assert.ok(abstractPart.length <= 2402, 'abstract is cut to 2400 characters');
  assert.ok(abstractPart.endsWith('…'));
  const short = { source: 'epmc', sourceName: 'Europe PMC', title: 'Short one', year: '2020', url: 'https://example.org/s' };
  const text = researchText([long, short]);
  assert.match(text, /\n\n\[2\] Short one \(2020\) — Europe PMC/);
  assert.equal(collectionInfo([long]).startsWith('OpenAlex'), true);
  assert.equal(collectionInfo([long, short, long]), '3 sources · OpenAlex, Europe PMC 2020, OpenAlex');
  assert.equal(collectionInfo([]), '');
});

test('joinBlock adds a record after the old text and refuses when the card is full', () => {
  assert.equal(joinBlock('First block.', 'Second block.'), 'First block.\n\nSecond block.');
  assert.equal(joinBlock('', 'Only block.'), 'Only block.');
  assert.equal(joinBlock('Keep.', '   '), 'Keep.');
  assert.equal(joinBlock('12345', '67890', 12), '12345\n\n67890');
  assert.equal(joinBlock('12345', '67890', 11), '', 'no room means the old text stays safe');
});

test('cleanResearch keeps safe records, drops bad links and repeats, and cleanNotes keeps it', () => {
  const raw = {
    sources: [
      {
        source: 'openalex', sourceName: 'OpenAlex', title: '  A   paper ', authors: ['Ada', 'ada', ''],
        url: 'javascript:alert(1)', pdf: 'https://example.org/a.pdf', doi: 'https://doi.org/10.1234/abc',
        citations: '7', openAccess: 'yes', subjects: ['Physics'], extra: [{ label: 'Volume', value: '2' }],
        fetchedAt: '2026-12-21T10:00:00.000Z', unknown: 'drop me',
      },
      { source: 'crossref', sourceName: 'Crossref', title: 'Same paper, other source', doi: '10.1234/ABC', url: 'https://example.org/b' },
      { source: 'eric', sourceName: 'ERIC', title: '', doi: '', url: '' },
      null,
      'text',
    ],
  };
  const clean = cleanResearch(raw);
  assert.equal(clean.sources.length, 1, 'the same DOI from two sources is one record');
  const record = clean.sources[0];
  assert.equal(record.title, 'A paper');
  assert.deepEqual(record.authors, ['Ada']);
  assert.equal(record.url, '');
  assert.equal(record.pdf, 'https://example.org/a.pdf');
  assert.equal(record.doi, '10.1234/abc');
  assert.equal(record.citations, 7);
  assert.equal(record.fetchedAt, '2026-12-21T10:00:00.000Z');
  assert.equal(record.unknown, undefined);
  assert.deepEqual(record.extra, [{ label: 'Volume', value: '2' }]);
  assert.equal(cleanResearch({ sources: [] }), null);
  assert.equal(cleanResearch(null), null);
  assert.equal(cleanResearch({ sources: [{ title: 'Many', url: 'https://example.org/x' }] }).sources[0].openAccess, '');
  assert.equal(cleanResearch({ sources: [{ title: 'X', url: 'https://example.org/x', citations: -4 }] }).sources[0].citations, 0);
  assert.equal(cleanResearch({ sources: [{ title: 'X', url: 'https://example.org/x', citations: 'many' }] }).sources[0].citations, null);
  const [note] = cleanNotes([{ id: 'n1', title: 'Research card', research: raw }]);
  assert.equal(note.research.sources.length, 1);
  assert.equal(note.research.sources[0].title, 'A paper');
  const [plain] = cleanNotes([{ id: 'n2', title: 'Plain card' }]);
  assert.equal(plain.research, null);
});
