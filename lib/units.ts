// UK / US unit + terminology conversion. The sizing engine always works in
// metric (mm², metres) — these helpers convert only what the visitor sees.
export type Units = 'uk' | 'us'

export const M_TO_FT = 3.28084

export function fmtLen(m: number, us: boolean) {
  if (!us) return `${m} m`
  const ft = m * M_TO_FT
  return `${ft % 1 === 0 ? ft.toFixed(0) : ft.toFixed(1)} ft`
}

// AWG ladder: smallest standard gauge whose cross-section is ≥ the metric
// requirement. The 3% drop rule is identical — only the label changes.
const AWG: { g: string; mm2: number }[] = [
  { g: '14', mm2: 2.08 }, { g: '12', mm2: 3.31 }, { g: '10', mm2: 5.26 },
  { g: '8', mm2: 8.37 }, { g: '6', mm2: 13.3 }, { g: '4', mm2: 21.1 },
  { g: '2', mm2: 33.6 }, { g: '1/0', mm2: 53.5 }, { g: '2/0', mm2: 67.4 },
  { g: '4/0', mm2: 107 },
]

export function toAwg(mm2: number) {
  return (AWG.find((a) => a.mm2 >= mm2) ?? AWG[AWG.length - 1]).g
}

export function fmtGauge(mm2: number, us: boolean) {
  return us ? `${toAwg(mm2)} AWG` : `${mm2} mm²`
}

// '16–25mm²' → '10–6 AWG' — maps each bound to the nearest gauge ≥ it.
export function fmtGaugeRange(label: string, us: boolean) {
  if (!us) return label
  const nums = label.match(/\d+(\.\d+)?/g)
  if (!nums) return label
  return `${nums.map((n) => toAwg(Number(n))).join('–')} AWG`
}

// Engine fuse-type labels → US naming (MRBF = marine rated battery fuse,
// the common US battery-terminal format; blade/ATO is universal).
export function fmtFuseType(type: string, us: boolean) {
  if (!us) return type
  if (type === 'MEGA / MIDI') return 'MRBF / ANL'
  return type
}

// Terminology that changes between UK and US builds.
export function terms(us: boolean) {
  return {
    acVolts: us ? '120V' : '240V',
    acV: us ? '120' : '240',
    houseBattery: us ? 'house' : 'leisure',
    houseBatteryTitle: us ? 'House battery' : 'Leisure battery',
    rcd: us ? 'GFCI' : 'RCD',
    consumerUnit: us ? 'breaker panel' : 'consumer unit',
    consumerUnitTitle: us ? 'Breaker panel' : 'Consumer unit',
    mainFuseType: us ? 'MRBF/ANL' : 'MEGA',
    fuseWithin: us ? 'within 7 in of battery +' : 'within 300mm of battery +',
    // ABYC E-11: fuse within 7 in of the battery (40 in if sheathed).
    // UK practice: within 300mm.
    cableType: us ? 'marine-grade cable' : 'tri-rated cable',
    shoreCable: us ? '10/3 or 12/3 AWG cable' : '2.5mm² 3-core flexible cable',
    standard: us
      ? 'ABYC E-11 / NEC Article 551 aware guidance'
      : 'BS EN 1648 / BS 7671 §721 aware guidance',
    priceCta: us ? '~$17 USD (£12.99)' : '£12.99',
  }
}
