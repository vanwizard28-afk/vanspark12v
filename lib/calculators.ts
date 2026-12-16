import type { BuildState } from './build-state'
import type { GuideSection } from './guides'

// Interactive tool landing pages — each targets a specific calculator query
// and deep-links into the main calculator pre-configured for that job.
// Copy is written per page; nothing here is template-spun.
export type CalcPage = {
  slug: string
  title: string
  metaTitle: string
  description: string
  intro: string
  sections: GuideSection[]
  faqs: [string, string][]
  state: Partial<BuildState> & { activeIds?: string[] }
  ctaLabel: string
  relatedGuide?: string
  conversionTable?: boolean // render the mm²↔AWG table near the top
}

// Conventional mm² ↔ AWG pairings with our ampacity guidance — shown
// front-and-centre on the US voltage-drop page.
export const MM2_TO_AWG: [string, string, number][] = [
  ['0.5 mm²', '20 AWG', 6],
  ['0.75 mm²', '18 AWG', 9],
  ['1.0 mm²', '16 AWG', 11],
  ['1.5 mm²', '16 AWG', 15],
  ['2.5 mm²', '14 AWG', 20],
  ['4 mm²', '12 AWG', 30],
  ['6 mm²', '10 AWG', 42],
  ['10 mm²', '8 AWG', 55],
  ['16 mm²', '6 AWG', 75],
  ['25 mm²', '4 AWG', 100],
  ['35 mm²', '2 AWG', 135],
  ['50 mm²', '1/0 AWG', 170],
  ['70 mm²', '2/0 AWG', 210],
  ['95 mm²', '4/0 AWG', 250],
]

export const CALC_PAGES: CalcPage[] = [
  {
    slug: '12v-cable-voltage-drop-calculator',
    title: '12V Cable Voltage Drop Calculator',
    metaTitle: '12V Cable Voltage Drop Calculator — mm², Amps & Distance | VanSpark',
    description: 'Calculate the exact mm² cable you need for a 12V campervan circuit. Round-trip voltage drop, 3% limit, fuse pairing and ampacity check — live.',
    intro: 'Most van wiring problems come down to one thing: the current goes there AND back. Set your load current and one-way cable run below — the calculator sizes the smallest copper cable that keeps the round trip under the 3% voltage-drop rule, then pairs it with the right fuse.',
    sections: [
      {
        heading: 'How the calculation works',
        body: [
          'The engine computes drop across the full loop: drop% = 2 × amps × 0.0175 Ω·mm²/m × one-way metres ÷ cable cross-section ÷ 12V. It then walks the standard cable sizes — 0.5mm² up to 95mm² — and picks the first size that passes both the 3% drop limit and the conservative continuous-ampacity table.',
          'Your fuse comes next: rated at 1.25× your load, but never above the cable\'s ampacity. If no standard fuse fits safely under the wire\'s rating, the calculator bumps the cable up until it does — the fuse protects the conductor, not the appliance.',
        ],
      },
      {
        heading: 'Reading the result',
        body: [
          'PASS means both rules are satisfied at your stated run. FAIL means the run is too long or the load too heavy for any standard single cable — that is your cue to shorten the run, split the circuit, or consider a higher bank voltage.',
        ],
        list: [
          'Gauge shown is the minimum — going one size up is always safe and often cheaper in practice',
          'Runs inside engine bays or hot lockers deserve an extra size for temperature derating',
          'If you see the parallel-runs flag, a 24V or 48V bank is usually the cleaner fix than doubled conductors',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'A 60A main feed over a 4-metre one-way run needs 25mm² (about 4 AWG) — that is roughly 2.8% drop, just under the wire. Stretch the run to 7m and the same load jumps to 35mm². This is why battery placement decides your cable bill more than your loads do.',
        ],
      },
    ],
    faqs: [
      ['Why does the calculator double my cable run?', 'Current travels out on the positive conductor and returns on the negative, so a 4m one-way run is an 8m conductor loop. Charts and tools that only count the positive leg undersize your wiring by roughly half.'],
      ['Is 3% voltage drop the right target?', 'For a 12V campervan, yes — 3% is 0.36V, which keeps compressors, heaters and electronics happy. Standards guidance (BS EN 1648 / ABYC E-11) allows up to 10% on non-critical lighting circuits, but 3% is the safe default for everything fed from the main bus.'],
      ['Does the fuse rating affect the cable size?', 'Yes — the fuse must never exceed the cable\'s ampacity. This calculator enforces it automatically: if the fuse ladder overshoots the wire, the cable is bumped until the pairing is safe.'],
    ],
    state: { sysVolts: 12, units: 'uk', distance: 4, current: 60, activeIds: ['fridge', 'heater', 'lights', 'usb', 'fan'] },
    ctaLabel: 'Open the 12V drop calculator with this build',
    relatedGuide: 'campervan-cable-size-chart',
  },
  {
    slug: '24v-cable-voltage-drop-calculator',
    title: '24V Cable Voltage Drop Calculator',
    metaTitle: '24V Cable Voltage Drop Calculator — mm² Sizing for 24V Banks | VanSpark',
    description: 'Size 24V campervan wiring correctly. Same loads at double voltage means half the current, a quarter of the voltage drop — and much thinner, cheaper cable runs.',
    intro: 'Doubling the bank voltage halves the current for the same power — and because drop scales with current, a 24V system loses a quarter of what the same circuit would lose at 12V. This calculator sizes 24V runs in mm² under the same 3% rule, while keeping your branch circuits honest at 12V.',
    sections: [
      {
        heading: 'What changes at 24V — and what doesn\'t',
        body: [
          'The main battery feed, inverter supply and busbar wiring all get dramatically easier at 24V: a 2000W inverter pulls ~83A instead of ~167A, dropping the cable requirement from 70mm² down to 25mm² territory. Fuses, lugs and labour all shrink with it.',
          'The catch: almost all van appliances are 12V-native. A 24V bank feeds them through a 24V→12V DC-DC converter, and everything downstream of that converter — lights, pumps, USB, fridge — is sized exactly as a 12V system. The calculator models it that way: your branch circuits stay 12V regardless of bank voltage.',
        ],
      },
      {
        heading: 'When 24V earns its complexity',
        body: [
          'As a rule of thumb: once your inverter passes 2000W or your main feed exceeds ~100A, 24V starts paying for itself in copper alone. Below that, a well-designed 12V system is simpler and every component is easier to source.',
        ],
        list: [
          'The DC-DC converter rating limits your total 12V branch load — a 30A unit covers ~360W continuous',
          'Solar MPPTs handle 24V banks natively — array current halves at the same wattage',
          'Fusing on LiFePO4 banks is Class T at any voltage — interrupt rating matters more than amps',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'The same 60A distribution feed that needs 25mm² over 4m at 12V still needs 25mm² at 24V — because it is carrying 12V loads via the converter. But a 135A inverter feed over 1.5m needs just 70mm² at 24V where 12V would fail the single-conductor table entirely.',
        ],
      },
    ],
    faqs: [
      ['If the bank is 24V, are all my cables thinner?', 'No — only the wiring between the battery bank, inverter, and the 24V side of the DC-DC converter. Branch circuits run at 12V through the converter and are sized on 12V rules.'],
      ['Is 24V safe for a campervan?', 'Yes — it is still extra-low voltage (the same class as 12V), well below the 50V DC threshold where touch-safe rules change. The same fusing, bonding and cable-protection practices apply.'],
      ['Should a 2000W inverter build go 24V?', 'Strongly consider it. 2000W at 12V pulls ~167A — pushing single-cable limits and Class T fuse territory. At 24V it is ~83A on sensible cable with cheap, available protection.'],
    ],
    state: { sysVolts: 24, units: 'uk', distance: 4, current: 60, activeIds: ['fridge', 'heater', 'lights', 'usb', 'fan', 'induction'] },
    ctaLabel: 'Open the 24V drop calculator with this build',
  },
  {
    slug: '48v-cable-voltage-drop-calculator',
    title: '48V Cable Voltage Drop Calculator',
    metaTitle: '48V Cable Voltage Drop Calculator — mm² Sizing for 48V Banks | VanSpark',
    description: 'Size 48V campervan and off-grid wiring. For 3kW+ inverters and serious banks, 48V cuts current to a quarter of 12V — see the cable it unlocks.',
    intro: 'At 48V, a 3000W inverter draws ~63A — a load that would demand 250A and paralleled conductors at 12V. This is why serious off-grid banks run 48V. This calculator sizes the high-voltage side correctly while keeping your 12V branch circuits on their own rules via the converter.',
    sections: [
      {
        heading: 'Why 48V exists in van builds',
        body: [
          'At 48V the same power needs a quarter of the 12V current, and voltage drop falls by a factor of sixteen for a given cable. It is the territory of 3kW+ inverter-chargers, induction hobs run daily, and battery banks above ~10kWh — builds where 12V copper becomes physically impractical.',
          'Everything else stays 12V. A single DC-DC converter (or a small 12V auxiliary battery) feeds lights, pumps, fans and sockets exactly as they would be on a native 12V build.',
        ],
      },
      {
        heading: 'The honest trade-offs',
        body: [
          '48V is still extra-low voltage, but it sits closer to the 60V DC boundary where shock protection rules tighten. More practically: every charger path needs a 48V-compatible version — MPPTs handle it natively, but a 12V alternator needs a 12V→48V boost charger, and those are specialist hardware.',
        ],
        list: [
          'Class T fusing is non-negotiable on LiFePO4 at this scale — a 48V lithium bank can deliver enormous fault current',
          'Keep the inverter feed under 1.5m regardless of voltage — short and direct beats fat and long',
          'A common pattern: 48V bank + inverter/charger only, 12V bus fed by one DC-DC unit for everything else',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'A 3250W inverter on 48V draws ~68A — the calculator selects 25mm² for a 1.5m feed with a 100A Class T fuse. The same inverter at 12V needs 271A: beyond any single standard cable, flagged for parallel runs. That comparison is the entire argument for 48V in one line.',
        ],
      },
    ],
    faqs: [
      ['Is a 48V system still safe to touch?', '48V nominal is still classified as extra-low voltage and is not a shock hazard in normal handling, but fault currents at this scale are severe — quality fusing and clean terminations matter more, not less.'],
      ['What size of build justifies 48V?', 'Roughly: inverters above 3kW, daily induction cooking, or banks above 10kWh. Below that, 24V captures most of the benefit with far more compatible hardware.'],
      ['Can I run 48V solar on a 12V bank, or 12V solar on a 48V bank?', 'Array voltage and bank voltage are separate decisions — a decent MPPT accepts a wide input range either way. What matters is that the MPPT is rated for your bank voltage, which the calculator checks when it sizes the controller.'],
    ],
    state: { sysVolts: 48, units: 'uk', distance: 4, current: 60, activeIds: ['fridge', 'heater', 'lights', 'usb', 'fan', 'induction'] },
    ctaLabel: 'Open the 48V drop calculator with this build',
  },
  {
    slug: 'awg-voltage-drop-calculator',
    title: 'AWG Wire Gauge & Voltage Drop Calculator',
    metaTitle: 'AWG Voltage Drop Calculator — Wire Gauge for 12V Campervans | VanSpark',
    description: 'US wire gauge calculator for 12V campervans: AWG sizing by amps and feet, 3% voltage drop per ABYC E-11, plus the mm²↔AWG conversion table for working from metric charts.',
    intro: 'Working in AWG and feet? This is the same 3% voltage-drop engine, rendered in US units — set your load in amps and one-way run in feet and get the smallest gauge that keeps the loop under limit, with ABYC E-11 fuse placement built in. The mm²↔AWG conversion table below covers the cases where you are translating from a metric chart or a European kit manual.',
    conversionTable: true,
    sections: [
      {
        heading: 'The 3% rule is identical — only the labels change',
        body: [
          'US and UK van wiring run on the same physics: drop% = 2 × amps × ρ × one-way length ÷ conductor area ÷ system volts. The engine computes in metric internally and renders the nearest standard AWG gauge that meets both the drop limit and the ampacity table — you never have to convert a thing.',
          'Where the standards differ is fuse placement: ABYC E-11 wants the battery fuse within 7 inches of the positive terminal (up to 40 inches if the run is inside a sheath or conduit), and recommends MRBF or ANL formats for battery-side protection.',
        ],
      },
      {
        heading: 'mm² ↔ AWG conversion table',
        body: [
          'AWG gauges do not map cleanly onto metric sizes — each mm² size sits somewhere on the AWG ladder. The table above pairs the standard van-build sizes with their nearest AWG equivalent and the conservative continuous ampacity we design to. When in doubt between two gauges, take the thicker one — AWG numbers run backwards, so the bigger number is the thinner wire.',
        ],
      },
      {
        heading: 'Worked example (in feet)',
        body: [
          'A 60A main feed over a 13 ft one-way run lands on 4 AWG — about a 2.8% drop, same as the metric answer of 25mm². Stretch it to 20 ft and you are at 2 AWG. The physics does not care which side of the Atlantic the copper was bought on.',
        ],
      },
    ],
    faqs: [
      ['How do I convert mm² to AWG (and back)?', 'Use the conversion table above — there is no clean formula because the ladders do not align. Roughly: 2.5mm²≈14AWG, 6mm²≈10AWG, 16mm²≈6AWG, 35mm²≈2AWG, 50mm²≈1/0, 95mm²≈4/0.'],
      ['What does 1/0 or 4/0 ("aught") mean?', 'Once AWG runs out of numbers below 1, sizes switch to noughts: 1/0, 2/0, 3/0, 4/0 — each larger than the last. 4/0 is roughly 107mm² and is the typical maximum for heavy inverter feeds.'],
      ['Is the ABYC 3% rule the same as the UK one?', 'Yes — ABYC E-11 and BS EN 1648 both point at ~3% drop for critical DC circuits. ABYC additionally spells out the 7-inch fuse-from-battery rule and marine-rated conductor requirements.'],
    ],
    state: { sysVolts: 12, units: 'us', distance: 4, current: 60, activeIds: ['fridge', 'heater', 'lights', 'usb', 'fan'] },
    ctaLabel: 'Open the AWG drop calculator with this build',
  },
  {
    slug: 'inverter-size-calculator',
    title: 'Campervan Inverter Size Calculator',
    metaTitle: 'Campervan Inverter Size Calculator — Peak Load + Surge Sizing | VanSpark',
    description: 'Size your campervan inverter on simultaneous peak load plus a 20% surge margin — then see the DC cable, fuse and battery demands it creates at 12V, 24V or 48V.',
    intro: 'Inverter sizing is not about your biggest appliance — it is about everything you might run at once. This calculator sums your active AC loads, applies a 20% surge margin for inductive starts, and then shows you what that inverter demands from the DC side: amps, cable gauge, and fuse rating.',
    sections: [
      {
        heading: 'How the sizing math works',
        body: [
          'Add up every AC appliance you would realistically switch on simultaneously — not everything you own. The calculator multiplies that simultaneous peak by 1.2 for inductive surge margin, then rounds up to a standard unit size (150W increments are common in the market).',
          'The DC side is where it gets real: watts ÷ bank volts = continuous amps. A 2000W inverter on 12V pulls ~167A; on 24V, ~83A; on 48V, ~42A. The feed cable, fuse class and even your BMS rating all follow from that one number.',
        ],
      },
      {
        heading: 'The 12V ceiling',
        body: [
          'Above ~2000W, a 12V inverter feed runs out of standard single-conductor options — the calculator will flag parallel runs at that point. If your build is heading toward induction cooking or a 3kW inverter, a 24V or 48V bank is the cleaner answer than stacking copper.',
        ],
        list: [
          'Keep the battery→inverter run under 1.5m whatever the size — short and direct always wins',
          'Inverter standby draw counts too: 8W × 24h is ~190Wh/day of background load if it never sleeps',
          'Your BMS must out-rate the inverter draw, not just the battery capacity — a 200Ah bank with a 150A BMS cannot safely feed a 2000W inverter at 12V',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'Air fryer (1500W) + coffee machine (1200W) used together = 2700W simultaneous → ×1.2 = 3240W → sized to 3250W. At 12V that is a 271A feed — beyond the single-cable table. At 24V: 135A on 70mm² with a 175A Class T. At 48V: 68A on 25mm² with a 100A Class T. Same kitchen, three very different wiring jobs.',
        ],
      },
    ],
    faqs: [
      ['Do I need pure sine wave?', 'Yes for anything with a motor, compressor, or switch-mode power supply — which is nearly everything modern. Modified sine runs some resistive loads but can buzz, overheat chargers, and shorten appliance life.'],
      ['Is the 20% surge margin enough for compressor loads?', 'For typical van appliances (air fryers, coffee machines, power tools), 20% covers the brief inrush. Fridge compressors and pumps can spike harder — if the inverter has a published 2× surge rating for a few seconds, that is your buffer.'],
      ['What happens if I undersize the inverter?', 'It trips or shuts down under load — annoying but safe. The real danger is undersizing the DC cable and fuse feeding it, which is what this calculator sizes for you.'],
    ],
    state: { sysVolts: 12, units: 'uk', distance: 4, current: 60, activeIds: ['fridge', 'heater', 'lights', 'usb', 'invstandby', 'induction', 'airfryer', 'coffee'] },
    ctaLabel: 'Open the inverter calculator with this build',
    relatedGuide: 'what-size-inverter-campervan',
  },
  {
    slug: 'fridge-wiring-circuit-calculator',
    title: '12V Fridge Circuit & Cable Calculator',
    metaTitle: '12V Fridge Wiring Calculator — Cable & Fuse for Compressor Fridges | VanSpark',
    description: 'Size the dedicated circuit for a 12V compressor fridge: cable gauge by run length, fuse for compressor startup surge, and the daily energy cost it adds to your battery.',
    intro: 'The fridge is the one circuit that runs all day, every day — and it is also the most common cause of "my fridge keeps cutting out" posts on build forums. Almost always it is voltage drop on a marginal cable run. This calculator sizes the dedicated feed properly.',
    sections: [
      {
        heading: 'Why fridges get their own circuit',
        body: [
          'A 12V compressor fridge runs ~45W while cycling — only ~3.75A — but the compressor\'s startup surge can briefly hit 8–10A. On a shared or undersized circuit, other loads switching on drop the voltage enough to trip the fridge\'s low-voltage cutout. A dedicated fused run from the fuse block removes the mystery.',
          'Standard practice: 2.5mm² minimum, fused at 10A, kept as short as the layout allows. If your fridge sits at the far end of a LWB van, the calculator will tell you when 4mm² earns its keep.',
        ],
      },
      {
        heading: 'The energy cost side of the circuit',
        body: [
          'Fridges do not run continuously — they cycle. A typical 45W compressor fridge averages 30–50% duty cycle, which is why the calculator defaults to 8h/day of equivalent runtime (~360Wh). Hot weather, poor ventilation and a stuffed-to-the-roof interior all push that number up.',
        ],
        list: [
          'Set the hours slider honestly — a top-loading fridge in a Spanish summer can hit 12h/day equivalent',
          'Ventilation is free amp-hours: a hot compressor runs longer for the same cooling',
          'If the fridge shares a circuit with lights or sockets, its low-voltage cutout is a symptom, not the disease',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'A 45W fridge 4m from the fuse block: 3.75A over a 4m run sizes to 2.5mm² with a 10A blade fuse — the default pairing in the chart. Move the fridge to 8m and the same load wants 4mm² to keep the round trip under 3%.',
        ],
      },
    ],
    faqs: [
      ['Why does my fridge cut out when the pump runs?', 'Voltage drop. The pump\'s startup spike sags the shared circuit below the fridge\'s cutout threshold. Give the fridge a dedicated fused run and the fault disappears.'],
      ['What fuse should a 12V compressor fridge use?', '10A blade is the standard pairing — it covers the compressor\'s startup surge while protecting 2.5mm² cable well below its ~20A ampacity.'],
      ['How many watt-hours does a fridge use per day?', 'Plan on 300–500Wh for a typical 45–60W compressor unit at realistic duty cycles — more in hot weather. The calculator counts it in your daily total so your battery and solar absorb it correctly.'],
    ],
    state: { sysVolts: 12, units: 'uk', distance: 4, current: 60, branchRun: 4, activeIds: ['fridge', 'lights', 'usb'] },
    ctaLabel: 'Open the fridge circuit calculator with this build',
  },
  {
    slug: 'diesel-heater-wiring-calculator',
    title: 'Diesel Heater Circuit & Cable Calculator',
    metaTitle: 'Diesel Heater Wiring Calculator — Cable, Fuse & Glow-Plug Surge | VanSpark',
    description: 'Wire a diesel heater correctly: glow-plug startup surge, steady-state draw, cable gauge by run length, and why heater "low voltage" faults are usually a wiring problem.',
    intro: 'A diesel heater sips power once it is running (~2–3A) — but the glow plug pulls a hard surge for the first minute or two of every start. Wire it like the steady load and it will throw low-voltage faults on cold mornings exactly when you need it most.',
    sections: [
      {
        heading: 'Two loads in one appliance',
        body: [
          'The startup phase — glow plug plus fuel pump priming — can pull 8–12A for 60–120 seconds. Once burning, the same heater settles to 2–4A. The wiring must carry the surge without excessive drop, and the fuse must be sized for the surge while still protecting the cable.',
          'That is why heater wiring advice always lands on 2.5mm² and a 15A fuse: the wire is generous for the steady load but carries the surge cleanly, and the fuse sits above the startup draw without going soft on the cable.',
        ],
      },
      {
        heading: 'The low-voltage fault pattern',
        body: [
          'Heaters monitor supply voltage and abort the start below their threshold — often ~10.5V. A long, thin run delivers a healthy-looking 12.5V at rest, then craters to 9.8V the instant the glow plug fires. The heater faults, the owner blames the heater, and the real fault is a 1.5mm² cable across a 6m run.',
        ],
        list: [
          'Fuse at the battery-side fuse block, not at the heater — the fuse protects the whole run',
          'If the run is short, keep 2.5mm² anyway — surge loads reward copper you "don\'t need" on paper',
          'A heater that works on hookup but faults off-grid is screaming voltage drop — check the run before the unit',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'A 35W-rated heater (~3A steady) on a 4m run: the chart says 2.5mm² with a 15A fuse — sized for the surge, not the steady draw. Daily energy: 4h of runtime is only ~140Wh, one of the cheapest comfort wins in the whole build.',
        ],
      },
    ],
    faqs: [
      ['Why does my diesel heater fault only at startup?', 'Almost always voltage drop during the glow-plug surge. The run looks fine at rest, then sags below the heater\'s low-voltage cutout the moment the plug fires. Shorten the run or go up a cable size.'],
      ['What fuse for a diesel heater?', '15A blade on 2.5mm² is the standard pairing — above the 8–12A startup surge, well under the cable\'s ampacity.'],
      ['How much battery does a diesel heater use per night?', 'Typically 8–15Ah overnight (4–6h at ~3A plus a few startups) — comfortable for any sensibly sized bank.'],
    ],
    state: { sysVolts: 12, units: 'uk', distance: 4, current: 60, branchRun: 4, activeIds: ['heater', 'lights', 'usb', 'fan'] },
    ctaLabel: 'Open the heater circuit calculator with this build',
  },
  {
    slug: 'dc-dc-charger-sizing',
    title: 'DC-DC Charger Sizing Calculator',
    metaTitle: 'DC-DC Charger Sizing Calculator — Alternator Charging for Campervans | VanSpark',
    description: 'Work out how much battery your alternator actually refills per day: DC-DC charger sizing, driving-hours energy yield, and why smart alternators need one.',
    intro: 'Solar gets the attention, but the alternator is the most reliable charging source you own — it works at night, in winter, and in Scotland. This calculator turns your daily driving hours into real watt-hours against your bank and shows whether driving alone can cover your loads.',
    sections: [
      {
        heading: 'Why modern vans need a DC-DC charger',
        body: [
          'Euro 5/6 smart alternators deliberately hold back voltage to save fuel — a plain split-charge relay sees a battery that is "full enough" and stops charging. A DC-DC charger takes whatever the alternator offers and delivers a proper multi-stage charge to the house bank. It is also mandatory for LiFePO4, which accepts current hard enough to cook a relay and the alternator behind it.',
          'The working assumption here is a ~30A charger at bank voltage — roughly 360Wh per hour of driving at 12V. Bigger 50–60A units exist but check your alternator\'s spare capacity before upsizing.',
        ],
      },
      {
        heading: 'Hours of driving vs. hours of sun',
        body: [
          'The energy balance view shows both sources side by side. One hour of driving at 30A returns about the same as 2–3 hours of summer sun through a typical roof array — but it also costs diesel, which is why the two sources complement rather than replace each other.',
        ],
        list: [
          '2h of driving covers roughly a full day of modest loads (fridge, lights, fan, devices)',
          'Fuse the DC-DC feed at both ends — starter battery side and house battery side',
          'The converter rating also caps your downstream 12V branch capacity on 24V/48V banks',
        ],
      },
      {
        heading: 'Worked example',
        body: [
          'A 758Wh/day build with 2h of daily driving gets ~720Wh back from a 30A DC-DC — nearly self-sufficient before a single panel is involved. The same build on a winter weekend with zero driving needs the solar and battery to carry everything.',
        ],
      },
    ],
    faqs: [
      ['DC-DC charger vs split-charge relay?', 'On any modern (smart alternator) van, DC-DC. A relay relies on alternator voltage staying high — smart alternators deliberately drop it. On a pre-Euro 5 van a relay can work, but DC-DC still charges LiFePO4 more correctly.'],
      ['Is 30A enough DC-DC charging?', 'For most builds, yes — 30A returns ~360Wh/hour at 12V. Heavy users (induction daily, big inverter) or short driving days justify 50A+, but verify your alternator can spare it.'],
      ['Does alternator charging hurt the starter battery?', 'Not through a DC-DC charger — it only draws when the engine is running and the starter is full, and it caps the draw at its own rating. That is the entire point of the unit.'],
    ],
    state: { sysVolts: 12, units: 'uk', distance: 4, current: 60, driveHours: 2, activeIds: ['fridge', 'heater', 'lights', 'usb', 'fan'] },
    ctaLabel: 'Open the DC-DC sizing calculator with this build',
    relatedGuide: 'dc-dc-charger-vs-split-charge',
  },
]
