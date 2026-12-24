/** Parse CRM / rich-text job descriptions for Phase 1 job detail UI. */

export type ParsedJobDescription = {
  summary: string
  responsibilities: string[]
  requiredSkills: string[]
  preferredQualifications: string[]
  candidateRequirements: string[]
  benefits: string[]
  location: string
  expectedSalary: string
  employmentType: string
}

/** Decode HTML entities; loop so double-encoded values like `&amp;amp;` become `&`. */
function decodeHtmlEntities(value: string): string {
  let text = String(value || '')
  for (let i = 0; i < 5; i += 1) {
    const next = text
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&#x27;/gi, "'")
      .replace(/&#(\d+);/g, (_, n) => {
        const code = Number(n)
        return Number.isFinite(code) ? String.fromCharCode(code) : _
      })
    if (next === text) break
    text = next
  }
  return text
}

/**
 * Pasted CRM JDs often arrive as one line with section titles and "Label:" facts
 * embedded mid-sentence. Insert newlines so Overview can render as readable lines
 * and so Key Responsibilities / Requirements split into their own sections.
 */
export function expandCollapsedJobText(value: string): string {
  let text = decodeHtmlEntities(String(value || '')).replace(/\r\n?/g, '\n').trim()
  if (!text) return ''

  text = text.replace(/\bRole Purpose\s+(?=[A-Za-z])/gi, 'Role Purpose: ')

  // Put section titles on their own lines. Use (?<!Key\s) so "Responsibilities"
  // does not split inside "Key Responsibilities".
  text = text.replace(
    /\b(Key Responsibilities(?:\s+and\s+Tasks)?|(?<!Key\s)Responsibilities|Requirements|Preferred Education(?:\s*\/\s*Qualifications)?|Preferred Qualifications?|Candidate Requirements?|Benefits|Qualifications(?:\s+and\s+Experience)?|Required Skills|Key Skills)\b\s*/gi,
    '\n\n$1\n',
  )

  text = text.replace(
    /\s+(?=(?:Department|Location|Reports to|Level|Experience|Background|Role Purpose|Nationality|Industry|Employment Type|Openings|Company)\s*:)/gi,
    '\n',
  )

  text = text.replace(/[ \t]+\n/g, '\n')
  text = text.replace(/\n[ \t]+/g, '\n')
  text = text.replace(/[ \t]{2,}/g, ' ')
  text = text.replace(/\n{3,}/g, '\n\n')
  return text.trim()
}

export function looksLikeHtmlJobDescription(raw?: string | null): boolean {
  if (!raw) return false
  return /<[a-z][\s\S]*?>/i.test(raw)
}

export function stripJobDescriptionHtml(raw?: string | null): string {
  if (!raw) return ''
  let text = String(raw)
  text = text.replace(/<br\s*\/?>/gi, '\n')
  text = text.replace(/<\/li>/gi, '\n')
  text = text.replace(/<li[^>]*>/gi, '• ')
  text = text.replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|tr)>/gi, '\n\n')
  text = text.replace(/<hr[^>]*>/gi, '\n\n')
  text = text.replace(/<[^>]+>/g, ' ')
  text = expandCollapsedJobText(text)
  return text
}

export function toPlainJobText(raw?: string | null): string {
  if (!raw) return ''
  const value = String(raw).trim()
  if (!value) return ''
  return looksLikeHtmlJobDescription(value)
    ? stripJobDescriptionHtml(value)
    : expandCollapsedJobText(value)
}

function splitTextPoints(raw?: string | null): string[] {
  if (!raw) return []
  return raw
    .split(/\n|•|;/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .map((line) => decodeHtmlEntities(line))
    .filter(Boolean)
}

function extractSection(text: string, start: string, ends: string[]) {
  const escapedStart = start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const endPattern = ends.length
    ? `(?=\\b(?:${ends.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b|$)`
    : '$'
  const regex = new RegExp(`\\b${escapedStart}\\b[:\\s–-]*([\\s\\S]*?)${endPattern}`, 'i')
  const match = text.match(regex)
  return match?.[1]?.trim() || ''
}

function extractAnySection(text: string, starts: string[], ends: string[]) {
  for (const start of starts) {
    const block = extractSection(text, start, ends)
    if (block) return block
  }
  return ''
}

const BEFORE_RESP = [
  'Key Responsibilities',
  'Responsibilities',
  'Required Skills',
  'Requirements',
  'Preferred Qualifications',
  'Candidate Requirements',
  'Benefits',
  'Education',
  'Qualifications',
]

const BEFORE_SKILLS = [
  'Preferred Qualifications',
  'Candidate Requirements',
  'Benefits',
  'Education',
  'Qualifications and Experience',
  'Qualifications',
]

const BEFORE_PREFERRED = ['Candidate Requirements', 'Benefits', 'Education', 'Compensation']

export function parseStructuredJobText(rawText?: string | null): ParsedJobDescription {
  const text = toPlainJobText(rawText)
  if (!text) {
    return {
      summary: '',
      responsibilities: [],
      requiredSkills: [],
      preferredQualifications: [],
      candidateRequirements: [],
      benefits: [],
      location: '',
      expectedSalary: '',
      employmentType: '',
    }
  }

  const summary =
    extractAnySection(text, ['Job Overview', 'Overview', 'Job Summary', 'About the Role'], BEFORE_RESP) ||
    ''

  const responsibilitiesBlock = extractAnySection(
    text,
    ['Key Responsibilities', 'Responsibilities'],
    ['Required Skills', 'Requirements', 'Preferred Qualifications', 'Candidate Requirements', 'Benefits', 'Education']
  )

  const requiredSkillsBlock = extractAnySection(
    text,
    ['Required Skills', 'Requirements'],
    BEFORE_PREFERRED
  )

  const preferredBlock = extractAnySection(
    text,
    ['Preferred Qualifications', 'Preferred Qualification'],
    ['Candidate Requirements', 'Benefits', 'Education']
  )

  const candidateReqBlock = extractAnySection(
    text,
    ['Candidate Requirements'],
    ['Benefits', 'Education', 'Compensation']
  )

  const requirementsBlock = extractAnySection(
    text,
    ['Qualifications and Experience', 'Qualifications'],
    ['Preferred Qualifications', 'Benefits', 'Education']
  )

  const benefitsBlock = extractAnySection(text, ['Benefits', 'Compensation & Benefits'], ['Education'])

  const locationMatch = text.match(/Location\s*:\s*([^\n]+)/i)
  const salaryMatch = text.match(/(?:Expected\s+Salary|Salary|Compensation)\s*:\s*([^\n]+)/i)
  const typeMatch = text.match(/Employment\s+Type\s*:\s*([^\n]+)/i)

  const requiredSkills = [
    ...splitTextPoints(requiredSkillsBlock),
    ...splitTextPoints(requirementsBlock),
  ]

  return {
    summary: summary.trim(),
    responsibilities: splitTextPoints(responsibilitiesBlock),
    requiredSkills: [...new Set(requiredSkills)],
    preferredQualifications: splitTextPoints(preferredBlock),
    candidateRequirements: splitTextPoints(candidateReqBlock),
    benefits: splitTextPoints(benefitsBlock),
    location: locationMatch?.[1]?.trim() || '',
    expectedSalary: salaryMatch?.[1]?.trim() || '',
    employmentType: typeMatch?.[1]?.trim() || '',
  }
}

function resolveScalarOverviewField(
  raw: string | null | undefined,
  parsed: ParsedJobDescription
): string {
  if (!raw) return ''
  const trimmed = String(raw).trim()
  if (!trimmed) return ''
  if (looksLikeHtmlJobDescription(trimmed)) {
    return parsed.summary.trim()
  }
  return toPlainJobText(trimmed)
}

export function resolveJobSummaryText(
  fields: {
    overview?: string | null
    aboutRole?: string | null
    description?: string | null
    jobDescription?: string | null
    jobSummary?: string | null
    jobDescriptionHtml?: string | null
  },
  parsed: ParsedJobDescription
): string {
  const overviewText =
    [fields.overview, fields.aboutRole, fields.jobSummary]
      .map((v) => resolveScalarOverviewField(v, parsed))
      .find((v) => v.length > 0) || ''

  const rawDescription =
    fields.description || fields.jobDescription || fields.jobDescriptionHtml || ''
  const descriptionPlain = toPlainJobText(rawDescription)

  if (descriptionPlain) {
    const structuredDescription =
      looksLikeHtmlJobDescription(rawDescription) ||
      /\b(?:Key Responsibilities|Required Skills|Qualifications and Experience)\b/i.test(
        descriptionPlain,
      )
    if (structuredDescription && parsed.summary) {
      return parsed.summary
    }
    // CRM stores a short overview plus a fuller job description — prefer the fuller body on the portal.
    if (!overviewText || descriptionPlain.length > overviewText.length + 15) {
      return descriptionPlain
    }
  }

  if (overviewText) return overviewText
  if (parsed.summary) return parsed.summary
  if (!descriptionPlain) return 'No description available.'
  return descriptionPlain
}

/** Paragraphs for the Job Summary section on explore-jobs detail. */
export function jobSummaryDisplayParagraphs(job: {
  description?: string | null
  companyOverview?: string | null
  jobOverview?: string | null
}): string[] {
  const overview =
    toPlainJobText(job.jobOverview) ||
    toPlainJobText(job.companyOverview) ||
    toPlainJobText(job.description) ||
    ''

  if (!overview) return []

  if (looksLikeHtmlJobDescription(overview)) {
    const parsed = parseStructuredJobText(overview)
    return summaryParagraphs(parsed.summary || 'No job summary available.')
  }

  if (/\b(?:Key Responsibilities|Required Skills)\b/i.test(overview)) {
    const parsed = parseStructuredJobText(overview)
    if (parsed.summary) return summaryParagraphs(parsed.summary)
  }

  return summaryParagraphs(overview)
}

export function summaryParagraphs(summary: string): string[] {
  return summary
    .split(/\n{2,}|\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !/^job overview$/i.test(p))
}

export type JobDescriptionSection = {
  id: string
  title: string
  paragraphs: string[]
  bullets: string[]
  /** 1 = major JD heading, 2 = nested subheading (e.g. Market Research). */
  level?: 1 | 2
}

const PLAIN_SECTION_HEADERS: Array<{ id: string; title: string; patterns: RegExp[] }> = [
  {
    id: 'overview',
    title: 'Overview',
    patterns: [/^overview$/i, /^about the role$/i, /^job overview$/i, /^main objectives$/i],
  },
  {
    id: 'key-responsibilities',
    title: 'Key Responsibilities',
    patterns: [
      /^key responsibilities$/i,
      /^key responsibilities and tasks$/i,
      /^responsibilities$/i,
      /^role & responsibilities$/i,
    ],
  },
  {
    id: 'skills',
    title: 'Skills',
    patterns: [/^skills$/i, /^key skills$/i, /^required skills$/i],
  },
  {
    id: 'requirements',
    title: 'Requirements',
    patterns: [/^requirements$/i, /^qualifications and experience$/i],
  },
  {
    id: 'preferred-qualifications',
    title: 'Preferred Education / Qualifications',
    patterns: [
      /^preferred qualifications?$/i,
      /^preferred education(?:\s*\/\s*qualifications?)?$/i,
      /^preferred education/i,
    ],
  },
  {
    id: 'candidate-requirements',
    title: 'Candidate Requirements',
    patterns: [/^candidate requirements?$/i],
  },
  {
    id: 'benefits',
    title: 'Benefits',
    patterns: [/^benefits$/i, /^compensation & benefits$/i, /^compensation$/i],
  },
  { id: 'job-summary', title: 'Job Summary', patterns: [/^job summary$/i] },
  { id: 'profile', title: 'Profile', patterns: [/^profile$/i] },
]

function normalizeSectionHeader(line: string): string {
  return line.replace(/[:：]\s*$/, '').trim()
}

function isSectionHeaderLine(line: string): (typeof PLAIN_SECTION_HEADERS)[number] | null {
  const normalized = normalizeSectionHeader(line)
  if (!normalized) return null
  for (const section of PLAIN_SECTION_HEADERS) {
    if (section.patterns.some((p) => p.test(normalized))) return section
  }
  return null
}

function bulletsFromBlock(block: string): string[] {
  return splitTextPoints(
    block
      .split('\n')
      .map((line) => line.replace(/^[-*•]\s*/, '').trim())
      .join('\n'),
  )
}

function paragraphsFromBlock(block: string): string[] {
  const bullets = bulletsFromBlock(block)
  if (bullets.length >= 2 && bullets.every((b) => b.length < 220)) {
    return []
  }
  return block
    .split(/\n{2,}/)
    .flatMap((chunk) => chunk.split('\n'))
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && !/^[-*•]\s/.test(p))
}

function finalizeSectionBody(
  body: string,
  options?: { preferParagraphs?: boolean },
): Pick<JobDescriptionSection, 'paragraphs' | 'bullets'> {
  const trimmed = body.trim()
  if (!trimmed) return { paragraphs: [], bullets: [] }

  if (options?.preferParagraphs) {
    const lines = trimmed.split('\n').map((line) => line.trim()).filter(Boolean)
    if (lines.length <= 1) return { paragraphs: [trimmed], bullets: [] }
    return { paragraphs: lines, bullets: [] }
  }

  const bullets = bulletsFromBlock(trimmed)
  const paragraphs = paragraphsFromBlock(trimmed)
  if (bullets.length >= 2 && paragraphs.length <= 1) {
    return { paragraphs: paragraphs.length ? paragraphs : [], bullets }
  }
  if (paragraphs.length) return { paragraphs, bullets: [] }
  return { paragraphs: [trimmed], bullets: [] }
}

function parsePlainJobDescriptionSections(text: string): JobDescriptionSection[] {
  const lines = text.split('\n')
  const sections: JobDescriptionSection[] = []
  const introLines: string[] = []
  let current: JobDescriptionSection | null = null
  let bodyLines: string[] = []

  const flushCurrent = () => {
    if (!current) return
    const body = bodyLines.join('\n')
    const { paragraphs, bullets } = finalizeSectionBody(body)
    if (paragraphs.length || bullets.length || current.level === 1) {
      sections.push({ ...current, paragraphs, bullets })
    }
    current = null
    bodyLines = []
  }

  for (const line of lines) {
    const header = isSectionHeaderLine(line)
    if (header) {
      flushCurrent()
      current = { id: header.id, title: header.title, paragraphs: [], bullets: [], level: 1 }
      continue
    }
    if (current) {
      bodyLines.push(line)
    } else if (!/^job description$/i.test(normalizeSectionHeader(line))) {
      introLines.push(line)
    }
  }
  flushCurrent()

  const introText = introLines.join('\n').trim()
  if (introText) {
    const { paragraphs, bullets } = finalizeSectionBody(introText, { preferParagraphs: true })
    if (paragraphs.length || bullets.length) {
      sections.unshift({
        id: 'intro',
        title: '',
        paragraphs,
        bullets,
        level: 1,
      })
    }
  }

  return sections
}

function parseHtmlJobDescriptionSections(html: string): JobDescriptionSection[] {
  if (typeof DOMParser === 'undefined') {
    return parsePlainJobDescriptionSections(stripJobDescriptionHtml(html))
  }

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const sections: JobDescriptionSection[] = []
  let current: JobDescriptionSection | null = null
  let introParts: string[] = []

  const flush = () => {
    if (!current) return
    sections.push(current)
    current = null
  }

  const isHeading = (el: Element) => /^H[1-6]$/i.test(el.tagName)
  const headingHasNestedBlocks = (element: Element) =>
    Boolean(element.querySelector('p, ul, ol, div, table, h1, h2, h3, h4, h5, h6'))

  const matchHeader = (text: string) => {
    const line = normalizeSectionHeader(text)
    for (const def of PLAIN_SECTION_HEADERS) {
      if (def.patterns.some((p) => p.test(line))) return def
    }
    if (/^job description$/i.test(line)) return null
    return null
  }

  const slugFromTitle = (title: string) =>
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'additional'

  const startSection = (rawTitle: string, level: 1 | 2) => {
    const def = matchHeader(rawTitle)
    flush()
    const isLeadInUnknown = !def && sections.length === 0 && introParts.length === 0
    current = {
      id: def?.id || (isLeadInUnknown ? 'overview' : `additional-${slugFromTitle(rawTitle)}`),
      title: isLeadInUnknown ? 'Overview' : rawTitle,
      paragraphs: [],
      bullets: [],
      level,
    }
  }

  const appendText = (text: string) => {
    if (!text) return
    if (current) current.paragraphs.push(text)
    else introParts.push(text)
  }

  const walk = (nodes: NodeListOf<ChildNode>) => {
    for (const node of Array.from(nodes)) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = decodeHtmlEntities(String(node.textContent || ''))
          .replace(/\s+/g, ' ')
          .trim()
        appendText(text)
        continue
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue
      const el = node as HTMLElement
      if (isHeading(el)) {
        // Word / rich-text paste often wraps lists and paragraphs in <h2>/<h3>.
        // Walking nested blocks keeps the body; using textContent would swallow it as a title.
        if (headingHasNestedBlocks(el)) {
          walk(el.childNodes)
          continue
        }
        const rawTitle = normalizeSectionHeader(el.textContent || '')
        if (!rawTitle || /^job description$/i.test(rawTitle)) continue
        startSection(rawTitle, 1)
        continue
      }

      const tag = el.tagName.toLowerCase()
      if (tag === 'div' && el.querySelector('p, ul, ol, table, h1, h2, h3, h4, h5, h6')) {
        walk(el.childNodes)
        continue
      }
      if (tag === 'ul' || tag === 'ol') {
        const items = Array.from(el.querySelectorAll(':scope > li'))
          .map((li) => toPlainJobText(li.innerHTML))
          .filter(Boolean)
        if (current) {
          current.bullets.push(...items)
        } else if (items.length) {
          introParts.push(items.join('\n'))
        }
        continue
      }

      const text = toPlainJobText(el.innerHTML)
      if (!text) continue

      const titleLike = normalizeSectionHeader(text)
      const strong = el.querySelector('strong, b')
      const strongText = normalizeSectionHeader(strong?.textContent || '')
      const isBoldTitle =
        Boolean(strong) &&
        titleLike.length > 0 &&
        titleLike.length <= 80 &&
        strongText === titleLike &&
        !/[.!?]$/.test(titleLike)
      if ((tag === 'p' || tag === 'div') && isBoldTitle) {
        startSection(titleLike, 2)
        continue
      }

      appendText(text)
    }
  }

  walk(doc.body.childNodes)
  flush()

  const introText = introParts.join('\n\n').trim()
  if (introText) {
    // Strip fused "JOB DESCRIPTION – ... Role Details Job Title: ... Client: ..." metadata dumps.
    const isRawMetadataDump =
      /\brole details\b/i.test(introText) &&
      /\bjob title\s*:/i.test(introText) &&
      /\b(?:department|organization name|client|number of positions|salary range|target hire date)\s*:/i.test(introText)

    if (isRawMetadataDump) {
      const overviewMatch = introText.match(/\bJob\s+(?:Overview|Summary)\s+([\s\S]+)$/i)
      const cleanOverview = overviewMatch?.[1]?.trim() || ''
      if (cleanOverview.length >= 30) {
        const { paragraphs, bullets } = finalizeSectionBody(cleanOverview, { preferParagraphs: true })
        sections.unshift({
          id: 'overview',
          title: 'Overview',
          paragraphs,
          bullets,
          level: 1,
        })
      }
    } else {
      const { paragraphs, bullets } = finalizeSectionBody(introText, { preferParagraphs: true })
      sections.unshift({
        id: 'intro',
        title: '',
        paragraphs,
        bullets,
        level: 1,
      })
    }
  }

  return sections.filter(
    (s) => s.paragraphs.length > 0 || s.bullets.length > 0 || s.level === 1,
  )
}

/** Split CRM HTML or plain job description into titled sections for Phase 1 detail UI. */
export function parseJobDescriptionSections(raw?: string | null): JobDescriptionSection[] {
  const value = String(raw || '').trim()
  if (!value) return []
  if (looksLikeHtmlJobDescription(value)) {
    const htmlSections = parseHtmlJobDescriptionSections(value)
    if (htmlSections.length) return htmlSections
    return parsePlainJobDescriptionSections(toPlainJobText(value))
  }
  return parsePlainJobDescriptionSections(toPlainJobText(value))
}

function mergeSectionBullets(existing: string[], incoming: string[]): string[] {
  return [...new Set([...existing, ...incoming].map((s) => s.trim()).filter(Boolean))]
}

const STRUCTURED_SECTION_START =
  /^(?:Key Responsibilities(?:\s+and\s+Tasks)?|Responsibilities|Requirements|Preferred Education(?:\s*\/\s*Qualifications)?|Preferred Qualifications?|Candidate Requirements?|Benefits|Qualifications(?:\s+and\s+Experience)?|Required Skills|Key Skills)\b/i

/** Drop Overview / intro lines that duplicate structured sections already shown as bullets. */
function trimOverviewWhenArraysExist(
  paragraphs: string[],
  hasStructuredArrays: boolean,
): string[] {
  if (!hasStructuredArrays || !paragraphs.length) return paragraphs
  const out: string[] = []
  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim()
    if (!trimmed || /^Key$/i.test(trimmed)) break
    if (STRUCTURED_SECTION_START.test(trimmed)) break
    const cut = trimmed.search(
      /\b(?:Key Responsibilities(?:\s+and\s+Tasks)?|(?<!Key\s)Responsibilities|Requirements|Preferred Qualifications?|Candidate Requirements?)\b/i,
    )
    if (cut === 0) break
    if (cut > 0) {
      const head = trimmed.slice(0, cut).trim()
      if (head) out.push(head)
      break
    }
    out.push(trimmed)
  }
  return out
}

/** Merge API array fields into parsed description sections (API wins on duplicates). */
export function buildJobDescriptionSections(
  rawDescription: string | null | undefined,
  arrays: {
    responsibilities?: string[]
    preferredQualifications?: string[]
    candidateRequirements?: string[]
    benefits?: string[]
  },
): JobDescriptionSection[] {
  const parsed = parseJobDescriptionSections(rawDescription)
  const byId = new Map(parsed.map((s) => [s.id, { ...s }]))

  const responsibilities = (arrays.responsibilities || []).map((s) => s.trim()).filter(Boolean)
  const preferredQualifications = (arrays.preferredQualifications || [])
    .map((s) => s.trim())
    .filter(Boolean)
  const candidateRequirements = (arrays.candidateRequirements || [])
    .map((s) => s.trim())
    .filter(Boolean)
  const benefits = (arrays.benefits || []).map((s) => s.trim()).filter(Boolean)
  const hasStructuredArrays = Boolean(
    responsibilities.length ||
      preferredQualifications.length ||
      candidateRequirements.length ||
      benefits.length,
  )

  const upsert = (id: string, title: string, bullets: string[]) => {
    if (!bullets.length) return
    const existing = byId.get(id)
    if (existing) {
      // Live job API arrays are the source of truth after CRM edits — replace
      // HTML-parsed bullets instead of merging (which kept stale JD text).
      existing.bullets = [...new Set(bullets)]
      existing.paragraphs = []
    } else {
      byId.set(id, { id, title, paragraphs: [], bullets, level: 1 })
    }
  }

  upsert('key-responsibilities', 'Key Responsibilities', responsibilities)
  upsert('preferred-qualifications', 'Preferred Qualifications', preferredQualifications)
  upsert('candidate-requirements', 'Candidate Requirements', candidateRequirements)
  upsert('benefits', 'Benefits', benefits)

  // Free-text "Requirements" blob duplicates Preferred / Candidate arrays from CRM.
  if (preferredQualifications.length || candidateRequirements.length) {
    byId.delete('requirements')
  }

  for (const id of ['intro', 'overview', 'job-summary'] as const) {
    const section = byId.get(id)
    if (!section) continue
    section.paragraphs = trimOverviewWhenArraysExist(section.paragraphs, hasStructuredArrays)
    if (!section.paragraphs.length && !section.bullets.length) {
      byId.delete(id)
    }
  }

  const order = [
    'intro',
    'job-summary',
    'overview',
    'key-responsibilities',
    'requirements',
    'preferred-qualifications',
    'candidate-requirements',
    'benefits',
  ]

  const hasBody = (section: JobDescriptionSection) =>
    Boolean(section.paragraphs.length || section.bullets.length || section.level === 1)

  const hasStructuredArrays =
    (arrays.responsibilities?.length || 0) > 0 ||
    (arrays.preferredQualifications?.length || 0) > 0 ||
    (arrays.candidateRequirements?.length || 0) > 0

  const isWholeJdDumpSection = (section: JobDescriptionSection) => {
    if (!hasStructuredArrays) return false
    if (section.id !== 'intro' && section.id !== 'overview' && !section.id.startsWith('additional-')) {
      return false
    }
    const text = [...(section.paragraphs || []), ...(section.bullets || [])].join(' ')
    if (text.length < 80) return false
    return (
      /\bkey responsibilities\b/i.test(text) &&
      (/\brequirements\b/i.test(text) || /\bdepartment\s*:/i.test(text) || /\bposition\s*:/i.test(text))
    )
  }

  const ordered: JobDescriptionSection[] = []
  for (const id of order) {
    const section = byId.get(id)
    if (section && hasBody(section) && !isWholeJdDumpSection(section)) {
      ordered.push(section)
    }
    byId.delete(id)
  }
  for (const section of byId.values()) {
    if (hasBody(section) && !isWholeJdDumpSection(section)) ordered.push(section)
  }
  return ordered
}

export function sectionVisibleOnPortal(
  sectionId: string,
  show: (field: import('@/lib/job-public-field-visibility').JobPublicVisibilityField) => boolean,
): boolean {
  switch (sectionId) {
    case 'intro':
    case 'overview':
    case 'job-summary':
      return show('jobDescription')
    case 'key-responsibilities':
      return show('keyResponsibilities')
    case 'skills':
      return show('skills')
    case 'requirements':
    case 'preferred-qualifications':
      return show('qualifications')
    case 'candidate-requirements':
      return show('candidateRequirements')
    case 'benefits':
      return show('jobDescription')
    default:
      return show('jobDescription')
  }
}
