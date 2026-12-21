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
};

/* ------------------------------------------------------------------ search */

const OPENALEX_SELECT = 'id,doi,title,display_name,publication_year,authorships,primary_location,abstract_inverted_index,topics,concepts,keywords,type,cited_by_count,open_access,best_oa_location,biblio,ids,language';

export function searchUrl(sourceId, query, limit = 10) {
  const q = encodeURIComponent(String(query == null ? '' : query).trim());
  const n = Math.max(1, Math.min(25, Math.round(Number(limit) || 10)));
  switch (sourceId) {
    case 'openalex':
      return 'https://api.openalex.org/works?search=' + q + '&per-page=' + n + '&select=' + OPENALEX_SELECT;
    case 'arxiv':
      return 'https://api.openalex.org/works?filter=primary_location.source.id:S4306400194&search=' + q + '&per-page=' + n + '&select=' + OPENALEX_SELECT;
    case 'crossref':
      return 'https://api.crossref.org/works?query=' + q + '&rows=' + n
        + '&select=DOI,title,author,abstract,subject,container-title,issued,type,URL,is-referenced-by-count,publisher,volume,issue,page,ISSN,license,link';
    case 's2':
      return 'https://api.semanticscholar.org/graph/v1/paper/search?query=' + q + '&limit=' + n
        + '&fields=title,abstract,year,authors,venue,externalIds,fieldsOfStudy,citationCount,openAccessPdf,publicationTypes,url,publicationVenue,journal,s2FieldsOfStudy,paperId';
    case 'epmc':
      return 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=' + q + '&format=json&pageSize=' + n + '&resultType=core';
    case 'ctgov':
      return 'https://clinicaltrials.gov/api/v2/studies?query.term=' + q + '&pageSize=' + n;
    case 'doaj':
      return 'https://doaj.org/api/search/articles/' + q + '?pageSize=' + n;
    case 'zenodo':
      return 'https://zenodo.org/api/records?q=' + q + '&size=' + n + '&sort=bestmatch';
    case 'datacite':
      return 'https://api.datacite.org/dois?query=' + q + '&page%5Bsize%5D=' + n;
    case 'hal':
      return 'https://api.archives-ouvertes.fr/search/?q=' + q + '&wt=json&rows=' + n
        + '&fl=title_s,abstract_s,authFullName_s,producedDateY_i,docType_s,uri_s,keyword_s,domain_s,doiId_s,journalTitle_s,volume_s,issue_s,page_s,halId_s,licence_s,fileMain_s';
    case 'inspire':
      return 'https://inspirehep.net/api/literature?q=' + q + '&size=' + n
        + '&fields=titles,authors,abstracts,earliest_date,arxiv_eprints,dois,publication_info,document_type,citation_count,keywords,urls,control_number';
    case 'hfpapers':
      return 'https://huggingface.co/api/papers/search?q=' + q + '&limit=' + n;
    case 'archive':
      return 'https://archive.org/advancedsearch.php?q=' + q
        + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=date&fl[]=mediatype&fl[]=subject&fl[]=description&rows=' + n + '&page=1&output=json';
    case 'eric':
      return 'https://api.ies.ed.gov/eric/?search=' + q + '&format=json&rows=' + n;
    case 'usgs':
      return 'https://api.openalex.org/works?filter=primary_location.source.host_organization:P4310319934&search=' + q + '&per-page=' + n + '&select=' + OPENALEX_SELECT;
    default:
      return '';
  }
}

export async function searchSource(sourceId, query, opts = {}) {
  const meta = SOURCE_BY_ID[sourceId];
  if (!meta) throw new Error('That research source is not in this list.');
  const words = String(query == null ? '' : query).replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!words) throw new Error('Type a subject or words to search.');
  const limit = Math.max(1, Math.min(25, Math.round(Number(opts.limit) || 10)));
  const doFetch = opts.fetch || (typeof fetch === 'function' ? fetch : null);
  if (!doFetch) throw new Error('This browser cannot fetch the research source.');
  const url = searchUrl(sourceId, words, limit);
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 20000) : 0;
  let res;
  try {
    res = await doFetch(url, {
      headers: { Accept: 'application/json' },
      credentials: 'omit',
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw new Error(meta.name + ' took too long to answer. Try again.');
    if (meta.id === 's2') throw new Error('Semantic Scholar did not answer. It often limits requests: wait a minute, or pick another source.');
    throw new Error('Could not reach ' + meta.name + '. Check your connection, or pick another source.');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (!res || !res.ok) {
    const status = res ? res.status : 0;
    if (status === 429) throw new Error(meta.name + ' is busy now (too many requests). Wait a minute, or pick another source.');
    throw new Error(meta.name + ' answered with an error' + (status ? ' (' + status + ')' : '') + '. Try again, or pick another source.');
  }
  let json;
  try {
    json = await res.json();
  } catch (error) {
    throw new Error(meta.name + ' did not send data that Syncraft can read.');
  }
  let records;
  try {
    records = PARSERS[sourceId](json);
  } catch (error) {
    throw new Error(meta.name + ' sent data in a new shape. Syncraft could not read it.');
  }
  return records.filter((record) => record && (record.title || record.doi)).slice(0, limit);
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

export function recordSections(record) {
  if (!record) return [];
  const out = [];
  if (record.abstract) out.push({ heading: 'Abstract', lines: [record.abstract] });
  if (record.authors && record.authors.length) out.push({ heading: 'Authors', lines: [authorsLine(record.authors, 12, true)] });
  if (record.subjects && record.subjects.length) out.push({ heading: 'Subjects', lines: [record.subjects.join('; ')] });
  if (record.keywords && record.keywords.length) out.push({ heading: 'Keywords', lines: [record.keywords.join('; ')] });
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
  const links = [];
  if (record.url) links.push(record.url);
  if (record.pdf && record.pdf !== record.url) links.push('PDF: ' + record.pdf);
  if (links.length) out.push({ heading: 'Links', lines: links });
  return out;
}

// One record as plain text sections, ready for a card body. The abstract is
// kept to a size that lets several records share one card.
export function recordBlock(record, opts = {}) {
  if (!record) return '';
  const index = Math.max(0, Math.round(Number(opts.index) || 0));
  const head = (index > 1 ? '[' + index + '] ' : '')
    + (record.title || 'Untitled')
    + (record.year ? ' (' + record.year + ')' : '')
    + ' — ' + (record.sourceName || record.source || 'Source');
  const lines = [head];
  if (record.authors && record.authors.length) lines.push('Authors: ' + authorsLine(record.authors, 4));
  if (record.url) lines.push('Source: ' + (record.sourceName || 'Source') + ' — ' + record.url);
  const sections = recordSections(record).filter((sec) => sec.heading !== 'Authors' && sec.heading !== 'Links');
  for (const sec of sections) {
    lines.push('');
    lines.push(sec.heading);
    for (const line of sec.lines) {
      if (sec.heading === 'Abstract' && line.length > 2400) {
        lines.push(line.slice(0, 2400).replace(/\s+\S*$/, '') + '…');
      } else {
        lines.push(line);
      }
    }
  }
  if (record.pdf && record.pdf !== record.url) {
    lines.push('');
    lines.push('PDF: ' + record.pdf);
  }
  return lines.join('\n').trim();
}

export function researchText(records) {
  const list = Array.isArray(records) ? records.filter(Boolean) : [];
  return list.map((record, i) => recordBlock(record, { index: i + 1 })).join('\n\n');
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
