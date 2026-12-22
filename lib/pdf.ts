import type { jsPDF } from 'jspdf'
import type { BuildState } from './build-state'
import { INVERTER_RUN_M, parallelPairSize, voltageDropPct, type SystemSizing } from './electrical'
import { ECOWORTHY_AFFILIATE_URL } from './retail'
import { fmtGauge, fmtLen, fmtFuseType, terms } from './units'

const AMBER: [number, number, number] = [217, 119, 6]
const SLATE: [number, number, number] = [71, 85, 105]
const INK: [number, number, number] = [15, 23, 42]

const HEAD = {
  fillColor: [30, 41, 59] as [number, number, number],
  textColor: [226, 232, 240] as [number, number, number],
  fontStyle: 'bold' as const,
  fontSize: 8.5,
}
const TABLE = { fontSize: 8.5, textColor: INK, cellPadding: 2.0 }
const ZEBRA = { fillColor: [248, 250, 252] as [number, number, number] }

const SAFETY_TITLE = 'IMPORTANT — CALCULATED GUIDANCE, NOT AN INSTALLATION DESIGN'
const safetyBody = (us: boolean) =>
  'This blueprint is generated from the loads, distances and settings you entered. It provides theoretical sizing ' +
  `guidance — cable cross-sections, fuse ratings, battery and solar capacity — calculated to ${us ? 'ABYC E-11 / ' +
    'NEC Article 551-aware rules of thumb. It is not a finished physical installation design. Cable ampacity, fuse ' +
    'selection and all 120V protection depend on real-world conditions — ambient temperature, cable bundling, ' +
    'routing paths and enclosure — that can only be verified on site. A competent person must verify every cable, ' +
    'fuse and protective device against the actual installation before energising, and all 120V work must be ' +
    'installed and tested by a qualified person.' : 'BS EN 1648 / ' +
    'BS 7671 §721-aware rules of thumb. It is not a finished physical installation design. Cable ampacity, fuse ' +
    'selection and all 230V protection depend on real-world conditions — ambient temperature, cable bundling, ' +
    'routing paths and enclosure — that can only be verified on site. A competent person must verify every cable, ' +
    'fuse and protective device against the actual installation before energising, and all 230V work must be ' +
    'installed and tested by a qualified person.'}`

// Simplified single-line block diagram: charging sources → battery → protected distribution.
function systemDiagram(doc: jsPDF, x: number, y: number, w: number, s: SystemSizing, state: BuildState) {
  const us = state.units === 'us'
  const t = terms(us)
  const colA = 46
  const colB = 42
  const gap = 10
  const colC = w - colA - colB - gap * 2
  const bh = 13
  const bx = x + colA + gap
  const cx = bx + colB + gap
  const batMid = y + 24

  const box = (bx0: number, by0: number, bw: number, bh0: number, lines: string[]) => {
    doc.setFillColor(248, 250, 252)
    doc.setDrawColor(148, 163, 184)
    doc.setLineWidth(0.3)
    doc.roundedRect(bx0, by0, bw, bh0, 1.5, 1.5, 'FD')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.2)
    doc.setTextColor(...INK)
    const lh = 3.8
    const ty = by0 + bh0 / 2 - ((lines.length - 1) * lh) / 2 + 1.3
    lines.forEach((line, i) => doc.text(line, bx0 + bw / 2, ty + i * lh, { align: 'center' }))
  }
  const wire = (x1: number, y1: number, x2: number, y2: number) => {
    doc.setDrawColor(100, 116, 139)
    doc.setLineWidth(0.5)
    doc.line(x1, y1, x2, y2)
  }

  const sources = [
    [`${s.solarW}W solar array`, `${s.mpptA}A MPPT`],
    ['Starter battery', '30A DC-DC'],
    us ? ['Shore power', '30A NEMA inlet'] : ['Shore power', '20A charger'],
  ]
  sources.forEach((lines, i) => {
    const by = y + i * (bh + 4.5)
    box(x, by, colA, bh, lines)
    wire(x + colA, by + bh / 2, bx, batMid)
  })

  box(bx, y + 9, colB, 30, [t.houseBatteryTitle, `${s.batteryAh}Ah ${state.chemistry}`, `${state.sysVolts}V nominal`])
  wire(bx + colB / 2, y + 39, bx + colB / 2, y + 43)
  box(bx, y + 43, colB, 7, ['Negatives via SmartShunt'])
  // Single-point chassis bond — ground symbol under the shunt box.
  const gx = bx + colB / 2
  const gy = y + 50
  wire(gx, gy, gx, gy + 3)
  doc.setDrawColor(100, 116, 139)
  doc.line(gx - 3, gy + 3, gx + 3, gy + 3)
  doc.line(gx - 2, gy + 4.5, gx + 2, gy + 4.5)
  doc.line(gx - 1, gy + 6, gx + 1, gy + 6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(5.8)
  doc.setTextColor(...SLATE)
  doc.text('chassis bond', gx + 4, gy + 5)

  const consumers = [
    { lines: [`${s.mainFuseA}A fuse > isolator`, 'positive busbar'], wire: fmtGauge(s.mainCable.size, us) },
    { lines: [`Fuse block ${Math.max(6, s.branches.length + 2)}-way`, `${s.branches.length} × 12V circuits`], wire: '' },
    s.inverterSupply
      ? { lines: [`${s.inverterSupply.fuseA}A fuse > inverter ${s.inverterW}W`, `${t.acVolts} via ${t.rcd}`], wire: fmtGauge(s.inverterSupply.cable.size, us) }
      : { lines: ['(no inverter)', '12V-only build'], wire: '' },
  ]
  consumers.forEach((c, i) => {
    const by = y + i * (bh + 4.5)
    box(cx, by, colC, bh, c.lines)
    wire(bx + colB, batMid, cx, by + bh / 2)
    if (c.wire) {
      const lx = bx + colB + (cx - bx - colB) / 2
      const ly = (batMid + by + bh / 2) / 2 - 2.2
      // White backing keeps the gauge clear of the wire and neighbouring boxes.
      doc.setFillColor(255, 255, 255)
      doc.rect(lx - 9.5, ly - 2.4, 19, 3.8, 'F')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(5.8)
      doc.setTextColor(...SLATE)
      doc.text(c.wire, lx, ly, { align: 'center' })
    }
  })
}

export async function downloadBlueprint(state: BuildState, s: SystemSizing) {
  const us = state.units === 'us'
  const t = terms(us)
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const margin = 14
  const contentW = pageW - margin * 2
  let y = 20

  // Header
  doc.setFillColor(9, 13, 19)
  doc.rect(0, 0, pageW, 34, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(17)
  doc.setTextColor(255, 255, 255)
  doc.text(`VanSpark ${state.sysVolts}V Pro`, margin, 15)
  doc.setFontSize(10)
  doc.setTextColor(251, 191, 36)
  doc.text('WORKSHOP BUILD BLUEPRINT', margin, 23)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(148, 163, 184)
  const date = new Date().toLocaleDateString(us ? 'en-US' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  doc.text(`Generated ${date} · ${state.sysVolts}V DC · ${us ? 'US · AWG / ft' : 'UK · mm² / m'} · ${state.season} preset · ${t.standard}`, margin, 29)

  y = 40
  const need = (h: number) => {
    if (y + h > 279) {
      doc.addPage()
      y = 20
    }
  }
  const section = (title: string) => {
    // Reserve room for the heading plus a table header and first body row —
    // a heading alone at the foot of a page orphans the table that follows.
    need(28)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(...AMBER)
    doc.text(title.toUpperCase(), margin, y)
    y += 2.5
  }
  const afterTable = () => {
    y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y) + 7
  }

  // Contents strip
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  doc.text('Inside this pack: system diagram & summary · equipment list · cable schedule · fuse schedule · installation checklist · fuse labels & sign-off', margin, y)
  y += 6

  // 0 — Safety & scope notice
  doc.setFontSize(8.5)
  const safetyLines = doc.splitTextToSize(safetyBody(us), contentW - 10) as string[]
  const boxH = 8 + safetyLines.length * 3.8 + 4
  need(boxH)
  doc.setFillColor(255, 251, 235)
  doc.setDrawColor(245, 158, 11)
  doc.roundedRect(margin, y, contentW, boxH, 1.5, 1.5, 'FD')
  doc.setFillColor(...AMBER)
  doc.rect(margin, y, 2.5, boxH, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...AMBER)
  doc.text(SAFETY_TITLE, margin + 6, y + 6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...INK)
  doc.text(safetyLines, margin + 6, y + 11)
  y += boxH + 8

  // 1 — System diagram & summary
  section('1 · System diagram & summary')
  need(64)
  systemDiagram(doc, margin, y, contentW, s, state)
  y += 59
  doc.setFontSize(7.5)
  doc.setTextColor(...SLATE)
  doc.text('Simplified single-line diagram — indicative layout only, not to scale. Route and mount to suit your vehicle.', margin, y)
  y += 5
  doc.text(
    `Basis of calculation: ${state.autonomy} day${state.autonomy > 1 ? 's' : ''} autonomy · ${state.sunHours}h peak sun (${state.season}) · ` +
      `${state.current}A main load · ${fmtLen(state.distance, us)} main run · ${fmtLen(state.branchRun, us)} branch runs · ${state.chemistry}`,
    margin,
    y,
  )
  y += 7
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Component', 'Specification']],
    body: [
      ['Daily energy demand', `${s.dailyWh.toFixed(0)} Wh · ${s.dailyAh.toFixed(1)} Ah`],
      ['Battery bank', `${s.batteryAh}Ah ${state.chemistry} @ ${state.sysVolts}V · ${state.autonomy} day${state.autonomy > 1 ? 's' : ''} autonomy`],
      ['Solar charging', `${s.solarW}W array · ${s.mpptA}A MPPT · incl. 30% real-world derate`],
      ['Inverter', s.inverterW > 0 ? `${s.inverterW}W pure sine · 20% surge margin` : 'Not required — 12V-only build'],
      ['Main battery feed', `${fmtGauge(s.mainCable.size, us)} over ${fmtLen(state.distance, us)} one-way (${s.mainCable.dropPct.toFixed(1)}% drop, limit 3%) · ${s.mainFuseA}A ${fmtFuseType(s.mainFuseType, us)} fuse`],
      ['DC-DC charging', `~30A smart charger at ${state.sysVolts}V bank voltage (~${30 * state.sysVolts}W — actual yield varies by charger model), fused at both batteries`],
      ['Shore power', us ? '20A charger · 30A NEMA / GFCI-protected shore power' : '20A mains charger · RCD-protected hookup'],
    ],
    headStyles: HEAD,
    styles: TABLE,
    rowPageBreak: 'avoid',
    alternateRowStyles: ZEBRA,
  })
  afterTable()

  // 2 — Equipment list
  const bomCableRows = Object.entries(s.cableMetres)
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([g, m]) => [`${fmtGauge(Number(g), us)} ${t.cableType}`, 'red + black', fmtLen(m, us)])
  const fuseSummary = Object.entries(s.bladeFuseCount)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([f, c]) => `${c}× ${f}A`)
    .join(' · ')
  section('2 · Equipment list')
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Item', 'Detail', 'Qty']],
    body: [
      [t.houseBatteryTitle, `${state.chemistry} · ${s.batteryAh}Ah min bank`, `${Math.max(1, Math.ceil(s.batteryAh / 100))}× 100Ah`],
      ['Solar panels', 'rigid mono · MC4', `${Math.max(1, Math.ceil(s.solarW / 200))}× 200W`],
      ['MPPT controller', 'SmartSolar class', `1× ${s.mpptA}A`],
      ...(s.inverterW > 0 ? [['Pure sine inverter', `${state.sysVolts}V continuous`, `1× ${s.inverterW}W`]] : []),
      ['DC-DC charger', 'ignition sense', '1× 30A'],
      ['Mains charger', 'shore top-up', '1× 20A'],
      ['Battery monitor', 'SmartShunt in negative', '1'],
      ['Isolator + busbars', 'cut-off + pos/neg pair', '1 set'],
      ['Fuse block', `${s.branches.length} circuits + spares`, `${Math.max(6, s.branches.length + 2)}-way`],
      ...bomCableRows,
      [`${fmtFuseType(s.mainFuseType, us)} fuse + holder`, t.fuseWithin, `1× ${s.mainFuseA}A`],
      ['Tinned copper lugs', `${fmtGauge(s.mainCable.size, us)} main + inverter runs · adhesive heat-shrink`, '6'],
      ...(fuseSummary ? [['Blade fuses', '1.25× circuit load', fuseSummary]] : []),
      ...(s.inverterW > 0 ? [[`AC ${t.consumerUnit}`, `${t.rcd} + ${t.shoreCable}`, '1']] : []),
    ],
    headStyles: HEAD,
    styles: TABLE,
    rowPageBreak: 'avoid',
    alternateRowStyles: ZEBRA,
  })
  afterTable()
  need(9)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  doc.textWithLink('Shop this kit at our hardware partner: uk.eco-worthy.com', margin, y, { url: ECOWORTHY_AFFILIATE_URL })
  y += 9

  // 3 — Cable schedule
  const cableRows: string[][] = [
    [
      'Battery > isolator > +ve busbar (main feed)',
      fmtGauge(s.mainCable.size, us),
      fmtLen(state.distance, us),
      `~${fmtLen(Math.ceil(state.distance * 2 * 1.1), us)}`,
      `${s.mainCable.dropPct.toFixed(1)}%`,
      `${s.mainFuseA}A ${fmtFuseType(s.mainFuseType, us)}`,
    ],
  ]
  if (s.inverterSupply) {
    const inv = s.inverterSupply
    cableRows.push([
      `Battery > inverter (${s.inverterW}W)`,
      fmtGauge(inv.cable.size, us),
      fmtLen(INVERTER_RUN_M, us),
      `~${fmtLen(Math.ceil(INVERTER_RUN_M * 2 * 1.1), us)}`,
      `${inv.cable.dropPct.toFixed(1)}%`,
      `${inv.fuseA}A ${fmtFuseType(inv.fuseType, us)}`,
    ])
    if (!inv.cable.pass) {
      const pair = parallelPairSize(inv.cable, inv.fuseA)
      cableRows.push([
        '   exceeds single-conductor limits',
        'parallel runs',
        '—',
        pair ? `2× ${fmtGauge(pair, us)} per pole, equal length` : 'or use a higher-voltage bank',
        '—',
        'verify fuse vs combined ampacity',
      ])
    }
  }
  for (const b of s.branches) {
    cableRows.push([
      `Fuse block > ${b.name}`,
      fmtGauge(b.wireMm2, us),
      fmtLen(state.branchRun, us),
      fmtLen(b.metres, us),
      `${voltageDropPct(b.amps, state.branchRun, b.wireMm2).toFixed(1)}%`,
      `${b.fuseA}A blade`,
    ])
  }
  section('3 · Cable schedule')
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Run', 'Cable', 'One-way', 'Pos + neg', 'Drop', 'Protected by']],
    body: cableRows,
    headStyles: HEAD,
    styles: TABLE,
    rowPageBreak: 'avoid',
    alternateRowStyles: ZEBRA,
  })
  afterTable()
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  need(10)
  doc.text(
    doc.splitTextToSize(
      `Main & inverter feed terminations: tinned copper lugs matched to the ${fmtGauge(s.mainCable.size, us)} conductor, ` +
        'hex/indent crimped — never solder-only — sealed with adhesive-lined heat-shrink, and re-torqued after the first week. ' +
        'Support every run at roughly 300mm intervals and keep positive and negative together.',
      contentW,
    ),
    margin,
    y,
  )
  y += 11

  // 4 — Fuse schedule
  const fuseRows: string[][] = [
    [`Main feed — ${t.fuseWithin}`, `${fmtFuseType(s.mainFuseType, us)} + holder`, `${s.mainFuseA}A`, `${fmtGauge(s.mainCable.size, us)} main run`],
  ]
  if (s.inverterSupply) {
    fuseRows.push([
      `Inverter feed — ${t.fuseWithin}`,
      fmtFuseType(s.inverterSupply.fuseType, us),
      `${s.inverterSupply.fuseA}A`,
      `${fmtGauge(s.inverterSupply.cable.size, us)} inverter run`,
    ])
  }
  for (const b of s.branches) {
    fuseRows.push([`Fuse block — ${b.name}`, 'Blade', `${b.fuseA}A`, `${fmtGauge(b.wireMm2, us)} · ${b.amps.toFixed(1)}A load`])
  }
  fuseRows.push(['DC-DC charger — both ends', us ? 'MIDI / MRBF' : 'MIDI / MEGA', '40A', `starter + ${t.houseBattery} battery sides`])
  if (s.inverterW > 0) {
    fuseRows.push([`${t.acVolts} ${t.consumerUnit}`, us ? 'GFCI + breakers' : '30mA RCD + MCBs', '—', 'specify & test by qualified person'])
  }
  section('4 · Fuse schedule')
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Location / circuit', 'Device', 'Rating', 'Protects']],
    body: fuseRows,
    headStyles: HEAD,
    styles: TABLE,
    rowPageBreak: 'avoid',
    alternateRowStyles: ZEBRA,
  })
  afterTable()

  // 5 — Installation checklist
  section('5 · Installation checklist')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  doc.text('Work through in order. Tick each step only once physically verified — not just planned.', margin, y + 3)
  y += 7
  const phases: { phase: string; steps: string[] }[] = [
    {
      phase: 'Stage 1 — Plan & mount',
      steps: [
        `Confirm final positions for battery, chargers, inverter and fuse block — keep the inverter within ${fmtLen(INVERTER_RUN_M, us)} of the battery`,
        `Securely mount the ${s.batteryAh}Ah battery bank in a ventilated compartment`,
        'Mount busbars, master isolator, SmartShunt and fuse block; label every circuit before wiring',
      ],
    },
    {
      phase: 'Stage 2 — Run cable',
      steps: [
        `Run the ${fmtGauge(s.mainCable.size, us)} main feed via the isolator — keep positive and negative together`,
        `Run each branch circuit to the cable schedule lengths; support cable roughly every ${us ? '12 in' : '300mm'}`,
        'Fit grommets where cables pass through metal and conduit in abrasion-prone areas',
        ...(s.inverterSupply
          ? [`Run the ${fmtGauge(s.inverterSupply.cable.size, us)} inverter feed — short, direct, and away from signal wiring`]
          : []),
      ],
    },
    {
      phase: 'Stage 3 — Protect & terminate',
      steps: [
        `Fit the ${s.mainFuseA}A ${fmtFuseType(s.mainFuseType, us)} fuse ${us ? 'within 7 in' : 'within 300mm'} of the battery positive terminal`,
        'Fit fuses per the fuse schedule — every cable protected at or below its ampacity',
        'Bond the negative busbar to the vehicle chassis at a single, unpainted point — never bond negative in multiple places',
        ...(s.inverterSupply ? ['Earth the inverter chassis to the same single bonding point'] : []),
        'Crimp heavy lugs with a hex/indent tool and seal with adhesive heat-shrink',
        'Connect all negative returns through the SmartShunt — nothing directly to battery negative',
      ],
    },
    {
      phase: 'Stage 4 — Test & energise',
      steps: [
        'Verify polarity on every termination before first power-up',
        'Measure voltage drop at the furthest branch under load — confirm within 3%',
        ...(s.inverterW > 0 ? [`Have all ${t.acV}V AC work inspected and tested by a qualified person`] : []),
        'Energise via the master isolator; confirm the monitor reads correctly under charge and load',
      ],
    },
  ]
  let step = 0
  for (const { phase, steps } of phases) {
    // Keep the phase header with its table — a lone heading at a page foot
    // reads as a dangling fragment.
    need(24)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.text(phase, margin, y)
    y += 2
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Done', '#', 'Step']],
      body: steps.map((text) => {
        step += 1
        return ['', String(step).padStart(2, '0'), text]
      }),
      headStyles: HEAD,
      styles: TABLE,
      rowPageBreak: 'avoid',
      columnStyles: { 0: { cellWidth: 14 }, 1: { cellWidth: 8 } },
      alternateRowStyles: ZEBRA,
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 0) {
          doc.setDrawColor(100, 116, 139)
          doc.setLineWidth(0.3)
          doc.rect(data.cell.x + 2.5, data.cell.y + (data.cell.height - 3.2) / 2, 3.2, 3.2)
        }
      },
    })
    afterTable()
    y -= 4
  }

  // 6 — Fuse & breaker label strip
  section('6 · Fuse & breaker labels')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  doc.text('Print, cut along the dotted lines and fix beside each device — clear tape or a laminating pouch survives the garage.', margin, y + 3)
  y += 8
  const labels = [
    `MAIN FUSE · ${s.mainFuseA}A ${fmtFuseType(s.mainFuseType, us)}`,
    'MASTER ISOLATOR · OFF WHEN PARKED',
    ...(s.inverterSupply ? [`INVERTER FEED · ${s.inverterSupply.fuseA}A ${fmtFuseType(s.inverterSupply.fuseType, us)}`] : []),
    'NEGATIVE > SINGLE CHASSIS BOND',
    'ALL NEGS VIA SHUNT',
    `DC-DC · 40A FUSED BOTH ENDS`,
    ...s.branches.map((b) => `${b.name.toUpperCase()} · ${b.fuseA}A`),
  ]
  const perRow = 3
  const labelGap = 3
  const labelW = (contentW - labelGap * (perRow - 1)) / perRow
  const labelH = 10
  for (let i = 0; i < labels.length; i += perRow) {
    need(labelH + labelGap)
    labels.slice(i, i + perRow).forEach((label, col) => {
      const lx = margin + col * (labelW + labelGap)
      doc.setDrawColor(148, 163, 184)
      doc.setLineWidth(0.25)
      doc.setLineDashPattern([1.2, 1.2], 0)
      doc.roundedRect(lx, y, labelW, labelH, 1, 1, 'D')
      doc.setLineDashPattern([], 0)
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(6.2)
      doc.setTextColor(...INK)
      doc.text(doc.splitTextToSize(label, labelW - 4)[0] as string, lx + labelW / 2, y + 6, { align: 'center' })
    })
    y += labelH + labelGap
  }
  y += 3

  // 7 — Sign-off
  section('7 · Sign-off')
  need(24)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...SLATE)
  doc.text(`Complete once the checklist above is ticked. All ${t.acV}V AC work must be signed off by a qualified person.`, margin, y + 3)
  y += 8
  const signBoxes = ['Installed by', s.inverterW > 0 ? 'AC verified by (qualified person)' : 'Verified by', 'Date energised']
  const sbW = (contentW - 8) / 3
  signBoxes.forEach((label, i) => {
    const lx = margin + i * (sbW + 4)
    doc.setDrawColor(148, 163, 184)
    doc.setLineWidth(0.3)
    doc.rect(lx, y, sbW, 18)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.5)
    doc.setTextColor(...SLATE)
    doc.text(label.toUpperCase(), lx + 2.5, y + 4.5)
    doc.line(lx + 2.5, y + 14.5, lx + sbW - 2.5, y + 14.5)
  })
  y += 24

  // Footer on every page
  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(...SLATE)
    doc.text(`VanSpark ${state.sysVolts}V Pro · Calculated guidance only — verify all protection and ${t.acV}V work on site with a competent installer.`, margin, 290)
    doc.text(`${i} / ${pages}`, pageW - margin, 290, { align: 'right' })
  }

  doc.save(`vanspark-${state.sysVolts}v-blueprint-${new Date().toISOString().slice(0, 10)}.pdf`)
}
