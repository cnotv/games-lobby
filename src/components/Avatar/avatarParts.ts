import {
  AVATAR_CORAL,
  AVATAR_INK,
  AVATAR_ORANGE,
  AVATAR_TEAL,
  AVATAR_YELLOW
} from '@/config/avatar'
import type { AvatarEyes, AvatarHair, AvatarMouth } from '@/types/avatar'

// Each part is SVG markup on the 120 by 126 head drawn by AvatarFace. AvatarEditor lines its rows
// of arrows up with where the parts sit here. The style is flat cut paper: shapes carry no
// outline, and every line and pupil is the one blue ink.
const line = `fill="none" stroke="${AVATAR_INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`
const ink = `fill="${AVATAR_INK}"`
const white = 'fill="#fff"'
const coral = `fill="${AVATAR_CORAL}"`
const orange = `fill="${AVATAR_ORANGE}"`
const teal = `fill="${AVATAR_TEAL}"`
const yellow = `fill="${AVATAR_YELLOW}"`

// An eye with its pupil pushed to one side as a half moon: -1 looks left, 1 looks right.
const sideEye = (x: number, y: number, radius: number, look: 1 | -1): string => {
  const edge = x + look * radius * 0.1
  const reach = radius * 0.995
  const bulge = x - look * radius * 0.75
  return (
    `<circle cx="${x}" cy="${y}" r="${radius}" ${white}/>` +
    `<path d="M${edge} ${y - reach} A${radius} ${radius} 0 0 ${look === 1 ? 1 : 0} ${edge} ${y + reach} Q${bulge} ${y} ${edge} ${y - reach} Z" ${ink}/>`
  )
}
const sleepyEye = (x: number): string =>
  `<path d="M${x - 14} 58 H${x + 14} A14 13 0 0 1 ${x - 14} 58 Z" ${white}/><path d="M${x - 8} 58 H${x + 6} A7 8 0 0 1 ${x - 8} 58 Z" ${ink}/><path d="M${x - 15} 58 H${x + 15}" ${line}/>`
const dizzyEye = (x: number): string =>
  `<circle cx="${x}" cy="58" r="15" ${white}/><path d="M${x} 58 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a9 9 0 0 1 17 -3" ${line}/>`

export const EYES_MARKUP: Record<AvatarEyes, string> = {
  googly: `${sideEye(41, 58, 16, 1)}${sideEye(81, 55, 11, -1)}`,
  cyclops: `<ellipse cx="60" cy="50" rx="20" ry="17" ${white}/><circle cx="62" cy="52" r="11" ${ink}/><circle cx="58" cy="47" r="3.5" ${white}/>`,
  sleepy: `${sleepyEye(40)}${sleepyEye(81)}`,
  dizzy: `${dizzyEye(39)}${dizzyEye(81)}`,
  shifty: `${sideEye(39, 60, 14, -1)}${sideEye(80, 60, 14, -1)}<path d="M27 41 L49 46 M71 45 L92 36" ${line}/>`,
  shades: `<path d="M17 50 H102" ${line}/><path d="M22 48 H56 Q57 70 39 71 Q22 70 22 48 Z M64 48 H98 Q98 70 81 71 Q63 70 64 48 Z" ${ink}/><path d="M32 55 L39 64 M74 55 L81 64" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
}

export const MOUTH_MARKUP: Record<AvatarMouth, string> = {
  buck: `<path d="M50 91 L51 105 Q55 108 59 105 V92 Z M61 92 L62 108 Q67 111 71 107 L70 90 Z" ${white}/><path d="M39 86 Q59 98 82 84" ${line}/>`,
  tongue: `<path d="M38 86 Q60 91 83 84 Q82 108 61 109 Q40 109 38 86 Z" ${ink}/><path d="M55 100 Q65 92 75 98 L78 115 Q71 125 62 117 Z" ${coral}/>`,
  gappy: `<path d="M38 88 Q42 84 50 87 Q62 91 74 85 Q82 82 83 88 Q80 108 60 108 Q42 107 38 88 Z" ${white}/><path d="M61 89 L74 86 L74 104 L62 107 Z" ${ink}/><path d="M38 88 Q42 84 50 87 Q62 91 74 85 Q82 82 83 88 Q80 108 60 108 Q42 107 38 88 Z M50 88 L48 104 M61 90 V107 M74 87 V103" ${line}/>`,
  duck: `<path d="M41 96 Q60 114 80 95 Z" ${coral}/><path d="M60 83 Q86 82 89 94 Q74 102 60 98 Q44 103 31 95 Q35 83 60 83 Z" ${orange}/><path d="M54 89 V90 M67 89 V90" ${line}/>`,
  moustache: `<path d="M60 88 Q50 78 39 87 Q29 96 19 85 Q18 105 39 104 Q53 103 60 95 Q67 103 82 104 Q102 104 102 84 Q91 96 82 87 Q71 78 60 88 Z" ${ink}/><path d="M53 111 Q60 115 68 110" ${line}/>`,
  wobbly: `<path d="M82 93 Q91 107 82 110 Q73 107 82 93 Z" ${teal}/><path d="M37 92 Q43 81 50 92 T62 92 T74 92 T85 89" ${line}/>`
}

export const HAIR_MARKUP: Record<AvatarHair, string> = {
  none: `<path d="M52 27 Q46 16 50 9 M62 26 Q62 14 68 7 M72 28 Q76 18 84 17" ${line}/>`,
  propeller: `<path d="M62 20 V9" ${line}/><path d="M62 9 Q42 -4 29 5 Q40 18 62 9 Z" ${coral}/><path d="M62 9 Q82 -2 95 7 Q83 19 62 9 Z" ${orange}/><path d="M28 42 Q32 17 63 17 Q92 18 97 42 Q62 32 28 42 Z" ${teal}/><path d="M50 36 Q51 21 63 17 Q75 22 76 36 Q62 34 50 36 Z" ${yellow}/>`,
  mohawk: `<path d="M41 34 L31 14 L48 21 L49 2 L62 16 L75 1 L77 20 L95 14 L83 35 Q62 25 41 34 Z" ${coral}/>`,
  curls: `<g ${orange}><circle cx="23" cy="46" r="12"/><circle cx="99" cy="46" r="12"/><circle cx="32" cy="28" r="14"/><circle cx="91" cy="28" r="14"/><circle cx="50" cy="17" r="15"/><circle cx="74" cy="17" r="15"/><circle cx="62" cy="27" r="13"/></g><path d="M44 17 a6 6 0 1 1 6 6 M76 13 a6 6 0 1 1 -5 8 M28 32 a5 5 0 1 1 6 3 M90 33 a5 5 0 1 1 5 -5" ${line}/>`,
  banana: `<path d="M21 12 L30 8 Q44 27 89 17 L96 7 L104 13 Q101 40 64 41 Q29 40 21 12 Z" ${yellow}/><path d="M39 28 Q60 36 86 27" ${line}/><path d="M21 12 L30 8 L33 13 L23 18 Z M96 7 L104 13 L102 19 L92 13 Z" ${ink}/>`,
  egg: `<path d="M27 39 Q17 24 37 21 Q45 5 64 14 Q86 4 92 21 Q108 29 96 39 Q94 56 86 41 Q62 30 43 40 Q36 56 27 39 Z" ${white}/><circle cx="64" cy="22" r="11" ${orange}/><path d="M59 19 Q61 16 65 16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  party: `<path d="M36 37 Q50 18 68 5 Q83 18 91 37 Q63 24 36 37 Z" ${coral}/><path d="M50 21 L86 28 M58 12 L77 15" fill="none" stroke="${AVATAR_YELLOW}" stroke-width="5" stroke-linecap="round"/><circle cx="68" cy="6" r="7" ${teal}/>`,
  chick: `<path d="M42 31 Q36 7 62 6 Q87 7 82 31 Q62 38 42 31 Z" ${yellow}/><circle cx="54" cy="17" r="3" ${ink}/><circle cx="73" cy="17" r="3" ${ink}/><path d="M58 20 H70 L63 28 Z" ${coral}/><path d="M62 6 Q58 1 64 -1 M31 31 Q62 43 94 30 M36 37 Q62 46 89 36" ${line}/>`
}
