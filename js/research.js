// Research for Syncraft: gather content from open research sources into cards.
// Each source is a small search adapter for a site that lets a browser read it
// (CORS open, no key needed). Each adapter turns its answer into one record
// shape, so a card holds the same sections whatever the source was:
// abstract, authors, subjects, keywords, details and links.
// Pure functions only, so a test can call them with a saved API answer.

export const RESEARCH_FIELDS = [
  { id: 'all', name: 'All subjects' },
  { id: 'computing', name: 'Computing & AI' },
  { id: 'physics', name: 'Physics' },
  { id: 'bio', name: 'Medicine & biology' },
  { id: 'earth', name: 'Earth & environment' },
  { id: 'education', name: 'Education & social' },
  { id: 'data', name: 'Data & software' },
  { id: 'history', name: 'History & books' },
];

const EVERY = ['computing', 'physics', 'bio', 'earth', 'education', 'data', 'history'];

// What Syncraft looks for in a record: the sections a card or a file can hold.
export const CONTENT_FIELDS = [
  { id: 'abstract', name: 'Abstract' },
  { id: 'authors', name: 'Authors' },
  { id: 'subjects', name: 'Subjects' },
  { id: 'keywords', name: 'Keywords' },
  { id: 'details', name: 'Details' },
  { id: 'links', name: 'Links' },
];

// How many results one search asks for, and the most it can keep.
export const RESULT_DEPTHS = [
  { id: 'quick', name: 'Quick — 10 results', single: 10, multi: 3, cap: 30 },
  { id: 'standard', name: 'Standard — 25 results', single: 25, multi: 5, cap: 60 },
  { id: 'deep', name: 'Deep — 50 results', single: 50, multi: 8, cap: 90 },
];

export const DEFAULT_RESULT_DEPTH = 'standard';
export const DEFAULT_MAX_CHARS = 2400;

// How much text Syncraft keeps from each record. Deep keeps the full abstract
// the sources send (up to 4,000 characters); a custom limit allows more.
export const IMPORT_DEPTHS = [
  { id: 'summary', name: 'Summary — no abstract', chars: 0 },
  { id: 'standard', name: 'Standard — abstract up to 2,400 chars', chars: 2400 },
  { id: 'deep', name: 'Deep — full abstract (up to 4,000 chars)', chars: 4000 },
  { id: 'custom', name: 'Custom text limit', chars: -1 },
];

export const RESEARCH_SOURCES = [
  {
    id: 'openalex', name: 'OpenAlex', fields: EVERY,
    about: 'All subjects: papers, books, data, subjects and citation counts.',
  },
  {
    id: 'arxiv', name: 'arXiv', fields: ['computing', 'physics', 'bio', 'data'],
    about: 'Preprints in physics, maths, computing and more. Read through OpenAlex.',
  },
  {
    id: 'crossref', name: 'Crossref', fields: EVERY,
    about: 'All subjects: journal and book records with DOI, venue and authors.',
  },
  {
    id: 's2', name: 'Semantic Scholar', fields: EVERY,
    about: 'All subjects, strong in computing and AI. It can be busy: try again if it says so.',
  },
  {
    id: 'epmc', name: 'Europe PMC', fields: ['bio'],
    about: 'Medicine and life sciences: PubMed, PMC, bioRxiv, medRxiv, PLOS and eLife.',
  },
  {
    id: 'ctgov', name: 'ClinicalTrials.gov', fields: ['bio'],
    about: 'Clinical studies: status, sponsor, conditions, interventions and enrollment.',
  },
  {
    id: 'doaj', name: 'DOAJ', fields: EVERY,
    about: 'Peer-reviewed open-access journals: articles, subjects and journal details.',
  },
  {
    id: 'zenodo', name: 'Zenodo', fields: EVERY,
    about: 'Datasets, software, reports and papers with a DOI.',
  },
  {
    id: 'datacite', name: 'DataCite', fields: EVERY,
    about: 'DOI records for datasets, software and texts from many archives.',
  },
  {
    id: 'hal', name: 'HAL', fields: EVERY,
    about: 'Multidisciplinary open archive: papers, theses and reports.',
  },
  {
    id: 'inspire', name: 'INSPIRE-HEP', fields: ['physics'],
    about: 'High-energy physics: papers, preprints, citations and journal details.',
  },
  {
    id: 'hfpapers', name: 'Hugging Face Papers', fields: ['computing'],
    about: 'AI papers with summaries, keywords and community upvotes.',
  },
  {
    id: 'archive', name: 'Internet Archive', fields: ['history', 'education'],
    about: 'Historical texts, books, audio, video and archived documents.',
  },
  {
    id: 'eric', name: 'ERIC', fields: ['education'],
    about: 'Education research: reports, studies and peer-reviewed status.',
  },
  {
    id: 'usgs', name: 'USGS Publications', fields: ['earth'],
    about: 'Geology, water, biology and environment reports: USGS works, read through OpenAlex.',
  },
  {
    id: 'pubmed', name: 'PubMed', fields: ['bio'],
    about: 'Medicine and life sciences from the U.S. National Library of Medicine: abstracts, MeSH subjects and keywords.',
  },
  {
    id: 'dataverse', name: 'Harvard Dataverse', fields: EVERY,
    about: 'Research data: datasets with authors, subjects, keywords and files.',
  },
  {
    id: 'nasa', name: 'NASA Images', fields: ['computing', 'physics', 'earth', 'history'],
    about: 'Space and Earth images with their descriptions: missions, centers and keywords.',
  },
];

const SOURCE_BY_ID = Object.fromEntries(RESEARCH_SOURCES.map((source) => [source.id, source]));

export function sourceById(id) {
  return SOURCE_BY_ID[id] || null;
}

export function sourcesForField(fieldId) {
  if (!fieldId || fieldId === 'all') return RESEARCH_SOURCES.slice();
  return RESEARCH_SOURCES.filter((source) => source.fields.includes(fieldId));
}

/* ------------------------------------------------------------- small helpers */

function str(value, max = 400) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

function first(value) {
  return Array.isArray(value) ? value[0] : value;
}

function decodeEntities(text) {
  return String(text == null ? '' : text)
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (all, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
    })
    .replace(/&#(\d+);/g, (all, dec) => {
      const n = Number(dec);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' ';
    });
}

export function stripTags(value) {
  const text = decodeEntities(String(value == null ? '' : value)
    .replace(/<\s*(br|\/p|\/div|\/h[1-6]|\/li)\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' '))
    // Some sources send tags as entities (RTS,S/AS01&lt;sub&gt;E&lt;/sub&gt;).
    // Strip only real tags, so "p &lt; 0.05 and q &gt; 1" keeps its words.
    .replace(/<\s*(br|\/p|\/div|\/h[1-6]|\/li)\s*\/?>/gi, ' ')
    .replace(/<\/?[a-zA-Z][a-zA-Z0-9]*(\s[^<>]*)?\/?>/g, ' ');
  return text.replace(/\s+/g, ' ').trim();
}

export function snippet(text, max = 240) {
  const clean = str(text, 4000);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return cut.replace(/\s+\S*$/, '') + '…';
}

export function safeUrl(value) {
  const raw = String(value == null ? '' : value).trim();
  return /^https?:\/\/[^\s"'<>]+$/i.test(raw) ? raw.slice(0, 1500) : '';
}

function doiUrl(doi) {
  const clean = cleanDoi(doi);
  return clean ? 'https://doi.org/' + clean : '';
}

function cleanDoi(value) {
  const raw = String(value == null ? '' : value).trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '');
  return /^10\.\d{4,9}\/\S+$/i.test(raw) ? raw.slice(0, 200) : '';
}

function cleanList(value, max = 12, len = 160) {
  const list = Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
  const out = [];
  const seen = new Set();
  for (const item of list) {
    const text = str(stripTags(item), len);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= max) break;
  }
  return out;
}

function cleanExtra(list) {
  const out = [];
  const seen = new Set();
  for (const item of Array.isArray(list) ? list : []) {
    if (!item) continue;
    const label = str(stripTags(item.label), 40);
    const value = str(stripTags(item.value), 300);
    const key = (label + ':' + value).toLowerCase();
    if (!label || !value || seen.has(key)) continue;
    seen.add(key);
    out.push({ label, value });
    if (out.length >= 10) break;
  }
  return out;
}

function openAccessWord(value) {
  const raw = String(value == null ? '' : value).toLowerCase();
  if (raw === 'yes' || raw === 'true' || raw === 'open' || raw === 'y') return 'yes';
  if (raw === 'no' || raw === 'false' || raw === 'closed' || raw === 'restricted' || raw === 'n') return 'no';
  return '';
}

function makeRecord(sourceId, fields) {
  const meta = SOURCE_BY_ID[sourceId] || { id: sourceId, name: sourceId };
  const f = fields || {};
  const cite = f.citations;
  const citations = cite === null || cite === undefined || cite === '' || !Number.isFinite(Number(cite))
    ? null
    : Math.max(0, Math.round(Number(cite)));
  return {
    source: meta.id,
    sourceName: meta.name,
    id: str(f.id, 160),
    title: str(stripTags(f.title), 500),
    authors: cleanList(f.authors, 60, 160),
    year: str(f.year, 12),
    venue: str(stripTags(f.venue), 240),
    type: str(f.type, 100),
    abstract: str(stripTags(f.abstract), 4000),
    subjects: cleanList(f.subjects, 12, 90),
    keywords: cleanList(f.keywords, 14, 90),
    doi: cleanDoi(f.doi),
    url: safeUrl(f.url) || doiUrl(f.doi),
    pdf: safeUrl(f.pdf),
    citations,
    openAccess: openAccessWord(f.openAccess),
    publisher: str(stripTags(f.publisher), 160),
    language: str(f.language, 24),
    extra: cleanExtra(f.extra),
    fetchedAt: new Date().toISOString(),
  };
}

// OpenAlex sends an abstract as words with places: { "the": [0, 4], ... }.
function abstractFromInverted(index) {
  if (!index || typeof index !== 'object') return '';
  const slots = [];
  for (const [word, places] of Object.entries(index)) {
    if (!Array.isArray(places)) continue;
    for (const place of places) {
      if (Number.isInteger(place) && place >= 0 && place < 20000) slots[place] = word;
    }
  }
  return slots.filter((word) => word != null).join(' ');
}

/* ----------------------------------------------------------------- parsers */

function parseOpenAlex(json, opts = {}) {
  const rows = json && Array.isArray(json.results) ? json.results : [];
  return rows.map((r) => {
    const ids = r.ids || {};
    const topics = Array.isArray(r.topics) ? r.topics : [];
    const concepts = Array.isArray(r.concepts) ? r.concepts : [];
    const loc = r.primary_location || {};
    const src = loc.source || {};
    const bib = r.biblio || {};
    const oa = r.open_access || {};
    const best = r.best_oa_location || {};
    const arxiv = ids.arxiv || '';
    const arxivId = arxiv ? String(arxiv).replace(/^https?:\/\/arxiv\.org\/abs\//i, '') : '';
    const subjects = [
      ...topics.map((t) => t && t.subfield && t.subfield.display_name),
      ...topics.map((t) => t && t.field && t.field.display_name),
      ...topics.map((t) => t && t.domain && t.domain.display_name),
      ...topics.map((t) => t && t.display_name),
      ...concepts.slice(0, 4).map((c) => c && c.display_name),
    ];
    const extra = [];
    if (bib.volume) extra.push({ label: 'Volume', value: bib.volume });
    if (bib.issue) extra.push({ label: 'Issue', value: bib.issue });
    if (bib.first_page) {
      const pages = bib.first_page + (bib.last_page && bib.last_page !== bib.first_page ? '–' + bib.last_page : '');
      extra.push({ label: 'Pages', value: pages });
    }
    if (r.type) extra.push({ label: 'Work type', value: String(r.type).replace(/-/g, ' ') });
    if (oa.oa_status) extra.push({ label: 'Open access status', value: oa.oa_status });
    if (src.issn_l) extra.push({ label: 'ISSN', value: src.issn_l });
    if (arxivId && !opts.preferArxiv) extra.push({ label: 'arXiv', value: arxivId });
    return makeRecord(opts.source || 'openalex', {
      id: String(r.id || ids.openalex || ids.doi || arxivId || '').replace(/^https?:\/\/openalex\.org\//, ''),
      title: r.title || r.display_name || '',
      authors: (r.authorships || []).map((a) => a && a.author && a.author.display_name),
      year: r.publication_year,
      venue: src.display_name || '',
      type: r.type ? String(r.type).replace(/-/g, ' ') : '',
      abstract: abstractFromInverted(r.abstract_inverted_index),
      subjects,
      keywords: (Array.isArray(r.keywords) ? r.keywords : []).map((k) => k && k.display_name),
      doi: r.doi || ids.doi || '',
      url: opts.preferArxiv && arxiv ? arxiv : loc.landing_page_url || doiUrl(r.doi || ids.doi) || r.id,
      pdf: best.pdf_url || loc.pdf_url || oa.oa_url || '',
      citations: r.cited_by_count,
      openAccess: oa.is_oa ? 'yes' : 'no',
      publisher: src.host_organization_name || '',
      language: r.language || '',
      extra,
    });
  });
}

function parseArxiv(json) {
  return parseOpenAlex(json, { source: 'arxiv', preferArxiv: true });
}

function parseCrossref(json) {
  const items = json && json.message && Array.isArray(json.message.items) ? json.message.items : [];
  return items.map((r) => {
    const authors = (Array.isArray(r.author) ? r.author : []).map((a) => a && (a.name || [a.given, a.family].filter(Boolean).join(' ')));
    const issued = r.issued && Array.isArray(r.issued['date-parts']) && r.issued['date-parts'][0] ? r.issued['date-parts'][0][0] : '';
    const links = Array.isArray(r.link) ? r.link : [];
    const pdfLink = links.find((l) => l && (/pdf/i.test(l['content-type'] || '') || /\.pdf($|\?)/i.test(l.URL || '')));
    const licenses = Array.isArray(r.license) ? r.license : [];
    const extra = [];
    if (r.volume) extra.push({ label: 'Volume', value: r.volume });
    if (r.issue) extra.push({ label: 'Issue', value: r.issue });
    if (r.page) extra.push({ label: 'Pages', value: r.page });
    if (Array.isArray(r.ISSN) && r.ISSN[0]) extra.push({ label: 'ISSN', value: r.ISSN[0] });
    if (licenses[0] && licenses[0].URL) extra.push({ label: 'License', value: licenses[0].URL });
    return makeRecord('crossref', {
      id: r.DOI,
      title: Array.isArray(r.title) ? r.title.join(' ') : r.title,
      authors,
      year: issued,
      venue: first(r['container-title']) || '',
      type: r.type ? String(r.type).replace(/-/g, ' ') : '',
      abstract: r.abstract || '',
      subjects: r.subject || [],
      doi: r.DOI,
      url: r.URL || doiUrl(r.DOI),
      pdf: pdfLink && pdfLink.URL,
      citations: r['is-referenced-by-count'],
      openAccess: licenses.length ? 'yes' : '',
      publisher: r.publisher || '',
      extra,
    });
  });
}

function parseSemantic(json) {
  const rows = Array.isArray(json && json.data) ? json.data : [];
  return rows.map((r) => {
    const ext = r.externalIds || {};
    const extra = [];
    if (ext.ArXiv) extra.push({ label: 'arXiv', value: ext.ArXiv });
    if (ext.PubMed) extra.push({ label: 'PubMed', value: ext.PubMed });
    if (ext.CorpusId != null) extra.push({ label: 'Corpus id', value: String(ext.CorpusId) });
    const venue = r.venue || (r.journal && r.journal.name) || (r.publicationVenue && r.publicationVenue.name) || '';
    return makeRecord('s2', {
      id: r.paperId || ext.DOI || ext.ArXiv || '',
      title: r.title || '',
      authors: (r.authors || []).map((a) => a && a.name),
      year: r.year,
      venue,
      type: (Array.isArray(r.publicationTypes) ? r.publicationTypes : []).join(', '),
      abstract: r.abstract || '',
      subjects: r.fieldsOfStudy || [],
      keywords: (r.s2FieldsOfStudy || []).map((f) => f && f.category),
      doi: ext.DOI || '',
      url: r.url || doiUrl(ext.DOI),
      pdf: r.openAccessPdf && r.openAccessPdf.url,
      citations: r.citationCount,
      openAccess: r.openAccessPdf ? 'yes' : '',
      publisher: '',
      extra,
    });
  });
}

function parseEuropePmc(json) {
  const rows = json && json.resultList && Array.isArray(json.resultList.result) ? json.resultList.result : [];
  return rows.map((r) => {
    const authorList = r.authorList && Array.isArray(r.authorList.author) ? r.authorList.author : null;
    const authors = authorList
      ? authorList.map((a) => a.fullName || [a.firstName, a.lastName].filter(Boolean).join(' ') || a.collectiveName)
      : String(r.authorString || '').split(',').map((name) => name.trim());
    const journal = (r.journalInfo && r.journalInfo.journal) || {};
    const full = r.fullTextUrlList && Array.isArray(r.fullTextUrlList.fullTextUrl) ? r.fullTextUrlList.fullTextUrl : [];
    const html = full.find((u) => u && u.url && (/html/i.test(u.documentStyle || '') || /html/i.test(u.site || '')));
    const pdf = full.find((u) => u && u.url && (/pdf/i.test(u.documentStyle || '') || /pdf/i.test(u.site || '') || /\.pdf($|\?)/i.test(u.url)));
    const extra = [];
    if (r.pmid) extra.push({ label: 'PMID', value: r.pmid });
    if (r.pmcid) extra.push({ label: 'PMCID', value: r.pmcid });
    if (r.journalInfo && r.journalInfo.volume) extra.push({ label: 'Volume', value: r.journalInfo.volume });
    if (r.journalInfo && r.journalInfo.issue) extra.push({ label: 'Issue', value: r.journalInfo.issue });
    if (r.pageInfo) extra.push({ label: 'Pages', value: r.pageInfo });
    if (r.source) extra.push({ label: 'Source', value: r.source });
    if (r.firstPublicationDate) extra.push({ label: 'First published', value: r.firstPublicationDate });
    const id = (r.source || '') + ':' + (r.id || r.pmid || r.doi || '');
    const url = html ? html.url : r.pmcid
      ? 'https://www.ncbi.nlm.nih.gov/pmc/articles/' + r.pmcid + '/'
      : r.id ? 'https://europepmc.org/article/' + encodeURIComponent(r.source || 'MED') + '/' + encodeURIComponent(r.id) : '';
    return makeRecord('epmc', {
      id,
      title: r.title || '',
      authors,
      year: r.pubYear,
      venue: journal.title || (r.bookOrReportDetails && r.bookOrReportDetails.publisher) || r.journalTitle || '',
      type: (r.pubTypeList && Array.isArray(r.pubTypeList.pubType) ? r.pubTypeList.pubType : []).join(', ') || r.resultType || '',
      abstract: r.abstractText || '',
      subjects: (r.meshHeadingList && Array.isArray(r.meshHeadingList.meshHeading) ? r.meshHeadingList.meshHeading : []).map((m) => m && m.descriptorName),
      keywords: r.keywordList && Array.isArray(r.keywordList.keyword) ? r.keywordList.keyword : [],
      doi: r.doi || '',
      url,
      pdf: pdf && pdf.url,
      citations: r.citedByCount,
      openAccess: r.isOpenAccess === 'Y' ? 'yes' : r.isOpenAccess === 'N' ? 'no' : '',
      publisher: (r.bookOrReportDetails && r.bookOrReportDetails.publisher) || '',
      language: r.language || '',
      extra,
    });
  });
}

function parseDoaj(json) {
  const rows = json && Array.isArray(json.results) ? json.results : [];
  return rows.map((r) => {
    const b = r.bibjson || {};
    const ids = Array.isArray(b.identifier) ? b.identifier : [];
    const doi = (ids.find((i) => i && i.type === 'doi') || {}).id || '';
    const links = Array.isArray(b.link) ? b.link : [];
    const full = links.find((l) => l && l.type === 'fulltext') || links[0] || {};
    const journal = b.journal || {};
    const extra = [];
    if (journal.volume) extra.push({ label: 'Volume', value: journal.volume });
    if (journal.number) extra.push({ label: 'Issue', value: journal.number });
    if (Array.isArray(journal.issns) && journal.issns.length) extra.push({ label: 'ISSN', value: journal.issns.join(', ') });
    if (b.start_page) extra.push({ label: 'Pages', value: b.start_page + (b.end_page ? '–' + b.end_page : '') });
    const languages = Array.isArray(journal.language) ? journal.language.join(', ') : journal.language || '';
    return makeRecord('doaj', {
      id: doi || full.url || r.id || b.title,
      title: b.title || '',
      authors: (b.author || []).map((a) => a && a.name),
      year: b.year,
      venue: journal.title || '',
      type: 'Journal article',
      abstract: b.abstract || '',
      subjects: (b.subject || []).map((s) => s && s.term),
      keywords: b.keywords || [],
      doi,
      url: full.url || doiUrl(doi),
      pdf: full.url || '',
      citations: null,
      openAccess: 'yes',
      publisher: journal.publisher || '',
      language: languages,
      extra,
    });
  });
}

function parseZenodo(json) {
  const rows = json && json.hits && Array.isArray(json.hits.hits) ? json.hits.hits : [];
  return rows.map((r) => {
    const m = r.metadata || {};
    const links = r.links || {};
    const rawFiles = r.files;
    const files = Array.isArray(rawFiles) ? rawFiles : rawFiles && typeof rawFiles === 'object' ? Object.values(rawFiles).filter((f) => f && f.key) : [];
    const pdfFile = files.find((f) => /\.pdf$/i.test(f.key || ''));
    const extra = [];
    if (m.version) extra.push({ label: 'Version', value: m.version });
    if (m.license && (m.license.id || m.license.title)) extra.push({ label: 'License', value: m.license.id || m.license.title });
    if (files.length) extra.push({ label: 'Files', value: String(files.length) });
    if (m.resource_type && m.resource_type.title) extra.push({ label: 'Resource type', value: m.resource_type.title });
    return makeRecord('zenodo', {
      id: String(r.id || r.doi || ''),
      title: m.title || '',
      authors: (m.creators || []).map((c) => c && c.name),
      year: String(m.publication_date || '').slice(0, 4),
      venue: m.journal || m.meeting || '',
      type: m.resource_type ? (m.resource_type.title || m.resource_type.type || '') : '',
      abstract: m.description || '',
      subjects: (m.subjects || []).map((s) => (typeof s === 'string' ? s : s && s.term)),
      keywords: m.keywords || [],
      doi: r.doi || m.doi || '',
      url: links.self_html || links.html || (r.id ? 'https://zenodo.org/records/' + r.id : ''),
      pdf: pdfFile && pdfFile.links && pdfFile.links.self,
      citations: null,
      openAccess: m.access_right === 'open' ? 'yes' : m.access_right === 'closed' || m.access_right === 'restricted' ? 'no' : '',
      publisher: m.publisher || 'Zenodo',
      language: m.language || '',
      extra,
    });
  });
}

function parseDataCite(json) {
  const rows = json && Array.isArray(json.data) ? json.data : [];
  return rows.map((r) => {
    const a = r.attributes || {};
    const titles = Array.isArray(a.titles) ? a.titles : [];
    const creators = Array.isArray(a.creators) ? a.creators : [];
    const descriptions = Array.isArray(a.descriptions) ? a.descriptions : [];
    const abs = descriptions.find((d) => d && /abstract/i.test(d.descriptionType || '')) || descriptions[0] || {};
    const rights = Array.isArray(a.rightsList) ? a.rightsList : [];
    const extra = [];
    if (a.version) extra.push({ label: 'Version', value: a.version });
    if (a.types && a.types.resourceType) extra.push({ label: 'Resource type', value: a.types.resourceType });
    if (rights[0] && (rights[0].rights || rights[0].rightsUri)) extra.push({ label: 'License', value: rights[0].rights || rights[0].rightsUri });
    if (Array.isArray(a.sizes) && a.sizes[0]) extra.push({ label: 'Size', value: a.sizes.join(', ') });
    if (Array.isArray(a.formats) && a.formats[0]) extra.push({ label: 'Format', value: a.formats.join(', ') });
    return makeRecord('datacite', {
      id: a.doi || r.id || '',
      title: (titles[0] && titles[0].title) || '',
      authors: creators.map((c) => c && (c.name || [c.givenName, c.familyName].filter(Boolean).join(' '))),
      year: a.publicationYear,
      venue: (a.container && a.container.title) || '',
      type: a.types ? (a.types.resourceTypeGeneral || a.types.resourceType || '') : '',
      abstract: abs.description || '',
      subjects: (a.subjects || []).map((s) => s && s.subject),
      doi: a.doi || '',
      url: a.url || doiUrl(a.doi),
      citations: a.citationCount,
      openAccess: rights.length ? 'yes' : '',
      publisher: a.publisher || '',
      language: a.language || '',
      extra,
    });
  });
}

function parseHal(json) {
  const rows = json && json.response && Array.isArray(json.response.docs) ? json.response.docs : [];
  return rows.map((r) => {
    const extra = [];
    const halType = { ART: 'Article', COMM: 'Conference paper', THESE: 'Thesis', HDR: 'Habilitation thesis', REPORT: 'Report', BOOK: 'Book', DOUV: 'Book chapter', UNDEFINED: '' };
    if (r.journalTitle_s) extra.push({ label: 'Journal', value: r.journalTitle_s });
    if (r.volume_s) extra.push({ label: 'Volume', value: r.volume_s });
    if (r.issue_s) extra.push({ label: 'Issue', value: r.issue_s });
    if (r.page_s) extra.push({ label: 'Pages', value: r.page_s });
    if (r.licence_s) extra.push({ label: 'License', value: r.licence_s });
    return makeRecord('hal', {
      id: r.halId_s || r.doiId_s || r.uri_s,
      title: first(r.title_s) || '',
      authors: r.authFullName_s || [],
      year: r.producedDateY_i,
      venue: r.journalTitle_s || '',
      type: halType[String(r.docType_s || '').toUpperCase()] || String(r.docType_s || '').replace(/_/g, ' '),
      abstract: first(r.abstract_s) || '',
      subjects: r.keyword_s || [],
      keywords: [],
      doi: r.doiId_s || '',
      url: r.uri_s || '',
      pdf: r.fileMain_s || '',
      openAccess: 'yes',
      extra,
    });
  });
}

function parseInspire(json) {
  const rows = json && json.hits && Array.isArray(json.hits.hits) ? json.hits.hits : [];
  return rows.map((hit) => {
    const r = hit.metadata || {};
    const pub = (Array.isArray(r.publication_info) ? r.publication_info[0] : r.publication_info) || {};
    const arx = Array.isArray(r.arxiv_eprints) && r.arxiv_eprints[0] ? r.arxiv_eprints[0].value : '';
    const abstracts = Array.isArray(r.abstracts) ? r.abstracts : [];
    const abs = (abstracts.find((a) => a && a.source === 'arXiv') || abstracts[0] || {}).value || '';
    const urls = Array.isArray(r.urls) ? r.urls : [];
    const pdf = urls.find((u) => u && /pdf/i.test(u.description || ''));
    const firstDoi = Array.isArray(r.dois) && r.dois[0] ? r.dois[0].value : '';
    const extra = [];
    if (arx) extra.push({ label: 'arXiv', value: arx });
    if (pub.journal_volume) extra.push({ label: 'Volume', value: pub.journal_volume });
    if (pub.journal_issue) extra.push({ label: 'Issue', value: pub.journal_issue });
    if (pub.artid) extra.push({ label: 'Article', value: pub.artid });
    const url = r.control_number ? 'https://inspirehep.net/literature/' + r.control_number : (urls[0] && urls[0].value) || doiUrl(firstDoi);
    return makeRecord('inspire', {
      id: r.control_number ? String(r.control_number) : arx || firstDoi,
      title: (Array.isArray(r.titles) && r.titles[0] && r.titles[0].title) || '',
      authors: (r.authors || []).map((a) => a && (a.full_name || a.full_name_unicode_normalized)),
      year: String(r.earliest_date || '').slice(0, 4),
      venue: pub.journal_title || '',
      type: (Array.isArray(r.document_type) ? r.document_type : []).join(', '),
      abstract: abs,
      subjects: (r.keywords || []).map((k) => k && k.value),
      doi: firstDoi,
      url,
      pdf: pdf ? pdf.value : (arx ? 'https://arxiv.org/pdf/' + arx : ''),
      citations: r.citation_count,
      openAccess: arx ? 'yes' : '',
      extra,
    });
  });
}

function parseHfPapers(json) {
  const rows = Array.isArray(json) ? json : json && Array.isArray(json.papers) ? json.papers : [];
  return rows.map((item) => {
    const p = (item && item.paper) || item || {};
    const id = p.id || '';
    const extra = [];
    if (p.upvotes != null) extra.push({ label: 'Upvotes', value: String(p.upvotes) });
    const org = p.organization && (p.organization.name || (typeof p.organization === 'string' ? p.organization : ''));
    if (org) extra.push({ label: 'Organization', value: org });
    return makeRecord('hfpapers', {
      id,
      title: p.title || (item && item.title) || '',
      authors: (p.authors || []).map((a) => a && a.name),
      year: String(p.publishedAt || (item && item.publishedAt) || '').slice(0, 4),
      venue: 'Hugging Face Papers',
      type: 'Paper',
      abstract: p.summary || (item && item.summary) || '',
      keywords: p.ai_keywords || [],
      url: id ? 'https://huggingface.co/papers/' + id : '',
      pdf: id ? 'https://arxiv.org/pdf/' + id : '',
      citations: null,
      openAccess: 'yes',
      extra,
    });
  });
}

function parseCtgov(json) {
  const rows = json && Array.isArray(json.studies) ? json.studies : [];
  return rows.map((study) => {
    const p = study.protocolSection || {};
    const idm = p.identificationModule || {};
    const st = p.statusModule || {};
    const sp = p.sponsorCollaboratorsModule || {};
    const de = p.descriptionModule || {};
    const co = p.conditionsModule || {};
    const arm = p.armsInterventionsModule || {};
    const ds = p.designModule || {};
    const nct = idm.nctId || '';
    const phases = Array.isArray(ds.phases) ? ds.phases : [];
    const extra = [];
    if (st.overallStatus) extra.push({ label: 'Status', value: String(st.overallStatus).replace(/_/g, ' ').toLowerCase() });
    if (sp.leadSponsor && sp.leadSponsor.name) extra.push({ label: 'Sponsor', value: sp.leadSponsor.name });
    if (ds.enrollmentInfo && ds.enrollmentInfo.count != null) extra.push({ label: 'Enrollment', value: String(ds.enrollmentInfo.count) });
    if (st.startDateStruct && st.startDateStruct.date) extra.push({ label: 'Start', value: st.startDateStruct.date });
    if (st.completionDateStruct && st.completionDateStruct.date) extra.push({ label: 'Completion', value: st.completionDateStruct.date });
    if (ds.studyType) extra.push({ label: 'Study type', value: String(ds.studyType).replace(/_/g, ' ').toLowerCase() });
    if (idm.acronym) extra.push({ label: 'Acronym', value: idm.acronym });
    return makeRecord('ctgov', {
      id: nct,
      title: idm.briefTitle || idm.officialTitle || '',
      authors: [],
      year: String((st.startDateStruct && st.startDateStruct.date) || '').slice(0, 4),
      venue: (sp.leadSponsor && sp.leadSponsor.name) || '',
      type: ['Clinical study', ...phases.map((x) => String(x).toLowerCase())].join(' · '),
      abstract: de.briefSummary || '',
      subjects: co.conditions || [],
      keywords: co.keywords || (arm.interventions || []).map((i) => i && i.name),
      url: nct ? 'https://clinicaltrials.gov/study/' + nct : '',
      extra,
    });
  });
}

function splitSubjects(value) {
  const raw = Array.isArray(value) ? value : value == null || value === '' ? [] : [value];
  const out = [];
  for (const item of raw) {
    for (const part of String(item == null ? '' : item).split(';')) {
      if (part.trim()) out.push(part.trim());
    }
  }
  return out;
}

function parseArchive(json) {
  const rows = json && json.response && Array.isArray(json.response.docs) ? json.response.docs : [];
  return rows.map((r) => {
    const id = r.identifier;
    const creators = Array.isArray(r.creator) ? r.creator : r.creator ? [r.creator] : [];
    const description = Array.isArray(r.description) ? r.description.join(' ') : r.description || '';
    return makeRecord('archive', {
      id,
      title: first(r.title) || '',
      authors: creators,
      year: first(r.year) || String(first(r.date) || '').slice(0, 4),
      venue: 'Internet Archive',
      type: first(r.mediatype) || '',
      abstract: description,
      subjects: splitSubjects(r.subject),
      url: id ? 'https://archive.org/details/' + encodeURIComponent(id) : '',
      openAccess: '',
    });
  });
}

function parseEric(json) {
  const rows = json && json.response && Array.isArray(json.response.docs) ? json.response.docs : [];
  return rows.map((r) => {
    const extra = [];
    if (r.peerreviewed) extra.push({ label: 'Peer reviewed', value: 'yes' });
    if (r.sourceid) extra.push({ label: 'Source id', value: r.sourceid });
    if (r.url && safeUrl(r.url)) extra.push({ label: 'Full text', value: r.url });
    const types = Array.isArray(r.publicationtype) ? r.publicationtype : r.publicationtype ? [r.publicationtype] : [];
    return makeRecord('eric', {
      id: r.id || '',
      title: r.title || '',
      authors: Array.isArray(r.author) ? r.author : r.author ? [r.author] : [],
      year: r.publicationdateyear,
      venue: r.source || 'ERIC',
      type: types.join(', '),
      abstract: r.description || '',
      subjects: Array.isArray(r.subject) ? r.subject : r.subject ? [r.subject] : [],
      url: r.id ? 'https://eric.ed.gov/?id=' + encodeURIComponent(r.id) : '',
      openAccess: 'yes',
      extra,
    });
  });
}
/* ---------------------------------------------------- PubMed, Dataverse, NASA */

// PubMed sends its records as XML (efetch). These small readers take the words
// out of the tags; they need no browser DOM, so the tests can read them too.
function xmlInner(block, tag) {
  const match = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + tag + '>', 'i').exec(String(block || ''));
  return match ? match[1] : '';
}

function xmlAll(block, tag) {
  const out = [];
  const re = new RegExp('<' + tag + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + tag + '>', 'gi');
  const text = String(block || '');
  let match;
  while ((match = re.exec(text))) out.push(match[1]);
  return out;
}

function xmlAttr(block, tag, attr, value) {
  const re = new RegExp('<' + tag + '\\b[^>]*\\b' + attr + '="' + value + '"[^>]*>([\\s\\S]*?)<\\/' + tag + '>', 'i');
  const match = re.exec(String(block || ''));
  return match ? match[1] : '';
}

function pubmedAuthors(article) {
  const list = xmlInner(article, 'AuthorList');
  const out = [];
  const re = /<Author\b[^>]*>([\s\S]*?)<\/Author>/gi;
  let match;
  while ((match = re.exec(list))) {
    const one = match[1];
    const collective = stripTags(xmlInner(one, 'CollectiveName'));
    if (collective) { out.push(collective); continue; }
    const last = stripTags(xmlInner(one, 'LastName'));
    const fore = stripTags(xmlInner(one, 'ForeName'));
    const initials = stripTags(xmlInner(one, 'Initials'));
    const name = fore && last ? fore + ' ' + last : last ? (initials ? last + ' ' + initials : last) : '';
    if (name) out.push(name);
  }
  return out;
}

export function parsePubmedXml(xml) {
  const blocks = [];
  const re = /<PubmedArticle\b[^>]*>([\s\S]*?)<\/PubmedArticle>/gi;
  const text = String(xml || '');
  let match;
  while ((match = re.exec(text))) blocks.push(match[1]);
  return blocks.map((block) => {
    const citation = xmlInner(block, 'MedlineCitation');
    const article = xmlInner(citation, 'Article');
    const journal = xmlInner(article, 'Journal');
    const issue = xmlInner(journal, 'JournalIssue');
    const pubDate = xmlInner(issue, 'PubDate');
    const pmid = stripTags(xmlInner(citation, 'PMID'));
    const title = stripTags(xmlInner(article, 'ArticleTitle'));
    const abstract = xmlAll(article, 'AbstractText').map((part) => stripTags(part)).filter(Boolean).join(' ');
    const authors = pubmedAuthors(article);
    const journalTitle = stripTags(xmlInner(journal, 'Title'));
    const iso = stripTags(xmlInner(journal, 'ISOAbbreviation'));
    const year = stripTags(xmlInner(pubDate, 'Year')).slice(0, 4)
      || (stripTags(xmlInner(pubDate, 'MedlineDate')).match(/\d{4}/) || [''])[0];
    const volume = stripTags(xmlInner(issue, 'Volume'));
    const issueNo = stripTags(xmlInner(issue, 'Issue'));
    const pages = stripTags(xmlInner(article, 'MedlinePgn'));
    const ids = xmlInner(block, 'ArticleIdList');
    const doi = cleanDoi(xmlAttr(article, 'ELocationID', 'EIdType', 'doi')) || cleanDoi(xmlAttr(ids, 'ArticleId', 'IdType', 'doi'));
    const pmcid = stripTags(xmlAttr(ids, 'ArticleId', 'IdType', 'pmc'));
    const subjects = xmlAll(xmlInner(citation, 'MeshHeadingList'), 'DescriptorName').map((name) => stripTags(name)).filter(Boolean);
    const keywords = xmlAll(citation, 'Keyword').map((name) => stripTags(name)).filter(Boolean);
    const types = xmlAll(article, 'PublicationType').map((name) => stripTags(name)).filter(Boolean);
    const language = stripTags(xmlAll(article, 'Language')[0] || '');
    const extra = [];
    if (pmid) extra.push({ label: 'PMID', value: pmid });
    if (pmcid) extra.push({ label: 'PMCID', value: pmcid });
    if (iso && iso !== journalTitle) extra.push({ label: 'Journal short', value: iso });
    if (volume) extra.push({ label: 'Volume', value: volume });
    if (issueNo) extra.push({ label: 'Issue', value: issueNo });
    if (pages) extra.push({ label: 'Pages', value: pages });
    if (types.length) extra.push({ label: 'Publication type', value: types.join(', ') });
    return makeRecord('pubmed', {
      id: pmid,
      title,
      authors,
      year,
      venue: journalTitle,
      type: types.find((one) => !/^Journal Article$/i.test(one)) || types[0] || 'Journal article',
      abstract,
      subjects,
      keywords,
      doi,
      url: pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/' : '',
      pdf: pmcid ? 'https://www.ncbi.nlm.nih.gov/pmc/articles/' + pmcid + '/' : '',
      citations: null,
      openAccess: pmcid ? 'yes' : '',
      language,
      extra,
    });
  });
}

function parseDataverse(json) {
  const rows = json && json.data && Array.isArray(json.data.items) ? json.data.items : [];
  return rows.map((r) => {
    const extra = [];
    if (r.name_of_dataverse) extra.push({ label: 'Dataverse', value: r.name_of_dataverse });
    if (r.fileCount != null) extra.push({ label: 'Files', value: String(r.fileCount) });
    if (r.versionState) {
      const version = r.majorVersion != null ? 'V' + r.majorVersion + (r.minorVersion != null ? '.' + r.minorVersion : '') : '';
      extra.push({ label: 'Version', value: [String(r.versionState).toLowerCase(), version].filter(Boolean).join(' ') });
    }
    const published = String(r.published_at || '');
    const authors = (Array.isArray(r.authors) ? r.authors : []).map((a) => (typeof a === 'string' ? a : a && (a.name || [a.firstName, a.lastName].filter(Boolean).join(' '))));
    const doi = cleanDoi(String(r.global_id || '').replace(/^doi:/i, '')) || cleanDoi(r.url || '');
    return makeRecord('dataverse', {
      id: r.global_id || r.url || r.name || '',
      title: r.name || '',
      authors,
      year: published.slice(0, 4),
      venue: r.name_of_dataverse || r.publisher || 'Harvard Dataverse',
      type: r.type || 'dataset',
      abstract: r.description || '',
      subjects: Array.isArray(r.subjects) ? r.subjects : [],
      keywords: Array.isArray(r.keywords) ? r.keywords : [],
      doi,
      url: r.url || doiUrl(doi),
      citations: null,
      openAccess: 'yes',
      publisher: r.publisher || 'Harvard Dataverse',
      extra,
    });
  });
}

function parseNasa(json) {
  const rows = json && json.collection && Array.isArray(json.collection.items) ? json.collection.items : [];
  return rows.map((item) => {
    const d = Array.isArray(item && item.data) ? item.data[0] || {} : (item && item.data) || {};
    const id = String(d.nasa_id || '');
    const extra = [];
    if (d.center) extra.push({ label: 'Center', value: d.center });
    if (Array.isArray(d.album) && d.album.length) extra.push({ label: 'Album', value: d.album.join(', ') });
    if (d.location) extra.push({ label: 'Location', value: d.location });
    if (d.photographer) extra.push({ label: 'Photographer', value: d.photographer });
    if (d.secondary_creator) extra.push({ label: 'Second creator', value: d.secondary_creator });
    const links = Array.isArray(item && item.links) ? item.links : [];
    const image = links.find((one) => one && typeof one.href === 'string');
    if (image) extra.push({ label: 'Image', value: safeUrl(String(image.href).replace(/^http:/, 'https:')) || String(image.href) });
    return makeRecord('nasa', {
      id,
      title: d.title || id,
      authors: [d.photographer, d.secondary_creator].filter(Boolean),
      year: String(d.date_created || '').slice(0, 4),
      venue: d.center ? 'NASA · ' + d.center : 'NASA',
      type: 'Image',
      abstract: d.description || d.description_508 || '',
      subjects: Array.isArray(d.keywords) ? d.keywords : [],
      url: id ? 'https://images.nasa.gov/details/' + encodeURIComponent(id) : '',
      openAccess: 'yes',
      publisher: 'NASA',
      extra,
    });
  });
}

const PARSERS = {
  openalex: (json) => parseOpenAlex(json, { source: 'openalex' }),
  arxiv: parseArxiv,
  crossref: parseCrossref,
  s2: parseSemantic,
  epmc: parseEuropePmc,
  ctgov: parseCtgov,
  doaj: parseDoaj,
  zenodo: parseZenodo,
  datacite: parseDataCite,
  hal: parseHal,
  inspire: parseInspire,
  hfpapers: parseHfPapers,
  archive: parseArchive,
  eric: parseEric,
  usgs: (json) => parseOpenAlex(json, { source: 'usgs' }),
  dataverse: parseDataverse,
  nasa: parseNasa,
};

/* ------------------------------------------------------------------ search */

const OPENALEX_SELECT = 'id,doi,title,display_name,publication_year,authorships,primary_location,abstract_inverted_index,topics,concepts,keywords,type,cited_by_count,open_access,best_oa_location,biblio,ids,language';

// The subject filter each source knows: an OpenAlex topic, or the name of the
// field the source itself filters on. Sources not in this map use plain words.
const SUBJECT_NATIVE = {
  openalex: 'topic', arxiv: 'topic', usgs: 'topic',
  epmc: 'mesh', pubmed: 'pubmed', eric: 'subject', archive: 'subject',
  zenodo: 'keywords', doaj: 'doajkeywords', hal: 'keyword_t', inspire: 'keyword',
  datacite: 'datacite', ctgov: 'cond',
};

export function hasSubjectFilter(sourceId) {
  return Boolean(SUBJECT_NATIVE[sourceId]);
}

function cleanText(value, max = 200) {
  return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
}

// A term that goes inside quotes: no quote or backslash can break out of it.
function quoteTerm(value) {
  return String(value == null ? '' : value).replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
}

function normalizeSubject(raw) {
  if (!raw) return null;
  const item = typeof raw === 'string' ? { name: raw } : raw;
  const name = cleanText(item.name, 160);
  if (!name) return null;
  const native = cleanText(item.native, 20).toLowerCase();
  const id = /^[A-Za-z]\d{2,12}$/.test(String(item.id || '')) ? String(item.id) : '';
  return { name, id: native === 'topic' ? id : '', native };
}

// The source's own subject filter for one name, such as MESH:"Malaria".
function subjectExpr(native, name) {
  const term = quoteTerm(name);
  if (!term) return '';
  switch (native) {
    case 'mesh': return 'MESH:"' + term + '"';
    case 'pubmed': return '"' + term + '"[MeSH]';
    case 'subject': return 'subject:"' + term + '"';
    case 'keywords': return 'keywords:"' + term + '"';
    case 'doajkeywords': return 'bibjson.keywords:"' + term + '"';
    case 'keyword_t': return 'keyword_t:"' + term + '"';
    case 'keyword': return 'keyword:"' + term + '"';
    case 'datacite': return 'subjects.subject:"' + term + '"';
    default: return '';
  }
}

function withWords(expr, words) {
  if (!expr) return words;
  return words ? expr + ' AND (' + words + ')' : expr;
}

function pubmedTerm(words, subject) {
  if (!subject) return words;
  const expr = subject.native === 'pubmed' ? subjectExpr('pubmed', subject.name) : '';
  return expr ? withWords(expr, words) : [subject.name, words].filter(Boolean).join(' ');
}

export function searchUrl(sourceId, query, limit = 10, subject = null) {
  const words = cleanText(query, 200);
  const subj = normalizeSubject(subject);
  const n = Math.max(1, Math.min(50, Math.round(Number(limit) || 10)));
  const q = encodeURIComponent(words);
  const openalex = (fixed) => {
    const filter = [fixed, subj && subj.id ? 'primary_topic.id:' + subj.id : ''].filter(Boolean).join(',');
    const search = subj && !subj.id ? [subj.name, words].filter(Boolean).join(' ') : words;
    return 'https://api.openalex.org/works?' + (filter ? 'filter=' + filter + '&' : '')
      + (search ? 'search=' + encodeURIComponent(search) + '&' : '')
      + 'per-page=' + n + '&select=' + OPENALEX_SELECT;
  };
  const native = subj ? (subj.native || SUBJECT_NATIVE[sourceId] || '') : '';
  const expr = subj && native && native !== 'topic' && native !== 'cond' ? subjectExpr(native, subj.name) : '';
  // A subject from a source with its own filter: the filter plus the words.
  // A subject with no filter of its own: its name is searched as words.
  const text = subj ? (expr ? withWords(expr, words) : [subj.name, words].filter(Boolean).join(' ')) : words;
  const e = encodeURIComponent(text);
  switch (sourceId) {
    case 'openalex':
      return openalex('');
    case 'arxiv':
      return openalex('primary_location.source.id:S4306400194');
    case 'usgs':
      return openalex('primary_location.source.host_organization:P4310319934');
    case 'crossref':
      return 'https://api.crossref.org/works?query=' + e + '&rows=' + n
        + '&select=DOI,title,author,abstract,subject,container-title,issued,type,URL,is-referenced-by-count,publisher,volume,issue,page,ISSN,license,link';
    case 's2':
      return 'https://api.semanticscholar.org/graph/v1/paper/search?query=' + e + '&limit=' + n
        + '&fields=title,abstract,year,authors,venue,externalIds,fieldsOfStudy,citationCount,openAccessPdf,publicationTypes,url,publicationVenue,journal,s2FieldsOfStudy,paperId';
    case 'epmc':
      return 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=' + e + '&format=json&pageSize=' + n + '&resultType=core';
    case 'ctgov':
      return 'https://clinicaltrials.gov/api/v2/studies?' + (subj ? 'query.cond=' + encodeURIComponent(subj.name) + '&' : '')
        + (words ? 'query.term=' + q + '&' : '') + 'pageSize=' + n;
    case 'doaj':
      return 'https://doaj.org/api/search/articles/' + e + '?pageSize=' + n;
    case 'zenodo':
      // Zenodo takes at most 25 records in one answer; more come on later pages.
      return 'https://zenodo.org/api/records?q=' + e + '&size=' + Math.min(25, n) + '&sort=bestmatch';
    case 'datacite':
      return 'https://api.datacite.org/dois?query=' + e + '&page%5Bsize%5D=' + n;
    case 'hal':
      return 'https://api.archives-ouvertes.fr/search/?q=' + e + '&wt=json&rows=' + n
        + '&fl=title_s,abstract_s,authFullName_s,producedDateY_i,docType_s,uri_s,keyword_s,domain_s,doiId_s,journalTitle_s,volume_s,issue_s,page_s,halId_s,licence_s,fileMain_s';
    case 'inspire':
      return 'https://inspirehep.net/api/literature?q=' + e + '&size=' + n
        + '&fields=titles,authors,abstracts,earliest_date,arxiv_eprints,dois,publication_info,document_type,citation_count,keywords,urls,control_number';
    case 'hfpapers':
      return 'https://huggingface.co/api/papers/search?q=' + e + '&limit=' + n;
    case 'archive':
      return 'https://archive.org/advancedsearch.php?q=' + e
        + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=date&fl[]=mediatype&fl[]=subject&fl[]=description&rows=' + n + '&page=1&output=json';
    case 'eric':
      return 'https://api.ies.ed.gov/eric/?search=' + e + '&format=json&rows=' + n;
    case 'dataverse':
      return 'https://dataverse.harvard.edu/api/search?q=' + e + '&type=dataset&per_page=' + n;
    case 'nasa':
      return 'https://images-api.nasa.gov/search?q=' + e + '&media_type=image&page_size=' + n;
    case 'pubmed':
      return 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=' + e + '&retmax=' + n + '&retmode=json&sort=relevance';
    default:
      return '';
  }
}

function researchError(meta, error) {
  if (error && error.name === 'AbortError') return meta.name + ' took too long to answer. Try again.';
  if (meta.id === 's2') return 'Semantic Scholar did not answer. It often limits requests: wait a minute, or pick another source.';
  return 'Could not reach ' + meta.name + '. Check your connection, or pick another source.';
}

async function fetchResearch(url, meta, doFetch, init = {}) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 20000) : 0;
  let res;
  try {
    res = await doFetch(url, {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      ...(controller ? { signal: controller.signal } : {}),
      ...init,
    });
  } catch (error) {
    throw new Error(researchError(meta, error));
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!res || !res.ok) {
    const status = res ? res.status : 0;
    if (status === 429) throw new Error(meta.name + ' is busy now (too many requests). Wait a minute, or pick another source.');
    throw new Error(meta.name + ' answered with an error' + (status ? ' (' + status + ')' : '') + '. Try again, or pick another source.');
  }
  return res;
}

async function fetchResearchJson(url, meta, doFetch, init) {
  const res = await fetchResearch(url, meta, doFetch, init);
  try {
    return await res.json();
  } catch (error) {
    throw new Error(meta.name + ' did not send data that Syncraft can read.');
  }
}

async function fetchResearchText(url, meta, doFetch, init) {
  const res = await fetchResearch(url, meta, doFetch, init);
  try {
    return await res.text();
  } catch (error) {
    throw new Error(meta.name + ' did not send data that Syncraft can read.');
  }
}

// PubMed is two steps: find the ids, then read the records as XML.
async function searchPubMed(words, limit, subject, doFetch, meta) {
  const term = pubmedTerm(words, subject);
  if (!term) throw new Error('Type a subject or words to search.');
  const search = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=' + encodeURIComponent(term)
    + '&retmax=' + limit + '&retmode=json&sort=relevance';
  const json = await fetchResearchJson(search, meta, doFetch);
  const ids = json && json.esearchresult && Array.isArray(json.esearchresult.idlist) ? json.esearchresult.idlist.slice(0, limit) : [];
  if (!ids.length) return [];
  const fetchUrl = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pubmed&id=' + encodeURIComponent(ids.join(','))
    + '&rettype=abstract&retmode=xml';
  const xml = await fetchResearchText(fetchUrl, meta, doFetch, { headers: { Accept: 'application/xml, text/xml' } });
  try {
    return parsePubmedXml(xml).slice(0, limit);
  } catch (error) {
    throw new Error(meta.name + ' sent data in a new shape. Syncraft could not read it.');
  }
}

export async function searchSource(sourceId, query, opts = {}) {
  const meta = SOURCE_BY_ID[sourceId];
  if (!meta) throw new Error('That research source is not in this list.');
  const words = cleanText(query, 200);
  const subject = normalizeSubject(opts.subject);
  if (!words && !subject) throw new Error('Type a subject or words to search.');
  const limit = Math.max(1, Math.min(50, Math.round(Number(opts.limit) || 10)));
  const doFetch = opts.fetch || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) throw new Error('This browser cannot fetch the research source.');
  if (sourceId === 'pubmed') return searchPubMed(words, limit, subject, doFetch, meta);
  if (sourceId === 'zenodo') return searchZenodo(words, limit, subject, doFetch, meta);
  const url = searchUrl(sourceId, words, limit, subject);
  const json = await fetchResearchJson(url, meta, doFetch);
  let records;
  try {
    records = PARSERS[sourceId](json);
  } catch (error) {
    throw new Error(meta.name + ' sent data in a new shape. Syncraft could not read it.');
  }
  return records.filter((record) => record && (record.title || record.doi)).slice(0, limit);
}

// Zenodo sends at most 25 records per page, so a deeper search reads more
// pages. A later page that fails leaves the records already found.
async function searchZenodo(words, limit, subject, doFetch, meta) {
  const size = Math.min(25, limit);
  const pages = Math.ceil(limit / size);
  const out = [];
  const seen = new Set();
  for (let page = 1; page <= pages && out.length < limit; page += 1) {
    const url = searchUrl('zenodo', words, size, subject) + '&page=' + page;
    let json;
    try {
      json = await fetchResearchJson(url, meta, doFetch);
    } catch (error) {
      if (page > 1) break;
      throw error;
    }
    let rows;
    try {
      rows = parseZenodo(json);
    } catch (error) {
      throw new Error(meta.name + ' sent data in a new shape. Syncraft could not read it.');
    }
    let added = 0;
    for (const record of rows) {
      if (!record || !(record.title || record.doi)) continue;
      const key = recordKey(record);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(record);
      added += 1;
      if (out.length >= limit) break;
    }
    if (added < size) break;
  }
  return out.slice(0, limit);
}

// Search several sources at once. One source that fails does not stop the
// rest: the answer says how many worked and which did not.
export async function searchAllSources(sourceIds, query, opts = {}) {
  const ids = (Array.isArray(sourceIds) ? sourceIds : []).filter((id) => SOURCE_BY_ID[id]);
  const limit = Math.max(1, Math.min(10, Math.round(Number(opts.limit) || 5)));
  const cap = Math.max(1, Math.min(90, Math.round(Number(opts.cap) || 40)));
  const settled = await Promise.allSettled(ids.map((id) => searchSource(id, query, { ...opts, limit })));
  const lists = [];
  const failed = [];
  let answered = 0;
  settled.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      answered += 1;
      lists.push(result.value);
    } else {
      const reason = result.reason;
      failed.push({ id: ids[i], name: SOURCE_BY_ID[ids[i]].name, message: reason && reason.message ? reason.message : 'Did not answer.' });
    }
  });
  // One round takes the best result of each source, so every source is seen
  // near the top. A record that two sources both send is kept once.
  const records = [];
  const seen = new Set();
  for (let round = 0; round < limit && records.length < cap; round += 1) {
    for (const list of lists) {
      const record = list[round];
      if (!record) continue;
      const key = recordKey(record);
      if (seen.has(key)) continue;
      seen.add(key);
      records.push(record);
      if (records.length >= cap) break;
    }
  }
  return { records, answered, failed, total: ids.length };
}

// The subjects and keywords that the records carry, most common first.
export function subjectsFromRecords(records, max = 12) {
  const counts = new Map();
  const order = [];
  for (const record of Array.isArray(records) ? records : []) {
    if (!record) continue;
    const seen = new Set();
    for (const item of [...(record.subjects || []), ...(record.keywords || [])]) {
      const name = str(item, 80);
      const key = name.toLowerCase();
      if (!name || seen.has(key)) continue;
      seen.add(key);
      if (!counts.has(key)) {
        counts.set(key, { name, count: 0 });
        order.push(key);
      }
      counts.get(key).count += 1;
    }
  }
  return order.map((key) => counts.get(key)).sort((a, b) => b.count - a.count).slice(0, Math.max(1, max));
}

// Find the subjects of one source. OpenAlex topics give a list from the index
// itself; other sources are asked for works in that subject and the subjects
// in those works become the list. Sources with no subject field use words.
export async function lookupSubjects(sourceId, text, opts = {}) {
  const meta = SOURCE_BY_ID[sourceId];
  if (!meta) throw new Error('That research source is not in this list.');
  const words = cleanText(text, 200);
  if (!words) throw new Error('Type a subject word to find subjects.');
  const limit = Math.max(1, Math.min(25, Math.round(Number(opts.limit) || 10)));
  const doFetch = opts.fetch || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) throw new Error('This browser cannot fetch the research source.');
  const native = SUBJECT_NATIVE[sourceId] || '';
  if (native === 'topic') {
    const url = 'https://api.openalex.org/topics?search=' + encodeURIComponent(words) + '&per-page=' + Math.min(10, limit)
      + '&select=id,display_name,works_count,field,subfield,domain';
    const json = await fetchResearchJson(url, meta, doFetch);
    const rows = json && Array.isArray(json.results) ? json.results : [];
    const subjects = [];
    for (const row of rows) {
      const id = String((row && row.id) || '').split('/').pop();
      const name = cleanText(row && row.display_name, 160);
      if (!/^[A-Za-z]\d{2,12}$/.test(id) || !name) continue;
      const note = [row.domain && row.domain.display_name, row.field && row.field.display_name].filter(Boolean).join(' › ').slice(0, 110);
      subjects.push({ id, name, native: 'topic', note, count: Math.max(0, Math.round(Number(row.works_count) || 0)) });
    }
    return { kind: 'topics', subjects: subjects.slice(0, 10), records: [], sourceName: meta.name };
  }
  // The medicine sources use MeSH subjects. The U.S. National Library of
  // Medicine lists the matching descriptors, so the names are real MeSH terms.
  if (sourceId === 'epmc' || sourceId === 'pubmed') {
    const idNative = sourceId === 'pubmed' ? 'pubmed' : 'mesh';
    let mesh = [];
    try {
      const url = 'https://id.nlm.nih.gov/mesh/lookup/descriptor?label=' + encodeURIComponent(words)
        + '&match=contains&limit=' + Math.min(10, limit);
      const json = await fetchResearchJson(url, meta, doFetch);
      for (const row of Array.isArray(json) ? json : []) {
        const name = cleanText(row && row.label, 160);
        const id = String((row && row.resource) || '').split('/').pop();
        if (!name || !/^[A-Za-z]\d+$/.test(id)) continue;
        mesh.push({ id: '', name, native: idNative, note: 'MeSH subject', count: 0 });
      }
    } catch (error) {
      mesh = [];
    }
    if (mesh.length) return { kind: 'mesh', subjects: mesh.slice(0, 10), records: [], sourceName: meta.name };
    // No MeSH list now: read the subjects from works found with the words.
    const works = await searchSource(sourceId, words, { ...opts, limit });
    const found = subjectsFromRecords(works, 12).map((item) => ({ id: '', name: item.name, native: '', note: '', count: item.count }));
    return { kind: 'words', subjects: found, records: works, sourceName: meta.name };
  }
  const records = await searchSource(sourceId, native ? '' : words, {
    ...opts,
    limit,
    subject: native ? { name: words, native, id: '' } : null,
  });
  const subjects = subjectsFromRecords(records, 12).map((item) => ({
    id: '', name: item.name, native, note: '', count: item.count,
  }));
  return { kind: native ? 'subjects' : 'words', subjects, records, sourceName: meta.name };
}

/* --------------------------------------------- content choices and depth */

// The result depth preset by id. An unknown id gets the standard depth.
export function resultDepth(id) {
  return RESULT_DEPTHS.find((one) => one.id === id)
    || RESULT_DEPTHS.find((one) => one.id === DEFAULT_RESULT_DEPTH);
}

// What to look for: every kind is on unless it is turned off. A list of ids
// turns on only those ids.
export function cleanContent(raw) {
  const out = {};
  const list = Array.isArray(raw) ? raw.map((value) => String(value).toLowerCase()) : null;
  for (const field of CONTENT_FIELDS) {
    if (!raw || typeof raw !== 'object') out[field.id] = true;
    else if (list) out[field.id] = list.includes(field.id);
    else out[field.id] = raw[field.id] === undefined ? true : !!raw[field.id];
  }
  return out;
}

// The text limit for one abstract, in characters. 0 means no abstract.
export function cleanMaxChars(value, fallback = DEFAULT_MAX_CHARS) {
  if (value === '' || value === null || value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(20000, Math.round(n)));
}

// The import depth preset that matches a text limit, or 'custom'.
export function importDepthFor(chars) {
  const n = cleanMaxChars(chars);
  const hit = IMPORT_DEPTHS.find((one) => one.id !== 'custom' && one.chars === n);
  return hit ? hit.id : 'custom';
}

// The text limit of an import depth preset. 'custom' keeps the old limit.
export function importChars(id, fallback = DEFAULT_MAX_CHARS) {
  const hit = IMPORT_DEPTHS.find((one) => one.id === id);
  return hit && hit.id !== 'custom' ? hit.chars : cleanMaxChars(fallback);
}

// Cut text to a limit at a word end. null means no cut; 0 means no text.
function cutText(text, max) {
  const clean = String(text == null ? '' : text);
  if (max === null || max === undefined || clean.length <= max) return clean;
  if (max <= 0) return '';
  return clean.slice(0, max).replace(/\s+\S*$/, '') + '…';
}

/* ------------------------------------------------------- cards and sections */

export function recordKey(record) {
  if (!record) return '';
  if (record.doi) return 'doi:' + String(record.doi).toLowerCase();
  return String(record.source || '') + ':' + String(record.id || record.url || record.title || '').toLowerCase();
}

export function authorsLine(authors, max = 3, full = false) {
  const list = (Array.isArray(authors) ? authors : []).map((name) => str(name, 160)).filter(Boolean);
  if (!list.length) return '';
  const cut = Math.max(1, max);
  if (list.length <= cut) return list.join(', ');
  if (full) return list.slice(0, cut).join(', ') + ', and ' + (list.length - cut) + ' more';
  return list.slice(0, cut).join(', ') + ' et al. (' + list.length + ' authors)';
}

// Tags are at most 20 characters in a card, so short subjects and keywords
// come first and a long one is cut at a word, never in the middle of a word.
const TAG_CHARS = 20;

export function recordTags(record) {
  if (!record) return [];
  const out = [];
  const seen = new Set();
  const add = (tag) => {
    const key = tag.toLowerCase();
    if (!tag || seen.has(key)) return;
    seen.add(key);
    out.push(tag);
  };
  const words = [];
  for (const item of [...(record.subjects || []), ...(record.keywords || [])]) {
    const tag = str(item, 60).replace(/[,]+/g, ' ').trim();
    if (!tag) continue;
    if (tag.length <= TAG_CHARS) add(tag);
    else words.push(tag);
    if (out.length >= 8) break;
  }
  for (const word of words) {
    if (out.length >= 8) break;
    const cut = word.slice(0, TAG_CHARS);
    const space = cut.lastIndexOf(' ');
    add((space >= 8 ? cut.slice(0, space) : cut).trim());
  }
  return out.slice(0, 8);
}

export function recordInfo(record) {
  if (!record) return '';
  return [
    record.sourceName || '',
    record.year || '',
    record.citations != null ? record.citations + ' citations' : '',
    record.openAccess === 'yes' ? 'open access' : '',
    record.subjects && record.subjects.length ? record.subjects.length + (record.subjects.length === 1 ? ' subject' : ' subjects') : '',
  ].filter(Boolean).join(' · ').slice(0, 2000);
}

export function collectionInfo(records) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  if (!list.length) return '';
  if (list.length === 1) return recordInfo(list[0]);
  return list.length + ' sources · ' + list.map((record) => [record.sourceName, record.year].filter(Boolean).join(' ')).join(', ').slice(0, 2000);
}

export function recordSource(record) {
  if (!record) return null;
  const author = authorsLine(record.authors, 2).slice(0, 120);
  const title = str(record.title, 200);
  if (!author && !title) return null;
  return { author, title, page: '' };
}

export function recordSections(record, opts = {}) {
  if (!record) return [];
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  // No maxChars means the full abstract. 0 means leave the abstract out.
  const maxChars = o.maxChars === null || o.maxChars === undefined ? null : cleanMaxChars(o.maxChars);
  const out = [];
  if (content.abstract && record.abstract && maxChars !== 0) {
    const text = cutText(record.abstract, maxChars);
    if (text) out.push({ heading: 'Abstract', lines: [text] });
  }
  if (content.authors && record.authors && record.authors.length) out.push({ heading: 'Authors', lines: [authorsLine(record.authors, 12, true)] });
  if (content.subjects && record.subjects && record.subjects.length) out.push({ heading: 'Subjects', lines: [record.subjects.join('; ')] });
  if (content.keywords && record.keywords && record.keywords.length) out.push({ heading: 'Keywords', lines: [record.keywords.join('; ')] });
  if (content.details) {
    const details = [];
    if (record.venue) details.push('Venue: ' + record.venue);
    if (record.type) details.push('Type: ' + record.type);
    if (record.year) details.push('Year: ' + record.year);
    if (record.publisher) details.push('Publisher: ' + record.publisher);
    if (record.doi) details.push('DOI: ' + record.doi);
    if (record.citations != null) details.push('Cited by: ' + record.citations);
    if (record.openAccess) details.push('Open access: ' + record.openAccess);
    if (record.language) details.push('Language: ' + record.language);
    for (const item of Array.isArray(record.extra) ? record.extra : []) {
      const line = item && item.label && item.value ? item.label + ': ' + item.value : '';
      if (line && !details.includes(line)) details.push(line);
    }
    if (details.length) out.push({ heading: 'Details', lines: details });
  }
  if (content.links) {
    const links = [];
    if (record.url) links.push(record.url);
    if (record.pdf && record.pdf !== record.url) links.push('PDF: ' + record.pdf);
    if (links.length) out.push({ heading: 'Links', lines: links });
  }
  return out;
}

// One record as plain text sections, ready for a card body. The abstract is
// kept to a size that lets several records share one card; opts.maxChars sets
// that size (0 leaves the abstract out) and opts.content picks the sections.
export function recordBlock(record, opts = {}) {
  if (!record) return '';
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  const maxChars = o.maxChars === null || o.maxChars === undefined ? DEFAULT_MAX_CHARS : cleanMaxChars(o.maxChars);
  const index = Math.max(0, Math.round(Number(o.index) || 0));
  const head = (index > 1 ? '[' + index + '] ' : '')
    + (record.title || 'Untitled')
    + (record.year ? ' (' + record.year + ')' : '')
    + ' — ' + (record.sourceName || record.source || 'Source');
  const lines = [head];
  if (content.authors && record.authors && record.authors.length) lines.push('Authors: ' + authorsLine(record.authors, 4));
  if (content.links && record.url) lines.push('Source: ' + (record.sourceName || 'Source') + ' — ' + record.url);
  const sections = recordSections(record, { content, maxChars }).filter((sec) => sec.heading !== 'Authors' && sec.heading !== 'Links');
  for (const sec of sections) {
    lines.push('');
    lines.push(sec.heading);
    for (const line of sec.lines) lines.push(line);
  }
  if (content.links && record.pdf && record.pdf !== record.url) {
    lines.push('');
    lines.push('PDF: ' + record.pdf);
  }
  return lines.join('\n').trim();
}

export function researchText(records, opts = {}) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  const o = opts && typeof opts === 'object' ? opts : {};
  return list.map((record, i) => recordBlock(record, { ...o, index: i + 1 })).join('\n\n');
}

// Add a block to a card body. It answers '' when the card has no room left,
// so the caller can say so and keep the old text.
export function joinBlock(base, block, max = 20000) {
  const old = String(base == null ? '' : base).replace(/\s+$/, '');
  const add = String(block == null ? '' : block).trim();
  if (!add) return old;
  const next = old ? old + '\n\n' + add : add;
  return next.length <= max ? next : '';
}

/* ------------------------------------------------------ filters for results */

export function cleanResearchFilters(raw) {
  const f = raw && typeof raw === 'object' ? raw : {};
  const year = Math.round(Number(f.yearFrom) || 0);
  return { openAccess: !!f.openAccess, pdf: !!f.pdf, yearFrom: year > 1000 && year < 3000 ? year : 0 };
}

// Keep the records that pass the filters: open access only, a PDF link, or a
// first year. A record with no year fails a year filter.
export function filterRecords(records, filters) {
  const f = cleanResearchFilters(filters);
  return (Array.isArray(records) ? records : []).filter((record) => {
    if (!record) return false;
    if (f.openAccess && record.openAccess !== 'yes') return false;
    if (f.pdf && !record.pdf) return false;
    if (f.yearFrom) {
      const year = Number(String(record.year || '').slice(0, 4));
      if (!Number.isFinite(year) || year < f.yearFrom) return false;
    }
    return true;
  });
}

/* ------------------------------------------------------- export of records */

export const EXPORT_FORMATS = [
  { id: 'bibtex', name: 'BibTeX (.bib)' },
  { id: 'ris', name: 'RIS (.ris)' },
  { id: 'json', name: 'JSON (.json)' },
  { id: 'markdown', name: 'Markdown (.md)' },
  { id: 'csv', name: 'CSV (.csv)' },
];

const EXPORT_META = {
  bibtex: { ext: 'bib', mime: 'application/x-bibtex' },
  ris: { ext: 'ris', mime: 'application/x-research-info-systems' },
  json: { ext: 'json', mime: 'application/json' },
  markdown: { ext: 'md', mime: 'text/markdown' },
  csv: { ext: 'csv', mime: 'text/csv' },
};

function plainField(value, max = 400) {
  return str(stripTags(value), max).replace(/[{}]/g, ' ').replace(/\s+/g, ' ').trim();
}

function firstWord(value) {
  const word = String(value || '').replace(/^[^A-Za-z0-9]+/, '').match(/[A-Za-z0-9]+/);
  return word ? word[0] : '';
}

function bibtexKey(record) {
  const author = Array.isArray(record.authors) && record.authors[0] ? String(record.authors[0]).trim() : '';
  const last = author ? author.split(/\s+/).pop() : '';
  const raw = [last, String(record.year || '').slice(0, 4), firstWord(record.title || '')].filter(Boolean).join('');
  const key = raw.replace(/[^A-Za-z0-9]/g, '') || 'record';
  return /^[0-9]/.test(key) ? 'r' + key : key;
}

function bibtexType(record) {
  const type = String(record.type || '').toLowerCase();
  if (!type) return record.venue ? 'article' : 'misc';
  if (/dataset|software|image|book|report|thesis|clinical|trial|video|audio|preprint/.test(type)) return 'misc';
  return 'article';
}

function uniqueKeys(list) {
  const used = new Map();
  return list.map((record) => {
    const base = bibtexKey(record);
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    return count ? base + String.fromCharCode(97 + ((count - 1) % 26)) : base;
  });
}

export function toBibtex(records, opts = {}) {
  const list = (Array.isArray(records) ? records : []).filter(Boolean);
  if (!list.length) return '';
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  const maxChars = o.maxChars === null || o.maxChars === undefined ? 1200 : cleanMaxChars(o.maxChars);
  const keys = uniqueKeys(list);
  return list.map((record, index) => {
    const kind = bibtexType(record);
    const fields = [];
    const add = (name, value, max) => {
      const text = plainField(value, max);
      if (text) fields.push('  ' + name + ' = {' + text + '},');
    };
    add('title', record.title, 500);
    if (content.authors) {
      const authors = (Array.isArray(record.authors) ? record.authors : []).map((name) => plainField(name, 160)).filter(Boolean);
      if (authors.length) fields.push('  author = {' + authors.join(' and ') + '},');
    }
    add('year', record.year, 12);
    if (content.details) {
      if (kind === 'article') add('journal', record.venue, 240);
      else add('howpublished', [record.sourceName, record.venue].filter(Boolean).join(' · '), 240);
      add('publisher', record.publisher, 160);
      add('doi', record.doi, 200);
    }
    if (content.links && record.url) {
      const url = str(record.url, 800).replace(/[{}]/g, '');
      if (url) fields.push('  url = {' + url + '},');
    }
    const keywords = [...new Set([
      ...(content.subjects ? record.subjects || [] : []),
      ...(content.keywords ? record.keywords || [] : []),
    ].map((word) => plainField(word, 90)).filter(Boolean))];
    if (keywords.length) fields.push('  keywords = {' + keywords.join(', ') + '},');
    if (content.abstract && maxChars > 0) add('abstract', cutText(record.abstract, maxChars), maxChars + 2);
    return '@' + kind + '{' + keys[index] + ',\n' + fields.join('\n') + '\n}';
  }).join('\n\n') + '\n';
}

function risType(record) {
  const type = String(record.type || '').toLowerCase();
  if (/dataset|data/.test(type)) return 'DATA';
  if (/book/.test(type)) return 'BOOK';
  if (/report/.test(type)) return 'RPRT';
  if (/thesis/.test(type)) return 'THES';
  if (/image|photo|video|audio/.test(type)) return 'GEN';
  if (/article|paper|journal|preprint|clinical|trial|study/.test(type)) return 'JOUR';
  return 'GEN';
}

export function toRis(records, opts = {}) {
  const list = (Array.isArray(records) ? records : []).filter(Boolean);
  if (!list.length) return '';
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  const maxChars = o.maxChars === null || o.maxChars === undefined ? 4000 : cleanMaxChars(o.maxChars);
  return list.map((record) => {
    const lines = ['TY  - ' + risType(record)];
    const add = (tag, value, max = 2000) => {
      const text = str(stripTags(value), max);
      if (text) lines.push(tag + '  - ' + text);
    };
    add('TI', record.title, 500);
    if (content.authors) {
      for (const author of Array.isArray(record.authors) ? record.authors : []) add('AU', author, 160);
    }
    add('PY', record.year, 12);
    if (content.details) {
      if (record.venue) add('JO', record.venue, 240);
      add('PB', record.publisher, 160);
    }
    if (content.abstract && maxChars > 0) add('AB', cutText(record.abstract, maxChars), maxChars + 2);
    for (const word of [...new Set([
      ...(content.subjects ? record.subjects || [] : []),
      ...(content.keywords ? record.keywords || [] : []),
    ])]) add('KW', word, 90);
    if (content.details) {
      add('DO', record.doi, 200);
    }
    if (content.links) {
      add('UR', record.url, 800);
      add('L1', record.pdf, 800);
    }
    if (content.details) add('LA', record.language, 40);
    lines.push('ER  - ');
    return lines.join('\n');
  }).join('\n\n') + '\n';
}

function csvCell(value) {
  const text = String(value == null ? '' : value).replace(/\r?\n/g, ' ').trim();
  return /[",]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function toCsv(records, opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  const head = ['Title', 'Authors', 'Year', 'Venue', 'Type', 'Source', 'DOI', 'URL', 'PDF', 'Citations', 'Open access', 'Publisher', 'Language', 'Subjects', 'Keywords'];
  const rows = (Array.isArray(records) ? records : []).filter(Boolean).map((record) => [
    record.title,
    content.authors ? (record.authors || []).join('; ') : '',
    record.year,
    content.details ? record.venue : '',
    content.details ? record.type : '',
    record.sourceName,
    content.details ? record.doi : '',
    content.links ? record.url : '',
    content.links ? record.pdf : '',
    content.details && record.citations != null ? record.citations : '',
    content.details ? record.openAccess : '',
    content.details ? record.publisher : '',
    content.details ? record.language : '',
    content.subjects ? (record.subjects || []).join('; ') : '',
    content.keywords ? (record.keywords || []).join('; ') : '',
  ].map(csvCell).join(','));
  return '\uFEFF' + [head.join(','), ...rows].join('\r\n') + '\r\n';
}

export function toMarkdown(records, opts = {}) {
  const list = (Array.isArray(records) ? records : []).filter(Boolean);
  if (!list.length) return '';
  const o = opts && typeof opts === 'object' ? opts : {};
  const content = cleanContent(o.content);
  const maxChars = o.maxChars === null || o.maxChars === undefined ? null : cleanMaxChars(o.maxChars);
  return list.map((record) => {
    const head = '## ' + (str(record.title, 500) || 'Untitled')
      + (record.year ? ' (' + record.year + ')' : '')
      + ' — ' + (record.sourceName || record.source || 'Source');
    const parts = [head];
    for (const section of recordSections(record, { content, maxChars })) {
      parts.push('**' + section.heading + '**');
      parts.push(section.lines.map((line) => line.replace(/\*\*/g, '')).join('\n\n'));
    }
    return parts.join('\n\n');
  }).join('\n\n---\n\n') + '\n';
}

// One record with only the chosen kinds of information, for a JSON file.
function pickRecord(record, content, maxChars) {
  const out = { ...record };
  if (!content.abstract || maxChars === 0) delete out.abstract;
  else if (maxChars !== null && out.abstract) out.abstract = cutText(out.abstract, maxChars);
  if (!content.authors) delete out.authors;
  if (!content.subjects) delete out.subjects;
  if (!content.keywords) delete out.keywords;
  if (!content.links) {
    delete out.url;
    delete out.pdf;
  }
  if (!content.details) {
    for (const key of ['venue', 'type', 'publisher', 'doi', 'citations', 'openAccess', 'language', 'extra']) delete out[key];
  }
  return out;
}

export function exportRecords(records, format, opts = {}) {
  const list = (Array.isArray(records) ? records : []).filter(Boolean);
  const id = EXPORT_META[format] ? format : 'bibtex';
  const o = opts && typeof opts === 'object' ? opts : {};
  if (id === 'ris') return toRis(list, o);
  if (id === 'json') {
    const content = cleanContent(o.content);
    const maxChars = o.maxChars === null || o.maxChars === undefined ? null : cleanMaxChars(o.maxChars);
    const picked = list.map((record) => pickRecord(record, content, maxChars));
    return JSON.stringify({ format: 'syncraft-research', version: 1, exportedAt: new Date().toISOString(), count: picked.length, records: picked }, null, 2) + '\n';
  }
  if (id === 'markdown') return toMarkdown(list, o);
  if (id === 'csv') return toCsv(list, o);
  return toBibtex(list, o);
}

export function exportFile(records, format, opts = {}) {
  const id = EXPORT_META[format] ? format : 'bibtex';
  const meta = EXPORT_META[id];
  const stamp = new Date().toISOString().slice(0, 10);
  return { name: 'syncraft-research-' + stamp + '.' + meta.ext, mime: meta.mime, text: exportRecords(records, id, opts) };
}
