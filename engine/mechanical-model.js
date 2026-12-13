import { boundedNumber } from './interaction.js';

export const MECHANICAL_CONTROLS = Object.freeze({
  "piston-slider": {
    "min": 0,
    "max": 100,
    "initial": 50,
    "shape": "piston",
    "label": "Travel"
  },
  "turbine-dial": {
    "min": 0,
    "max": 100,
    "initial": 50,
    "shape": "turbine",
    "label": "Intensity"
  },
  "gear-stepper": {
    "min": 0,
    "max": 10,
    "initial": 5,
    "shape": "gear",
    "label": "Quantity"
  },
  "vault-lock": {
    "min": 0,
    "max": 1,
    "initial": 0,
    "shape": "vault",
    "label": "Locked",
    "labels": [
      "Unlocked",
      "Locked"
    ]
  },
  "signal-lever": {
    "min": 0,
    "max": 2,
    "initial": 0,
    "shape": "lever",
    "label": "Mode",
    "labels": [
      "Standby",
      "Ready",
      "Active"
    ]
  },
  "capsule-carousel": {
    "min": 0,
    "max": 4,
    "initial": 0,
    "shape": "carousel",
    "label": "Slot",
    "labels": [
      "Slot 1",
      "Slot 2",
      "Slot 3",
      "Slot 4",
      "Slot 5"
    ]
  }
});
for(const config of Object.values(MECHANICAL_CONTROLS)){ if(config.labels)Object.freeze(config.labels);Object.freeze(config); }
export function normalizeMechanicalValue(slug,value){
  const config=MECHANICAL_CONTROLS[slug];
  if(!Object.hasOwn(MECHANICAL_CONTROLS,slug))throw new RangeError('Unknown mechanical control');
  if(slug==='vault-lock')return value===true||value===1||value==='1'?1:0;
  return Math.round(boundedNumber(value,config.initial,config.min,config.max));
}
export function describeMechanicalValue(slug,value){
  const n=normalizeMechanicalValue(slug,value), config=MECHANICAL_CONTROLS[slug];
  return config.labels?.[n] ?? String(n);
}
