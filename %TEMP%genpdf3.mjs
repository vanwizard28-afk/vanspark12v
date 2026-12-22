import { presetState } from './lib/build-state.ts'
import { sizeSystem } from './lib/electrical.ts'
import { downloadBlueprint } from './lib/pdf.ts'
const state = presetState({ sysVolts: 12, activeIds: ['fridge','heater','fan','lights','usb','inverter','airfryer','coffee'], solarW: 400, driveHours: 2, distance: 4 })
const s = sizeSystem(state)
await downloadBlueprint(state, s)
console.log('done — inverterW:', s.inverterW, 'fuse:', s.inverterSupply?.fuseA + 'A ' + s.inverterSupply?.fuseType)
