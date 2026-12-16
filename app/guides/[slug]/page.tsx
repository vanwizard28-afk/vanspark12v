import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Zap, ArrowRight, ChevronDown } from 'lucide-react'
import { GUIDES, buildLink } from '@/lib/guides'
import { CALC_PAGES } from '@/lib/calculators'

type Props = { params: Promise<{ slug: string }> }

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const g = GUIDES.find((g) => g.slug === slug)
  if (!g) return {}
  return {
    title: g.metaTitle,
    description: g.description,
    alternates: { canonical: `/guides/${slug}` },
    openGraph: { title: g.metaTitle, description: g.description, type: 'article', url: `/guides/${slug}` },
  }
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) notFound()

  // Three sibling guides for internal linking — deterministic wrap-around
  // so every guide links onward and no two pages share the same set.
  const idx = GUIDES.indexOf(guide)
  const related = [1, 2, 3].map((i) => GUIDES[(idx + i) % GUIDES.length])
  const calcPage = guide.relatedCalc ? CALC_PAGES.find((p) => p.slug === guide.relatedCalc) : null

  return (
    <main className="min-h-screen bg-[#090d13] text-slate-100">
      <div className="mx-auto max-w-3xl px-5 py-14">
        <Link href="/" className="mb-10 flex items-center gap-3" aria-label="Back to VanSpark">
          <span className="grid size-9 place-items-center rounded-xl bg-amber-400 text-slate-950"><Zap className="size-5 fill-current" /></span>
          <span className="text-sm font-bold tracking-tight">VanSpark <span className="text-amber-400">12V Pro</span></span>
        </Link>

        <nav className="text-[10px] font-bold uppercase tracking-wider text-slate-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-amber-300">Calculator</Link>
          <span className="mx-2 text-slate-700">/</span>
          <Link href="/guides" className="hover:text-amber-300">Guides</Link>
          <span className="mx-2 text-slate-700">/</span>
          <span className="text-amber-300">{guide.slug.replace(/-/g, ' ')}</span>
        </nav>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{guide.title}</h1>
        <p className="mt-4 text-sm leading-6 text-slate-400">{guide.intro}</p>

        <Link
          href={buildLink(guide.buildIds)}
          className="mt-8 flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/[0.08] p-5 transition hover:border-amber-400/60 hover:bg-amber-400/[0.12]"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-400">Try it live</p>
            <p className="mt-1 text-sm font-semibold text-white">{guide.ctaLabel} — calculator opens pre-configured for this setup</p>
          </div>
          <ArrowRight className="size-5 shrink-0 text-amber-300" />
        </Link>

        {calcPage && (
          <Link
            href={`/calculators/${calcPage.slug}`}
            className="mt-3 flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#111822] p-4 transition hover:border-amber-400/30"
          >
            <p className="text-xs text-slate-400">Want the dedicated tool? <span className="font-semibold text-slate-200">{calcPage.title} →</span></p>
            <ArrowRight className="size-4 shrink-0 text-slate-600" />
          </Link>
        )}

        <div className="mt-12 grid gap-10">
          {guide.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-semibold text-white">{section.heading}</h2>
              {section.body?.map((p, i) => (
                <p key={i} className="mt-3 text-sm leading-6 text-slate-400">{p}</p>
              ))}
              {section.table && (
                <div className="mt-4 overflow-x-auto rounded-xl border border-white/[0.08]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-950/60 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>{section.table.head.map((h) => <th key={h} className="px-4 py-2.5">{h}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06] text-slate-300">
                      {section.table.rows.map((row, i) => (
                        <tr key={i}>{row.map((cell, j) => <td key={j} className="px-4 py-2.5">{cell}</td>)}</tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {section.list && (
                <ul className="mt-4 space-y-2">
                  {section.list.map((item, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-6 text-slate-400">
                      <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-amber-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <section className="mt-14">
          <h2 className="text-lg font-semibold text-white">Common questions</h2>
          <div className="mt-4 grid gap-3">
            {guide.faqs.map(([q, a]) => (
              <details key={q} className="group rounded-xl border border-white/[0.08] bg-[#111822] px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-slate-200 [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="size-4 shrink-0 text-slate-500 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-xs leading-5 text-slate-400">{a}</p>
              </details>
            ))}
          </div>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: guide.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
              }),
            }}
          />
        </section>

        {/* Paid CTA — the guide funnels into a pre-configured build, and
            from there into the £12.99 printable workshop PDF. */}
        <Link
          href={buildLink(guide.buildIds)}
          className="mt-12 flex items-center justify-between rounded-xl border border-amber-400/30 bg-gradient-to-br from-amber-400/[0.1] to-[#111822] p-5 transition hover:border-amber-400/60"
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-400">Take it into the van</p>
            <p className="mt-1.5 text-sm font-semibold text-white">Save My Build — Printable Workshop PDF</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">Size this setup free in the calculator, then save the printable wiring schematic, fuse schedule and shopping cut-list — £12.99.</p>
          </div>
          <ArrowRight className="size-5 shrink-0 text-amber-300" />
        </Link>

        <nav className="mt-10 border-t border-white/[0.07] pt-8" aria-label="Related guides">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Related Campervan Electrical Guides</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {related.map((g) => (
              <li key={g.slug}>
                <Link href={`/guides/${g.slug}`} className="block h-full rounded-xl border border-white/[0.08] bg-[#111822] p-4 text-sm font-medium text-slate-200 transition hover:border-amber-400/30 hover:text-amber-300">{g.title}</Link>
              </li>
            ))}
          </ul>
          <Link href="/" className="mt-4 inline-block text-sm text-slate-400 transition hover:text-slate-200">← Back to the calculator</Link>
        </nav>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Article',
              headline: guide.title,
              description: guide.description,
              image: 'https://www.vanspark.co.uk/apple-icon.png',
              mainEntityOfPage: `https://www.vanspark.co.uk/guides/${guide.slug}`,
              author: { '@type': 'Organization', name: 'VanSpark', url: 'https://www.vanspark.co.uk' },
              publisher: { '@type': 'Organization', name: 'VanSpark', url: 'https://www.vanspark.co.uk' },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Calculator', item: 'https://www.vanspark.co.uk/' },
                { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://www.vanspark.co.uk/guides' },
                { '@type': 'ListItem', position: 3, name: guide.title, item: `https://www.vanspark.co.uk/guides/${guide.slug}` },
              ],
            }),
          }}
        />
      </div>
    </main>
  )
}
