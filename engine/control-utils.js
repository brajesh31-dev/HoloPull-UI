import { boundedNumber } from './interaction.js';
export const THEMES = Object.freeze(['classic','mint','midnight']);
export const normalizeTheme = value => THEMES.includes(value) ? value : 'classic';
export const normalizeLevel = value => Math.round(boundedNumber(value, 50, 0, 100));

/** Percentage fill of one of ten ordered meter segments. */
export function segmentFill(value,index){
  if(!Number.isInteger(index)||index<0||index>=10)throw new RangeError('Invalid meter segment');
  return Math.max(0,Math.min(100,(normalizeLevel(value)-index*10)*10));
}
