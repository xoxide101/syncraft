// Tests for the research gather module: each saved API answer gives records
// with the same shape and sections, and every source builds the right request.
// The fixtures in testdata/research/ are real answers cut down to one or two
// results, so a change in an API shape shows up here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  RESEARCH_SOURCES, RESEARCH_FIELDS, sourceById, sourcesForField, searchUrl, searchSource,
  searchAllSources, lookupSubjects, subjectsFromRecords, hasSubjectFilter, filterRecords,
  cleanResearchFilters, EXPORT_FORMATS, exportRecords, exportFile, toBibtex, toRis, toCsv,
  toMarkdown, parsePubmedXml, recordKey, recordSections, recordBlock, recordTags, recordInfo,
  collectionInfo, recordSource, authorsLine, researchText, joinBlock, snippet, stripTags, safeUrl,
  CONTENT_FIELDS, RESULT_DEPTHS, IMPORT_DEPTHS, resultDepth, cleanContent, cleanMaxChars,
  importDepthFor, importChars,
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

test('PubMed reads search ids and XML records with MeSH subjects and keywords', async () => {
  const xml = readFileSync(new URL('../testdata/research/pubmed.xml', import.meta.url), 'utf8');
  const seen = [];
  const fetchPubmed = async (url) => {
    seen.push(url);
    if (url.includes('esearch.fcgi')) return { ok: true, status: 200, json: async () => ({ esearchresult: { idlist: ['33499692', '14726170', '37086747'] } }) };
    return { ok: true, status: 200, text: async () => xml };
  };
  const rows = await searchSource('pubmed', 'malaria vaccine', { limit: 2, fetch: fetchPubmed });
  assert.match(seen[0], /esearch\.fcgi\?db=pubmed&term=malaria%20vaccine&retmax=2/);
  assert.match(seen[1], /efetch\.fcgi\?db=pubmed&id=33499692%2C14726170&rettype=abstract&retmode=xml/);
  assert.equal(rows.length, 2, 'the limit is kept');
  const [record] = rows;
  assert.equal(record.source, 'pubmed');
  assert.equal(record.sourceName, 'PubMed');
  assert.equal(record.title, 'Correlates of malaria vaccine efficacy.');
  assert.equal(record.year, '2021');
  assert.equal(record.venue, 'Expert review of vaccines');
  assert.equal(record.type, 'Review');
  assert.ok(record.authors.includes('Danielle I Stanisic'));
  assert.ok(record.subjects.includes('Malaria Vaccines'));
  assert.ok(record.keywords.includes('RTS,S'));
  assert.match(record.abstract, /An effective vaccine against malaria/);
  assert.equal(record.doi, '10.1080/14760584.2021.1882309');
  assert.equal(record.url, 'https://pubmed.ncbi.nlm.nih.gov/33499692/');
  assert.ok(record.extra.some((item) => item.label === 'PMID' && item.value === '33499692'));
  assert.ok(record.extra.some((item) => item.label === 'Publication type' && /Review/.test(item.value)));
  const headings = recordSections(record).map((section) => section.heading);
  assert.deepEqual(headings, ['Abstract', 'Authors', 'Subjects', 'Keywords', 'Details', 'Links']);
  const decoded = decodeURIComponent(searchUrl('pubmed', 'transformer', 5, { name: 'Diabetes Mellitus', native: 'pubmed' }));
  assert.match(decoded, /term="Diabetes Mellitus"\[MeSH\] AND \(transformer\)&retmax=5/);
  const meshRows = await searchSource('pubmed', '', { limit: 2, subject: { name: 'Malaria', native: 'pubmed' }, fetch: fetchPubmed });
  assert.equal(meshRows.length, 2, 'a subject alone can be searched');
  const empty = await searchSource('pubmed', 'nothing', { limit: 2, fetch: async () => ({ ok: true, status: 200, json: async () => ({ esearchresult: { idlist: [] } }) }) });
  assert.deepEqual(empty, []);
});

test('Harvard Dataverse and NASA Images give their own details', async () => {
  const [dv] = await gather('dataverse', 'dataverse');
  assert.match(dv.title, /Climatic characterization/);
  assert.equal(dv.year, '2025');
  assert.equal(dv.type, 'dataset');
  assert.ok(dv.authors.includes('Leandro Díaz'));
  assert.ok(dv.doi.startsWith('10.7910/'));
  assert.ok(dv.subjects.includes('Earth and Environmental Sciences'));
  assert.ok(dv.keywords.includes('Argentina'));
  assert.match(dv.url, /^https:\/\/doi\.org\/10\.7910\//);
  assert.ok(dv.extra.some((item) => item.label === 'Files' && item.value === '1'));
  const [na] = await gather('nasa', 'nasa');
  assert.match(na.title, /APOLLO/);
  assert.equal(na.type, 'Image');
  assert.equal(na.year, '2018');
  assert.ok(na.subjects.includes('Apollo'));
  assert.match(na.url, /^https:\/\/images\.nasa\.gov\/details\//);
  assert.ok(na.extra.some((item) => item.label === 'Center' && item.value === 'HQ'));
  assert.ok(na.extra.some((item) => item.label === 'Image' && item.value.startsWith('https://')));
  // These two have no subject field of their own; the rest do.
  assert.equal(hasSubjectFilter('dataverse'), false);
  assert.equal(hasSubjectFilter('nasa'), false);
  assert.ok(hasSubjectFilter('pubmed') && hasSubjectFilter('epmc') && hasSubjectFilter('openalex') && hasSubjectFilter('eric'));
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
    ['eric', 'eric'], ['usgs', 'usgs'], ['dataverse', 'dataverse'], ['nasa', 'nasa'],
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

test('subject search lists OpenAlex topics and filters works by the topic', async () => {
  const out = await lookupSubjects('openalex', 'quantum computing', { fetch: answer(fixture('openalex-topics')) });
  assert.equal(out.kind, 'topics');
  assert.equal(out.records.length, 0);
  const [topic] = out.subjects;
  assert.equal(topic.id, 'T10682');
  assert.equal(topic.name, 'Quantum Computing Algorithms and Architecture');
  assert.equal(topic.native, 'topic');
  assert.equal(topic.count, 88767);
  assert.match(topic.note, /Physical Sciences/);
  const url = searchUrl('openalex', '', 5, topic);
  assert.match(url, /filter=primary_topic\.id:T10682&per-page=5/);
  assert.ok(!/search=/.test(url), 'no words means no search text');
  const both = searchUrl('arxiv', 'transformer', 4, topic);
  assert.match(both, /filter=primary_location\.source\.id:S4306400194,primary_topic\.id:T10682&search=transformer&per-page=4/);
  const usgs = searchUrl('usgs', '', 3, topic);
  assert.match(usgs, /filter=primary_location\.source\.host_organization:P4310319934,primary_topic\.id:T10682&per-page=3/);
  // A topic picked under All sources becomes words on a source that has no topic ids.
  const crossref = decodeURIComponent(searchUrl('crossref', 'graphene', 5, topic));
  assert.match(crossref, /query=Quantum Computing Algorithms and Architecture graphene&rows=5/);
  // A topic name without a valid id is searched as words too.
  assert.match(searchUrl('openalex', 'x', 5, { name: 'Physics', native: 'topic', id: 'bad id' }), /search=Physics%20x&per-page=5/);
});

test('subject search uses each source\'s own subject field, and MeSH for medicine', async () => {
  const epmc = decodeURIComponent(searchUrl('epmc', 'vaccine', 5, { name: 'Malaria', native: 'mesh' }));
  assert.match(epmc, /query=MESH:"Malaria" AND \(vaccine\)&/);
  const eric = decodeURIComponent(searchUrl('eric', 'math', 5, { name: 'Mathematics', native: 'subject' }));
  assert.match(eric, /search=subject:"Mathematics" AND \(math\)&/);
  const archive = decodeURIComponent(searchUrl('archive', '', 5, { name: 'Climate change', native: 'subject' }));
  assert.match(archive, /q=subject:"Climate change"&/);
  const zenodo = decodeURIComponent(searchUrl('zenodo', '', 5, { name: 'climate', native: 'keywords' }));
  assert.match(zenodo, /q=keywords:"climate"&size=5/);
  const doaj = decodeURIComponent(searchUrl('doaj', 'temperature', 5, { name: 'climate change', native: 'doajkeywords' }));
  assert.match(doaj, /\/articles\/bibjson\.keywords:"climate change" AND \(temperature\)\?pageSize=5/);
  const hal = decodeURIComponent(searchUrl('hal', '', 5, { name: 'climate', native: 'keyword_t' }));
  assert.match(hal, /q=keyword_t:"climate"&/);
  const inspire = decodeURIComponent(searchUrl('inspire', 'transformer', 5, { name: 'quantum computing', native: 'keyword' }));
  assert.match(inspire, /q=keyword:"quantum computing" AND \(transformer\)&/);
  const datacite = decodeURIComponent(searchUrl('datacite', '', 5, { name: 'Physics', native: 'datacite' }));
  assert.match(datacite, /query=subjects\.subject:"Physics"&/);
  assert.match(searchUrl('ctgov', 'vaccine', 5, { name: 'Diabetes', native: 'cond' }), /query\.cond=Diabetes&query\.term=vaccine&pageSize=5/);
  assert.equal(searchUrl('ctgov', '', 5, { name: 'Diabetes', native: 'cond' }), 'https://clinicaltrials.gov/api/v2/studies?query.cond=Diabetes&pageSize=5');
  // A quote or backslash inside a subject name cannot break out of the filter.
  assert.match(decodeURIComponent(searchUrl('epmc', '', 5, { name: 'a"b\\c', native: 'mesh' })), /query=MESH:"a b c"&/);
  await assert.rejects(() => searchSource('epmc', '', { fetch: answer({}) }), /Type a subject or words/);
  assert.match(decodeURIComponent(searchUrl('crossref', '', 5, { name: 'Physics' })), /query=Physics&rows=5/);
  assert.match(searchUrl('s2', '', 5, { name: 'Physics' }), /\?query=Physics&limit=5/);
});

test('lookupSubjects reads MeSH names for medicine and subjects in other works', async () => {
  const fromMesh = async (url) => {
    assert.match(url, /^https:\/\/id\.nlm\.nih\.gov\/mesh\/lookup\/descriptor\?label=/);
    return { ok: true, status: 200, json: async () => [{ resource: 'http://id.nlm.nih.gov/mesh/D045663', label: 'Quantum Theory' }, { resource: 'http://id.nlm.nih.gov/mesh/D000099424', label: 'Quantum Computing' }, { resource: 'bad', label: 'No id' }] };
  };
  const mesh = await lookupSubjects('epmc', 'quantum', { fetch: fromMesh });
  assert.equal(mesh.kind, 'mesh');
  assert.deepEqual(mesh.subjects.map((s) => s.name), ['Quantum Theory', 'Quantum Computing']);
  assert.equal(mesh.subjects[0].native, 'mesh');
  assert.equal(mesh.subjects[0].note, 'MeSH subject');
  const pub = await lookupSubjects('pubmed', 'diabetes', { fetch: async (url) => (url.includes('id.nlm.nih.gov') ? { ok: true, status: 200, json: async () => [{ resource: 'http://id.nlm.nih.gov/mesh/D003920', label: 'Diabetes Mellitus' }] } : { ok: false, status: 500 }) });
  assert.equal(pub.subjects[0].name, 'Diabetes Mellitus');
  assert.equal(pub.subjects[0].native, 'pubmed');
  // When the MeSH list fails, PubMed reads subjects from works found with the words.
  const xml = readFileSync(new URL('../testdata/research/pubmed.xml', import.meta.url), 'utf8');
  const fallback = await lookupSubjects('pubmed', 'malaria', {
    fetch: async (url) => {
      if (url.includes('id.nlm.nih.gov')) return { ok: false, status: 500 };
      if (url.includes('esearch')) return { ok: true, status: 200, json: async () => ({ esearchresult: { idlist: ['33499692'] } }) };
      return { ok: true, status: 200, text: async () => xml };
    },
  });
  assert.equal(fallback.kind, 'words');
  assert.ok(fallback.records.length >= 1);
  assert.ok(fallback.subjects.some((s) => s.name === 'Malaria Vaccines'));
  assert.ok(fallback.subjects.every((s) => s.native === ''));
  const eric = await lookupSubjects('eric', 'mathematics', { fetch: answer(fixture('eric')) });
  assert.equal(eric.kind, 'subjects');
  assert.ok(eric.records.length >= 1);
  assert.ok(eric.subjects.some((s) => s.name === 'Electricity'));
  assert.equal(eric.subjects[0].native, 'subject');
  const crossref = await lookupSubjects('crossref', 'transformer', { fetch: answer(fixture('crossref')) });
  assert.equal(crossref.kind, 'words');
  assert.ok(crossref.records.length >= 1);
  await assert.rejects(() => lookupSubjects('openalex', '  ', { fetch: answer({}) }), /Type a subject word/);
  await assert.rejects(() => lookupSubjects('nope', 'x', { fetch: answer({}) }), /not in this list/);
});

test('subjectsFromRecords counts each subject once and sorts by count', () => {
  const rows = subjectsFromRecords([
    { subjects: ['Physics', 'Maths'], keywords: ['physics', 'Quantum'] },
    { subjects: ['maths', 'Physics'], keywords: ['Optics'] },
  ]);
  assert.deepEqual(rows, [{ name: 'Physics', count: 2 }, { name: 'Maths', count: 2 }, { name: 'Quantum', count: 1 }, { name: 'Optics', count: 1 }]);
  assert.equal(subjectsFromRecords(null).length, 0);
  assert.equal(subjectsFromRecords([{ subjects: ['A', 'A', ''] }]).length, 1);
});

test('searchAllSources merges every source, skips repeats, and names failures', async () => {
  const openalex = { results: [{ id: 'W1', title: 'Same paper', doi: '10.1234/same' }, { id: 'W2', title: 'Second paper' }] };
  const fetchFor = async (url) => {
    if (/doaj/.test(url)) return { ok: true, status: 200, json: async () => ({ results: [{ bibjson: { title: 'Same paper', identifier: [{ type: 'doi', id: '10.1234/same' }] } }] }) };
    if (/semanticscholar/.test(url)) throw new TypeError('Failed to fetch');
    return { ok: true, status: 200, json: async () => openalex };
  };
  const out = await searchAllSources(['openalex', 'doaj', 's2'], 'x', { limit: 2, fetch: fetchFor });
  assert.equal(out.total, 3);
  assert.equal(out.answered, 2);
  assert.equal(out.failed.length, 1);
  assert.equal(out.failed[0].id, 's2');
  assert.match(out.failed[0].message, /Semantic Scholar did not answer/);
  assert.equal(out.records.length, 2, 'the DOI that two sources send is kept once');
  assert.deepEqual(out.records.map((r) => r.title), ['Same paper', 'Second paper']);
  const none = await searchAllSources(['s2'], 'x', { fetch: async () => ({ ok: false, status: 429 }) });
  assert.equal(none.records.length, 0);
  assert.match(none.failed[0].message, /Semantic Scholar is busy/);
  assert.equal((await searchAllSources(['nope'], 'x', { fetch: fetchFor })).total, 0);
});

test('filters keep open access, PDF links and newer years', () => {
  const rows = [
    { title: 'A', openAccess: 'yes', pdf: 'https://x/a.pdf', year: '2021' },
    { title: 'B', openAccess: 'no', pdf: '', year: '2015' },
    { title: 'C', openAccess: 'yes', pdf: '', year: '2024' },
    { title: 'D', openAccess: '', pdf: 'https://x/d.pdf' },
  ];
  const titles = (filters) => filterRecords(rows, filters).map((r) => r.title);
  assert.deepEqual(titles({}), ['A', 'B', 'C', 'D']);
  assert.deepEqual(titles(null), ['A', 'B', 'C', 'D']);
  assert.deepEqual(titles({ openAccess: true }), ['A', 'C']);
  assert.deepEqual(titles({ pdf: true }), ['A', 'D']);
  assert.deepEqual(titles({ yearFrom: 2020 }), ['A', 'C']);
  assert.deepEqual(titles({ openAccess: true, pdf: true, yearFrom: '2020' }), ['A']);
  assert.deepEqual(titles({ yearFrom: 'soon' }), ['A', 'B', 'C', 'D']);
  assert.deepEqual(cleanResearchFilters({ yearFrom: 1800, openAccess: 1 }), { openAccess: true, pdf: false, yearFrom: 1800 });
  assert.deepEqual(filterRecords(null, {}), []);
});

test('exports make BibTeX, RIS, CSV, Markdown and JSON files', () => {
  const one = {
    source: 'openalex', sourceName: 'OpenAlex', id: 'W1', title: 'A paper, with "quotes"', year: '2024',
    authors: ['Ada Lovelace', 'Alan Turing'], venue: 'Journal of Things', type: 'article',
    abstract: 'The abstract words.', subjects: ['Physics'], keywords: ['things'], doi: '10.1234/things',
    url: 'https://example.org/paper', pdf: 'https://example.org/paper.pdf', citations: 12, openAccess: 'yes',
    publisher: 'Press', language: 'en', extra: [],
  };
  const data = { source: 'zenodo', sourceName: 'Zenodo', id: '9', title: 'A dataset', year: '2024', authors: ['Ada Lovelace'], type: 'dataset', doi: '10.1234/data', url: 'https://example.org/data' };
  const bib = toBibtex([one, data]);
  assert.match(bib, /^@article\{Lovelace2024A,/);
  assert.match(bib, /title = \{A paper, with "quotes"\},/);
  assert.match(bib, /author = \{Ada Lovelace and Alan Turing\},/);
  assert.match(bib, /journal = \{Journal of Things\},/);
  assert.match(bib, /doi = \{10\.1234\/things\},/);
  assert.match(bib, /keywords = \{Physics, things\},/);
  assert.match(bib, /@misc\{Lovelace2024Aa,/);
  assert.match(bib, /howpublished = \{Zenodo\},/);
  assert.equal(toBibtex([]), '');
  const ris = toRis([one, data]);
  assert.match(ris, /TY  - JOUR\nTI  - A paper, with "quotes"\nAU  - Ada Lovelace\nAU  - Alan Turing\nPY  - 2024\nJO  - Journal of Things/);
  assert.match(ris, /KW  - Physics\nKW  - things\nDO  - 10\.1234\/things\nUR  - https:\/\/example\.org\/paper\nL1  - https:\/\/example\.org\/paper\.pdf/);
  assert.match(ris, /ER  - \n\nTY  - DATA\nTI  - A dataset/);
  assert.equal(toRis([]), '');
  const csv = toCsv([one]);
  assert.ok(csv.startsWith('\uFEFFTitle,Authors,Year,Venue'));
  assert.match(csv, /\r\n"A paper, with ""quotes""",Ada Lovelace; Alan Turing,2024,Journal of Things,article,OpenAlex,/);
  assert.match(csv, /OpenAlex,10\.1234\/things,https:\/\/example\.org\/paper,https:\/\/example\.org\/paper\.pdf,12,yes,Press,en,Physics,things\r\n$/);
  const md = toMarkdown([one, data]);
  assert.match(md, /^## A paper, with "quotes" \(2024\) — OpenAlex\n/);
  assert.match(md, /\*\*Abstract\*\*\n\nThe abstract words\./);
  assert.match(md, /\n---\n\n## A dataset \(2024\) — Zenodo/);
  assert.equal(toMarkdown([]), '');
  const json = JSON.parse(exportRecords([one, data], 'json'));
  assert.equal(json.format, 'syncraft-research');
  assert.equal(json.count, 2);
  assert.equal(json.records[1].title, 'A dataset');
  assert.equal(exportRecords([one], 'nope'), toBibtex([one]), 'an unknown format falls back to BibTeX');
  assert.equal(exportRecords([one], 'ris'), toRis([one]));
  const file = exportFile([one], 'csv');
  assert.match(file.name, /^syncraft-research-\d{4}-\d{2}-\d{2}\.csv$/);
  assert.equal(file.mime, 'text/csv');
  assert.equal(file.text, toCsv([one]));
  assert.match(exportFile([one], 'markdown').name, /\.md$/);
  assert.match(exportFile([one], 'bibtex').name, /\.bib$/);
  assert.equal(EXPORT_FORMATS.length, 5);
});

test('content choices pick the kinds of information in sections, blocks and previews', () => {
  const record = {
    source: 'openalex', sourceName: 'OpenAlex', title: 'A paper', year: '2024', authors: ['Ada Lovelace', 'Alan Turing'],
    venue: 'Journal of Things', doi: '10.1234/things', abstract: 'The abstract words.', subjects: ['Physics'], keywords: ['things'],
    url: 'https://example.org/paper', pdf: 'https://example.org/paper.pdf', extra: [{ label: 'Volume', value: '3' }],
  };
  assert.equal(CONTENT_FIELDS.length, 6);
  assert.deepEqual(Object.keys(cleanContent()), ['abstract', 'authors', 'subjects', 'keywords', 'details', 'links']);
  assert.ok(Object.values(cleanContent()).every(Boolean), 'every kind is on by default');
  assert.deepEqual(cleanContent({ authors: false, links: false }), { abstract: true, authors: false, subjects: true, keywords: true, details: true, links: false });
  assert.deepEqual(cleanContent(['abstract', 'links']), { abstract: true, authors: false, subjects: false, keywords: false, details: false, links: true });
  assert.ok(Object.values(cleanContent('nope')).every(Boolean));
  const headings = (content) => recordSections(record, { content }).map((section) => section.heading);
  assert.deepEqual(headings(), ['Abstract', 'Authors', 'Subjects', 'Keywords', 'Details', 'Links']);
  assert.deepEqual(headings({ authors: false, keywords: false, links: false }), ['Abstract', 'Subjects', 'Details']);
  assert.deepEqual(headings({ abstract: false, subjects: false, details: false }), ['Authors', 'Keywords', 'Links']);
  assert.deepEqual(headings({ abstract: false, authors: false, subjects: false, keywords: false, details: false, links: false }), []);
  const block = recordBlock(record, { content: { abstract: false, subjects: false, details: false, keywords: false, links: false } });
  assert.match(block, /^A paper \(2024\) — OpenAlex\nAuthors: Ada Lovelace, Alan Turing/);
  assert.ok(!/Abstract|Subjects|Details|Source:|PDF:/.test(block));
  assert.ok(!recordBlock(record, { content: { authors: false } }).includes('Authors:'));
  assert.match(recordBlock(record, { content: { links: true } }), /PDF: https:\/\/example\.org\/paper\.pdf$/);
});

test('depth presets set the result limit and the text limit for each abstract', () => {
  assert.deepEqual(RESULT_DEPTHS.map((one) => [one.id, one.single]), [['quick', 10], ['standard', 25], ['deep', 50]]);
  assert.equal(IMPORT_DEPTHS.length, 4);
  assert.equal(resultDepth('deep').single, 50);
  assert.equal(resultDepth('deep').multi, 8);
  assert.equal(resultDepth('deep').cap, 90);
  assert.equal(resultDepth('quick').multi, 3);
  assert.equal(resultDepth('nope').id, 'standard');
  assert.equal(resultDepth(null).id, 'standard');
  assert.equal(cleanMaxChars('3000'), 3000);
  assert.equal(cleanMaxChars(0), 0);
  assert.equal(cleanMaxChars(-5), 0);
  assert.equal(cleanMaxChars(99999), 20000);
  assert.equal(cleanMaxChars('soon'), 2400);
  assert.equal(cleanMaxChars(''), 2400);
  assert.equal(cleanMaxChars(undefined, 10), 10);
  assert.equal(importDepthFor(0), 'summary');
  assert.equal(importDepthFor(2400), 'standard');
  assert.equal(importDepthFor(4000), 'deep');
  assert.equal(importDepthFor(3200), 'custom');
  assert.equal(importChars('summary'), 0);
  assert.equal(importChars('deep'), 4000);
  assert.equal(importChars('custom', 3200), 3200);
  assert.equal(importChars('nope', 1500), 1500);
});

test('the text limit cuts or drops the abstract in sections, blocks and text', () => {
  const long = { source: 'openalex', sourceName: 'OpenAlex', title: 'Long one', abstract: 'word '.repeat(900).trim() };
  const part = recordBlock(long, { maxChars: 60 }).split('Abstract\n')[1];
  assert.ok(part.length <= 62, 'abstract is cut near 60 characters');
  assert.ok(part.endsWith('…'));
  assert.ok(recordBlock(long).split('Abstract\n')[1].length <= 2402, 'the default keeps 2,400 characters');
  assert.ok(recordBlock(long, { maxChars: 4000 }).split('Abstract\n')[1].length > 3000, 'Deep keeps the full abstract');
  assert.equal(recordBlock(long, { maxChars: 0 }), 'Long one — OpenAlex', 'Summary leaves the abstract out');
  assert.deepEqual(recordSections(long, { maxChars: 0 }), []);
  const cut = recordSections(long, { maxChars: 30 })[0].lines[0];
  assert.ok(cut.length <= 31 && cut.endsWith('…'));
  assert.equal(researchText([long, long], { maxChars: 0 }).includes('Abstract'), false);
});

test('a deeper search asks for up to 50 results and reads more Zenodo pages', async () => {
  assert.match(searchUrl('openalex', 'x', 50), /per-page=50/);
  assert.match(searchUrl('zenodo', 'x', 50), /size=25&sort=bestmatch/);
  const seen = [];
  const open = await searchSource('openalex', 'x', {
    limit: 99,
    fetch: async (url) => {
      seen.push(url);
      const results = Array.from({ length: 50 }, (_, i) => ({ id: 'W' + i, title: 'Paper ' + i }));
      return { ok: true, status: 200, json: async () => ({ results }) };
    },
  });
  assert.equal(open.length, 50);
  assert.match(seen[0], /per-page=50/);
  const pages = [];
  const zen = await searchSource('zenodo', 'x', {
    limit: 30,
    fetch: async (url) => {
      pages.push(url);
      const page = /page=(\d+)/.exec(url)[1];
      const start = page === '1' ? 0 : 25;
      const count = page === '1' ? 25 : 5;
      const hits = Array.from({ length: count }, (_, i) => ({ id: start + i + 1, metadata: { title: 'Zen ' + (start + i) }, links: {} }));
      return { ok: true, status: 200, json: async () => ({ hits: { hits } }) };
    },
  });
  assert.equal(pages.length, 2);
  assert.match(pages[0], /size=25/);
  assert.match(pages[1], /size=25/);
  assert.match(pages[1], /page=2/);
  assert.equal(zen.length, 30);
  assert.equal(zen[29].title, 'Zen 29');
  const short = await searchSource('zenodo', 'x', {
    limit: 30,
    fetch: async (url) => {
      if (/page=2/.test(url)) return { ok: false, status: 502 };
      const hits = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, metadata: { title: 'Z ' + i }, links: {} }));
      return { ok: true, status: 200, json: async () => ({ hits: { hits } }) };
    },
  });
  assert.equal(short.length, 25, 'a broken later page keeps the records already found');
});

test('All sources goes deeper by depth: per-source limit and total cap', async () => {
  const fetchFor = async (url) => {
    if (/crossref/.test(url)) {
      const items = Array.from({ length: 8 }, (_, i) => ({ DOI: '10.5555/c' + i, title: ['C paper ' + i] }));
      return { ok: true, status: 200, json: async () => ({ message: { items } }) };
    }
    const tag = /S4306400194/.test(url) ? 'A' : 'O';
    const results = Array.from({ length: 8 }, (_, i) => ({ id: 'W' + i, title: tag + ' paper ' + i }));
    return { ok: true, status: 200, json: async () => ({ results }) };
  };
  const out = await searchAllSources(['openalex', 'arxiv', 'crossref'], 'x', { limit: 8, cap: 5, fetch: fetchFor });
  assert.equal(out.total, 3);
  assert.equal(out.answered, 3);
  assert.equal(out.records.length, 5, 'the cap stops the merge');
  assert.deepEqual(out.records.map((r) => r.title), ['O paper 0', 'A paper 0', 'C paper 0', 'O paper 1', 'A paper 1']);
  const all = await searchAllSources(['openalex', 'arxiv'], 'x', { limit: 8, fetch: fetchFor });
  assert.equal(all.records.length, 16, 'a deeper per-source limit gives more records');
});

test('exports follow the content choices and the text limit', () => {
  const one = {
    source: 'openalex', sourceName: 'OpenAlex', id: 'W1', title: 'A paper', year: '2024',
    authors: ['Ada Lovelace', 'Alan Turing'], venue: 'Journal of Things', type: 'article',
    abstract: 'The abstract words.', subjects: ['Physics'], keywords: ['things'], doi: '10.1234/things',
    url: 'https://example.org/paper', pdf: 'https://example.org/paper.pdf', citations: 12, openAccess: 'yes',
    publisher: 'Press', language: 'en', extra: [],
  };
  const bare = { abstract: false, authors: false, subjects: false, keywords: false, details: false, links: false };
  const bib = toBibtex([one], { content: bare });
  assert.match(bib, /title = \{A paper\},/);
  assert.match(bib, /year = \{2024\},/);
  assert.ok(!/author =|journal =|publisher =|doi =|url =|keywords =|abstract =/.test(bib));
  const found = toBibtex([one], { content: { subjects: false }, maxChars: 8 });
  assert.match(found, /keywords = \{things\},/);
  assert.ok(!/Physics/.test(found));
  assert.match(found, /abstract = \{The…\},/);
  assert.ok(!/abstract =/.test(toBibtex([one], { maxChars: 0 })));
  const ris = toRis([one], { content: bare });
  assert.ok(!/AU  -|JO  -|DO  -|UR  -|L1  -|KW  -|AB  -|PB  -|LA  -/.test(ris));
  assert.match(ris, /TI  - A paper\nPY  - 2024/);
  assert.ok(!/AB  -/.test(toRis([one], { maxChars: 0 })));
  assert.match(toRis([one], { maxChars: 8 }), /AB  - The…\n/);
  const csv = toCsv([one], { content: { authors: false, keywords: false, links: false, details: false } });
  assert.match(csv, /\r\nA paper,,2024,,,OpenAlex,,,,,,,,Physics,\r\n$/);
  assert.match(toCsv([one], { content: { subjects: false } }), /,things\r\n$/);
  const md = toMarkdown([one], { content: { subjects: false }, maxChars: 8 });
  assert.ok(!/\*\*Subjects\*\*/.test(md));
  assert.match(md, /\*\*Abstract\*\*\n\nThe…/);
  assert.ok(!/\*\*Abstract\*\*/.test(toMarkdown([one], { maxChars: 0 })));
  const json = JSON.parse(exportRecords([one], 'json', { content: { links: false, keywords: false, details: false }, maxChars: 10 }));
  const row = json.records[0];
  assert.equal(row.title, 'A paper');
  assert.equal(row.year, '2024');
  assert.equal(row.authors.length, 2);
  assert.equal(row.url, undefined);
  assert.equal(row.pdf, undefined);
  assert.equal(row.keywords, undefined);
  assert.equal(row.doi, undefined);
  assert.equal(row.venue, undefined);
  assert.ok(row.abstract.length <= 11 && row.abstract.endsWith('…'));
  assert.equal(row.subjects.length, 1);
  const summary = JSON.parse(exportRecords([one], 'json', { maxChars: 0 }));
  assert.equal(summary.records[0].abstract, undefined);
  assert.equal(summary.records[0].doi, '10.1234/things', 'JSON keeps details when nothing is turned off');
  const file = exportFile([one], 'bibtex', { content: bare });
  assert.equal(file.text, toBibtex([one], { content: bare }));
  assert.match(file.name, /\.bib$/);
});

test('a research card keeps the search that made it, and drops a broken one', () => {
  const record = { source: 'openalex', sourceName: 'OpenAlex', id: 'W1', title: 'A paper' };
  const kept = cleanResearch({
    sources: [record],
    search: {
      field: 'computing', source: 'all', sourceName: 'All sources', query: 'quantum computing',
      subject: { name: 'Quantum computing', id: 'T12010', native: 'topic', note: 'Physics', count: 42 },
    },
  });
  assert.deepEqual(kept.search, {
    field: 'computing', source: 'all', sourceName: 'All sources', query: 'quantum computing',
    subject: { name: 'Quantum computing', id: 'T12010', native: 'topic', note: 'Physics', count: 42 },
  });
  assert.equal(cleanResearch({ sources: [record] }).search, undefined);
  assert.equal(cleanResearch({ sources: [record], search: { query: 'no source' } }).search, undefined);
  const plain = cleanResearch({
    sources: [record],
    search: { field: 'all', source: 'openalex', sourceName: 'OpenAlex', query: 'quantum', subject: { name: '' } },
  });
  assert.equal(plain.search.subject, null);
  assert.equal(plain.sources.length, 1);
});
