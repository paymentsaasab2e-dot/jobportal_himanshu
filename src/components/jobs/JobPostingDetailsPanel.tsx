'use client'

import type { ReactNode } from 'react'
import {
  Banknote,
  Briefcase,
  Building2,
  Clock3,
  Globe2,
  Languages,
  MapPin,
  UserRound,
  Users,
} from 'lucide-react'
import { formatPublicSalaryLabel } from '@/lib/format-salary'
import type { JobLanguageRow } from '@/lib/map-portal-job'
import { displayJobField } from '@/lib/map-portal-job'
import {
  buildJobDescriptionSections,
  looksLikeHtmlJobDescription,
  sectionVisibleOnPortal,
  type JobDescriptionSection,
} from '@/lib/job-description'
import {
  htmlSectionTitleVisibleOnPortal,
  isJobFieldPubliclyVisible,
  parseJobPublicFieldVisibility,
  type JobPublicVisibilityField,
} from '@/lib/job-public-field-visibility'

export type JobPostingDetailsJob = {
  title: string
  company: string
  location?: string
  salary?: string
  workMode?: string
  postedDate?: string
  nationality?: string
  openings?: number
  state?: string
  country?: string
  city?: string
  industryType?: string
  employmentType?: string
  experienceMin?: number | null
  experienceMax?: number | null
  experienceLevel?: string
  experienceDisplay?: string | null
  salaryCurrency?: string | null
  salaryCurrencySymbol?: string | null
  salaryMin?: number | null
  salaryMax?: number | null
  languages?: JobLanguageRow[]
  skills?: string[]
  requiredSkills?: string[]
  responsibilities?: string[]
  preferredQualifications?: string[]
  candidateRequirements?: string[]
  education?: string
  benefits?: string[]
  fullDescription?: string
  description?: string
  jobOverview?: string
  showClientNamePublicly?: boolean
  publicFieldVisibility?: Record<string, boolean> | null
  priority?: string | null
  targetHireDate?: string | null
  contactPerson?: string | null
  aboutCompany?: string | null
  recruiterProfile?: {
    id?: string
    name?: string
    designation?: string | null
    avatarUrl?: string | null
    email?: string | null
  } | null
}

function formatExperienceRange(job: JobPostingDetailsJob): { min: string; max: string } {
  if (job.experienceMin != null || job.experienceMax != null) {
    return {
      min: job.experienceMin != null ? String(job.experienceMin) : '—',
      max: job.experienceMax != null ? String(job.experienceMax) : '—',
    }
  }
  const raw = String(job.experienceLevel || job.experienceDisplay || '').trim()
  if (!raw || raw === 'Not specified') return { min: '—', max: '—' }
  const range = raw.match(/^(\d+)\s*[-–]\s*(\d+)/)
  if (range) return { min: range[1], max: range[2] }
  const single = raw.match(/^(\d+)/)
  if (single) return { min: single[1], max: '—' }
  return { min: raw, max: '—' }
}

/** Format experience for the detail header subtitle line (e.g. `5–6 yrs`). */
export function formatJobExperienceHeader(job: JobPostingDetailsJob): string | null {
  const { min, max } = formatExperienceRange(job)
  if (min !== '—' && max !== '—') return `${min}–${max} yrs`
  if (min !== '—') return `${min}+ yrs`
  if (max !== '—') return `Up to ${max} yrs`
  const raw = String(job.experienceLevel || job.experienceDisplay || '').trim()
  if (!raw || raw === 'Not specified') return null
  return raw
}

/** Compact salary for header line (e.g. `XAF 200,000` or `$5–$10`). */
export function formatJobHeaderSalary(job: JobPostingDetailsJob): string | null {
  const label = formatPublicSalaryLabel({
    currency: job.salaryCurrency,
    currencySymbol: job.salaryCurrencySymbol,
    min: job.salaryMin,
    max: job.salaryMax,
    fallback: job.salary,
  })
  if (!label || label === 'Salary not specified' || label === 'Not disclosed') return null
  return label
}

/** Company • location subtitle for the detail header. */
export function formatJobHeaderCompanyLocation(
  job: JobPostingDetailsJob,
  show: (field: JobPublicVisibilityField) => boolean,
): string | null {
  const company = show('client') ? String(job.company || '').trim() : ''
  const location = show('location') ? formatLocationLabel(job) : ''
  if (!location) {
    return company || null
  }
  if (company && location) return `${company} • ${location}`
  return company || location || null
}

/**
 * Detail header meta lines under the title:
 * line 1 — Company • Location
 * line 2 — Salary • Experience
 */
export function JobDetailHeaderMeta({ job }: { job: JobPostingDetailsJob }) {
  const { show } = useJobVisibility(job)
  const companyLocation = formatJobHeaderCompanyLocation(job, show)
  const salary = show('salary') ? formatJobHeaderSalary(job) : null
  const experience = show('experience') ? formatJobExperienceHeader(job) : null
  const salaryExperience = [salary, experience].filter(Boolean).join(' • ')

  if (!companyLocation && !salaryExperience) return null

  return (
    <div className="mt-1 space-y-1">
      {companyLocation ? (
        <p className="text-sm leading-relaxed text-slate-500 wrap-break-word">{companyLocation}</p>
      ) : null}
      {salaryExperience ? (
        <p className="text-sm leading-relaxed text-slate-500 wrap-break-word">{salaryExperience}</p>
      ) : null}
    </div>
  )
}

function formatLocationLabel(job: JobPostingDetailsJob): string {
  const parts = [job.city, job.state, job.country].map((p) => String(p || '').trim()).filter(Boolean)
  if (parts.length) return parts.join(', ')
  return String(job.location || '').trim()
}

function formatSalaryLabel(job: JobPostingDetailsJob): string {
  return (
    formatPublicSalaryLabel({
      currency: job.salaryCurrency,
      currencySymbol: job.salaryCurrencySymbol,
      min: job.salaryMin,
      max: job.salaryMax,
      fallback: job.salary,
    }) || 'Not disclosed'
  )
}

function useJobVisibility(job: JobPostingDetailsJob) {
  const visibility = parseJobPublicFieldVisibility(job.publicFieldVisibility)
  const show = (field: JobPublicVisibilityField) =>
    isJobFieldPubliclyVisible(visibility, field, job.showClientNamePublicly)
  return { visibility, show }
}

function HighlightChip({ icon, label }: { icon: ReactNode; label: string }) {
  if (!label || label === 'Not disclosed') return null
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
      <span className="text-slate-400">{icon}</span>
      <span className="font-medium">{label}</span>
    </span>
  )
}

/** Naukri-style icon highlight row — experience, salary, location, job type. */
export function JobDetailHighlights({ job }: { job: JobPostingDetailsJob }) {
  const { show } = useJobVisibility(job)
  const chips: ReactNode[] = []

  const experienceLabel = show('experience') ? formatJobExperienceHeader(job) : null
  if (experienceLabel) {
    chips.push(
      <HighlightChip
        key="exp"
        icon={<Briefcase size={16} strokeWidth={2} />}
        label={experienceLabel}
      />,
    )
  }
  if (show('salary')) {
    chips.push(
      <HighlightChip
        key="salary"
        icon={<Banknote size={16} strokeWidth={2} />}
        label={formatSalaryLabel(job)}
      />,
    )
  }
  if (show('location')) {
    chips.push(
      <HighlightChip
        key="loc"
        icon={<MapPin size={16} strokeWidth={2} />}
        label={formatLocationLabel(job)}
      />,
    )
  }
  if (show('employmentType') && job.employmentType) {
    chips.push(
      <HighlightChip
        key="type"
        icon={<Building2 size={16} strokeWidth={2} />}
        label={String(job.employmentType).replace(/_/g, ' ')}
      />,
    )
  }
  if (job.workMode?.trim()) {
    chips.push(
      <HighlightChip
        key="mode"
        icon={<Globe2 size={16} strokeWidth={2} />}
        label={job.workMode}
      />,
    )
  }
  if (show('openings') && job.openings != null) {
    chips.push(
      <HighlightChip
        key="openings"
        icon={<Users size={16} strokeWidth={2} />}
        label={`${job.openings} Opening${job.openings === 1 ? '' : 's'}`}
      />,
    )
  }

  if (chips.length === 0) return null
  return <div className="mt-4 flex flex-wrap gap-2">{chips}</div>
}

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-base font-bold text-slate-900 sm:text-lg">{children}</h2>
  )
}

function sanitizeJobHtml(html: string): string {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[^>]*>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/\s+on\w+="[^"]*"/gi, '')
    .replace(/\s+on\w+='[^']*'/gi, '')
    .replace(/\s+on\w+=[^\s>]+/gi, '')
    .replace(/(href|src)\s*=\s*["']\s*javascript:[^"']*["']/gi, '$1="#"')
}

function hasRichJdFormatting(html: string): boolean {
  if (!html) return false
  return (
    /style\s*=\s*["'][^"']*(?:font-family|font-size|background-color|text-align|color|border-left|border-top)/i.test(
      html,
    ) || /<(?:table|blockquote|hr)\b/i.test(html)
  )
}

const RICH_JD_HTML_CLASS =
  'mt-3 max-w-none text-sm leading-relaxed text-slate-700 [&_h1]:mt-3 [&_h1]:mb-2 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-slate-900 [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-slate-900 [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:text-sm [&_h4]:font-semibold [&_h4]:text-slate-900 [&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_li]:leading-6 [&_li]:text-slate-700 [&_strong]:font-semibold [&_b]:font-semibold [&_em]:italic [&_i]:italic [&_u]:underline [&_s]:line-through [&_strike]:line-through [&_a]:text-sky-600 [&_a]:underline [&_blockquote]:my-3 [&_blockquote]:rounded-r-lg [&_blockquote]:border-l-4 [&_blockquote]:border-sky-500 [&_blockquote]:bg-sky-50 [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote]:text-sky-900 [&_hr]:my-4 [&_hr]:border-0 [&_hr]:border-t [&_hr]:border-slate-200 [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-slate-300 [&_th]:bg-slate-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_th]:text-slate-900 [&_td]:border [&_td]:border-slate-300 [&_td]:px-3 [&_td]:py-2'

function BulletList({ items, compact }: { items: string[]; compact?: boolean }) {
  const filtered = items
    .map((item) => String(item).trim())
    .filter((item) => Boolean(item) && !/^#{1,6}$/.test(item))
  if (!filtered.length) return null
  return (
    <ul className={compact ? 'mt-2 space-y-1.5' : 'mt-3 space-y-2.5'}>
      {filtered.map((item, index) => (
        <li key={`${item}-${index}`} className="flex items-start gap-3">
          <span
            className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#2098C8]"
            aria-hidden
          />
          <span className="text-sm leading-6 text-slate-700 sm:leading-7">
            {renderLabeledText(item)}
          </span>
        </li>
      ))}
    </ul>
  )
}

function ParagraphBlock({
  paragraphs,
  compact,
}: {
  paragraphs: string[]
  compact?: boolean
}) {
  if (!paragraphs.length) return null
  return (
    <div className={compact ? 'mt-2 space-y-2' : 'mt-3 space-y-3'}>
      {paragraphs.map((paragraph, index) => (
        <p key={`${paragraph}-${index}`} className="text-sm leading-6 text-slate-700 sm:leading-7">
          {renderLabeledText(paragraph)}
        </p>
      ))}
    </div>
  )
}

function parseFactLine(text: string): { label: string; value: string } | null {
  const match = String(text || '')
    .trim()
    .match(/^([A-Za-z][A-Za-z0-9 ./-]{0,48}):\s+(.+)$/)
  if (!match) return null
  return { label: match[1].trim(), value: match[2].trim() }
}

function renderInlineMarkdownBold(text: string): ReactNode {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g)
  if (parts.length === 1) return text
  return parts.map((part, idx) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
      <strong key={idx} className="font-semibold text-slate-900">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  )
}

function renderLabeledText(text: string) {
  const fact = parseFactLine(text)
  if (!fact) return renderInlineMarkdownBold(text)
  return (
    <>
      <span className="font-semibold text-slate-900">{fact.label}:</span>{' '}
      {renderInlineMarkdownBold(fact.value)}
    </>
  )
}

function expandSectionLines(section: JobDescriptionSection): string[] {
  return [
    ...section.paragraphs.flatMap((p) =>
      String(p)
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    ),
    ...section.bullets.map((item) => String(item).trim()).filter(Boolean),
  ]
}

function factRowsFromSection(section: JobDescriptionSection) {
  const lines = expandSectionLines(section)
  if (lines.length < 2) return null
  const rows = lines.map(parseFactLine)
  if (rows.some((row) => !row)) return null
  return rows as { label: string; value: string }[]
}

function JobDescriptionDocument({ sections }: { sections: JobDescriptionSection[] }) {
  return (
    <div className="mt-3">
      {sections.map((section, index) => {
        const facts = !section.title ? factRowsFromSection(section) : null
        const isSub = section.level === 2
        const headingClass = isSub
          ? 'text-sm font-bold text-slate-900'
          : 'text-[15px] font-bold text-slate-900 sm:text-base'
        const spacingClass = index === 0 ? '' : isSub ? 'mt-4' : 'mt-6'

        if (facts) {
          return (
            <div key={`${section.id}-${index}`} className={spacingClass}>
              <dl className="space-y-1">
                {facts.map((row) => (
                  <div key={`${row.label}-${row.value}`} className="text-sm leading-6 text-slate-700">
                    <dt className="inline font-semibold text-slate-900">{row.label}:</dt>{' '}
                    <dd className="inline">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )
        }

        return (
          <div key={`${section.id}-${index}`} className={spacingClass}>
            {section.title ? <h3 className={headingClass}>{section.title}</h3> : null}
            <ParagraphBlock paragraphs={section.paragraphs} compact={Boolean(section.title)} />
            <BulletList items={section.bullets} compact={Boolean(section.title)} />
          </div>
        )
      })}
    </div>
  )
}

function ContentSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="border-b border-slate-100 pb-6 last:border-b-0 last:pb-0">
      <SectionHeading>{title}</SectionHeading>
      <div className="mt-1">{children}</div>
    </section>
  )
}

function MetaRow({ label, value }: { label: string; value: string }) {
  if (!value || value === '—') return null
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <dt className="w-40 shrink-0 text-sm font-semibold text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{value}</dd>
    </div>
  )
}

/** Naukri-style job posting body — readable sections, no form inputs. */
export function JobPostingDetailsPanel({ job }: { job: JobPostingDetailsJob }) {
  const { show } = useJobVisibility(job)

  const rawDesc = show('jobDescription')
    ? job.fullDescription?.trim() || job.description?.trim() || job.jobOverview?.trim() || ''
    : ''
  const rawVisibility = job.publicFieldVisibility as
    | (Record<string, boolean> & { useRawJdHtml?: boolean })
    | null
    | undefined
  const isJdOnlyMode = rawVisibility?.useRawJdHtml === true
  const isHtmlDesc = looksLikeHtmlJobDescription(rawDesc)
  const sanitizedRawDesc = isHtmlDesc ? sanitizeJobHtml(rawDesc) : ''
  const renderExactRawHtml = isHtmlDesc && (isJdOnlyMode || hasRichJdFormatting(sanitizedRawDesc))

  const allDescriptionSections = renderExactRawHtml
    ? []
    : buildJobDescriptionSections(rawDesc, {
        responsibilities: show('keyResponsibilities') && !isJdOnlyMode ? job.responsibilities : [],
        preferredQualifications:
          show('qualifications') && !isJdOnlyMode ? job.preferredQualifications : [],
        candidateRequirements:
          show('candidateRequirements') && !isJdOnlyMode ? job.candidateRequirements : [],
        benefits: show('jobDescription') && !isJdOnlyMode ? job.benefits : [],
      }).filter(
        (section) =>
          sectionVisibleOnPortal(section.id, show) &&
          htmlSectionTitleVisibleOnPortal(section.title, show),
      )

  const skillsFromDescription = allDescriptionSections
    .filter((section) => section.id === 'skills' || /^skills$|^key skills$/i.test(section.title))
    .flatMap((section) => [...(section.bullets || []), ...(section.paragraphs || [])])
    .map((s) => String(s).trim())
    .filter(Boolean)

  const skills = show('skills')
    ? [
        ...new Set(
          [...(job.requiredSkills || []), ...(job.skills || []), ...skillsFromDescription]
            .map((s) => String(s).trim())
            .filter(Boolean),
        ),
      ]
    : []
  // Skills render as chips below — keep them out of the JD document body.
  const descriptionSections = allDescriptionSections.filter(
    (section) => section.id !== 'skills' && !/^skills$|^key skills$/i.test(section.title),
  )
  const languages = show('languages') && Array.isArray(job.languages) ? job.languages : []

  const metaRows: { label: string; value: string }[] = []
  if (show('nationality') && job.nationality) {
    metaRows.push({ label: 'Nationality', value: displayJobField(job.nationality) })
  }
  if (show('industryType') && job.industryType) {
    metaRows.push({ label: 'Industry', value: displayJobField(job.industryType) })
  }
  if (show('employmentType') && job.employmentType) {
    metaRows.push({
      label: 'Employment Type',
      value: String(job.employmentType).replace(/_/g, ' '),
    })
  }
  if (show('qualifications') && job.education && job.education !== '-') {
    metaRows.push({ label: 'Education', value: job.education })
  }
  if (show('priority') && job.priority) {
    metaRows.push({ label: 'Priority', value: String(job.priority) })
  }
  if (show('targetHireDate') && job.targetHireDate) {
    metaRows.push({ label: 'Target hire date', value: String(job.targetHireDate) })
  }
  if (show('openings') && job.openings != null) {
    metaRows.push({
      label: 'Openings',
      value: `${job.openings} position${job.openings === 1 ? '' : 's'}`,
    })
  }
  if (show('contactPerson') && job.contactPerson) {
    metaRows.push({ label: 'Contact person', value: String(job.contactPerson) })
  }

  return (
    <div className="space-y-6">
      {renderExactRawHtml ? (
        <ContentSection title="Job description">
          <div
            className={RICH_JD_HTML_CLASS}
            dangerouslySetInnerHTML={{ __html: sanitizedRawDesc }}
          />
        </ContentSection>
      ) : descriptionSections.length > 0 ? (
        <ContentSection title="Job description">
          <JobDescriptionDocument sections={descriptionSections} />
        </ContentSection>
      ) : rawDesc ? (
        <ContentSection title="Job description">
          {isHtmlDesc ? (
            <div
              className={RICH_JD_HTML_CLASS}
              dangerouslySetInnerHTML={{ __html: sanitizedRawDesc }}
            />
          ) : (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-700">{rawDesc}</p>
          )}
        </ContentSection>
      ) : show('jobDescription') ? (
        <ContentSection title="Job description">
          <p className="text-sm text-slate-500">No description provided for this role.</p>
        </ContentSection>
      ) : null}

      {skills.length > 0 ? (
        <ContentSection title="Key skills">
          <div className="mt-3 flex flex-wrap gap-2">
            {skills.map((skill, index) => (
              <span
                key={`${skill}-${index}`}
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm"
              >
                {skill}
              </span>
            ))}
          </div>
        </ContentSection>
      ) : null}

      {languages.length > 0 ? (
        <ContentSection title="Languages">
          <div className="mt-3 flex flex-wrap gap-2">
            {languages.map((row, index) => (
              <span
                key={`${row.language}-${index}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                <Languages size={13} className="text-slate-400" />
                {row.language}
                <span className="text-slate-300">·</span>
                {row.proficiency}
              </span>
            ))}
          </div>
        </ContentSection>
      ) : null}

      {metaRows.length > 0 ? (
        <ContentSection title="Job details">
          <dl className="mt-3 space-y-3">
            {metaRows.map((row) => (
              <MetaRow key={row.label} label={row.label} value={row.value} />
            ))}
          </dl>
        </ContentSection>
      ) : null}

      {show('aboutCompany') && String(job.aboutCompany || '').trim() ? (
        <ContentSection title="About the company">
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {String(job.aboutCompany).trim()}
          </p>
        </ContentSection>
      ) : null}

      {show('recruiterProfile') && job.recruiterProfile?.name ? (
        <ContentSection title="Recruiter">
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3">
            {job.recruiterProfile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={job.recruiterProfile.avatarUrl}
                alt={job.recruiterProfile.name}
                className="h-12 w-12 rounded-full object-cover ring-1 ring-slate-200"
              />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <UserRound size={22} />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900">{job.recruiterProfile.name}</p>
              {job.recruiterProfile.designation ? (
                <p className="mt-0.5 text-xs text-slate-500">{job.recruiterProfile.designation}</p>
              ) : (
                <p className="mt-0.5 text-xs text-slate-500">Hiring recruiter</p>
              )}
            </div>
          </div>
        </ContentSection>
      ) : null}

      {job.postedDate ? (
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <Clock3 size={13} />
          Posted {job.postedDate}
        </p>
      ) : null}
    </div>
  )
}

/** Compact chips for job list cards (candidate-facing only) */
export function JobCardMetaChips({ job }: { job: JobPostingDetailsJob }) {
  const { show } = useJobVisibility(job)

  const chips: string[] = []
  if (show('location') && job.city) chips.push(job.city)
  if (show('employmentType') && job.employmentType) {
    chips.push(String(job.employmentType).replace(/_/g, ' '))
  }
  if (chips.length === 0) return null
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <span
          key={chip}
          className="inline-flex rounded-full border border-slate-200 bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600"
        >
          {chip}
        </span>
      ))}
    </div>
  )
}
