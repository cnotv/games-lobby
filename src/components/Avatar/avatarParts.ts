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
const heartEye = (x: number): string =>
  `<circle cx="${x}" cy="58" r="16" ${white}/><path d="M${x} 69 C${x - 19} 56 ${x - 9} 45 ${x} 53 C${x + 9} 45 ${x + 19} 56 ${x} 69 Z" ${coral}/>`
const starEye = (x: number): string =>
  `<circle cx="${x}" cy="58" r="16" ${white}/><path d="M${x} 45 Q${x + 2} 56 ${x + 13} 58 Q${x + 2} 60 ${x} 71 Q${x - 2} 60 ${x - 13} 58 Q${x - 2} 56 ${x} 45 Z" ${ink}/>`
const roundEye = (x: number, y: number, radius: number, pupilY: number, pupil: number): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" ${white}/><circle cx="${x}" cy="${pupilY}" r="${pupil}" ${ink}/>`

export const EYES_MARKUP: Record<AvatarEyes, string> = {
  googly: `${sideEye(41, 58, 16, 1)}${sideEye(81, 55, 11, -1)}`,
  cyclops: `<ellipse cx="60" cy="50" rx="20" ry="17" ${white}/><circle cx="62" cy="52" r="11" ${ink}/><circle cx="58" cy="47" r="3.5" ${white}/>`,
  sleepy: `${sleepyEye(40)}${sleepyEye(81)}`,
  dizzy: `${dizzyEye(39)}${dizzyEye(81)}`,
  shifty: `${sideEye(39, 60, 14, -1)}${sideEye(80, 60, 14, -1)}<path d="M27 41 L49 46 M71 45 L92 36" ${line}/>`,
  shades: `<path d="M17 50 H102" ${line}/><path d="M22 48 H56 Q57 70 39 71 Q22 70 22 48 Z M64 48 H98 Q98 70 81 71 Q63 70 64 48 Z" ${ink}/><path d="M32 55 L39 64 M74 55 L81 64" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  tiny: `<circle cx="44" cy="60" r="5" ${ink}/><circle cx="78" cy="60" r="5" ${ink}/><path d="M35 46 Q42 39 49 44 M73 42 Q81 38 87 46" ${line}/>`,
  three: `${sideEye(33, 62, 12, 1)}${sideEye(61, 47, 13, 1)}${sideEye(90, 62, 12, 1)}`,
  hearts: `${heartEye(39)}${heartEye(81)}`,
  lashes: `<path d="M29 50 L20 44 M35 46 L30 36 M44 45 L45 35 M92 50 L101 44 M86 46 L91 36 M77 45 L76 35" ${line}/>${sideEye(40, 59, 14, 1)}${sideEye(81, 59, 14, 1)}`,
  knockout: `<path d="M31 50 L48 66 M48 50 L31 66 M73 50 L90 66 M90 50 L73 66" ${line}/>`,
  monocle: `<circle cx="40" cy="60" r="5" ${ink}/><path d="M30 46 L49 49 M95 66 Q108 88 98 112" ${line}/>${sideEye(80, 57, 16, -1)}<circle cx="80" cy="57" r="17" ${line}/>`,
  happy: `<path d="M27 62 Q40 43 53 62 M69 62 Q82 43 95 61" ${line}/>`,
  wink: `${sideEye(40, 58, 15, 1)}<path d="M93 49 L74 59 L93 68" ${line}/>`,
  angry: `${sideEye(40, 62, 13, 1)}${sideEye(81, 62, 13, -1)}<path d="M25 43 L54 56 M67 56 L96 43" ${line}/>`,
  sad: `${roundEye(40, 60, 13, 66, 6)}${roundEye(81, 60, 13, 66, 6)}<path d="M25 48 L46 38 M75 38 L96 48" ${line}/>`,
  surprised: `${roundEye(38, 55, 17, 55, 5)}${roundEye(83, 55, 17, 55, 5)}`,
  crying: `<path d="M40 64 Q51 80 40 86 Q29 80 40 64 Z M82 64 Q93 80 82 86 Q71 80 82 64 Z" ${white}/><path d="M27 54 Q40 67 53 54 M69 54 Q82 67 95 54" ${line}/>`,
  rolling: `${roundEye(39, 58, 15, 50, 7)}${roundEye(82, 58, 15, 50, 7)}`,
  starry: `${starEye(39)}${starEye(82)}`
}

export const MOUTH_MARKUP: Record<AvatarMouth, string> = {
  buck: `<path d="M50 91 L51 105 Q55 108 59 105 V92 Z M61 92 L62 108 Q67 111 71 107 L70 90 Z" ${white}/><path d="M39 86 Q59 98 82 84" ${line}/>`,
  tongue: `<path d="M38 86 Q60 91 83 84 Q82 108 61 109 Q40 109 38 86 Z" ${ink}/><path d="M55 100 Q65 92 75 98 L78 115 Q71 125 62 117 Z" ${coral}/>`,
  gappy: `<path d="M38 88 Q42 84 50 87 Q62 91 74 85 Q82 82 83 88 Q80 108 60 108 Q42 107 38 88 Z" ${white}/><path d="M61 89 L74 86 L74 104 L62 107 Z" ${ink}/><path d="M38 88 Q42 84 50 87 Q62 91 74 85 Q82 82 83 88 Q80 108 60 108 Q42 107 38 88 Z M50 88 L48 104 M61 90 V107 M74 87 V103" ${line}/>`,
  moustache: `<path d="M60 88 Q50 78 39 87 Q29 96 19 85 Q18 105 39 104 Q53 103 60 95 Q67 103 82 104 Q102 104 102 84 Q91 96 82 87 Q71 78 60 88 Z" ${ink}/><path d="M53 111 Q60 115 68 110" ${line}/>`,
  wobbly: `<path d="M82 93 Q91 107 82 110 Q73 107 82 93 Z" ${teal}/><path d="M37 92 Q43 81 50 92 T62 92 T74 92 T85 89" ${line}/>`,
  kiss: `<path d="M46 94 Q51 82 60 88 Q69 82 75 94 Q68 106 60 106 Q52 106 46 94 Z" ${coral}/><path d="M49 94 Q60 98 72 94" ${line}/>`,
  fangs: `<path d="M42 88 L48 106 L55 91 Z M67 91 L74 106 L80 87 Z" ${white}/><path d="M36 86 Q60 97 85 85" ${line}/>`,
  braces: `<path d="M36 86 Q60 92 85 84 Q82 107 60 108 Q39 107 36 86 Z" ${white}/><path d="M36 86 Q60 92 85 84 Q82 107 60 108 Q39 107 36 86 Z M40 97 Q60 101 82 95" ${line}/><path d="M44 93 h8 v9 h-8 Z M57 94 h8 v9 h-8 Z M70 92 h8 v9 h-8 Z" ${teal}/>`,
  shout: `<path d="M60 82 Q78 81 77 98 Q76 114 60 114 Q44 114 44 98 Q44 83 60 82 Z" ${ink}/><path d="M50 85 Q60 80 71 85 L69 91 Q60 88 52 91 Z" ${white}/><path d="M48 107 Q59 96 73 106 Q68 114 60 114 Q52 114 48 107 Z" ${coral}/>`,
  pacifier: `<circle cx="61" cy="108" r="7" ${line}/><path d="M42 94 Q43 84 60 86 Q79 83 80 94 Q79 105 60 103 Q43 105 42 94 Z" ${coral}/><circle cx="61" cy="95" r="6" ${yellow}/>`,
  laugh: `<path d="M33 85 Q60 90 88 83 Q86 113 61 114 Q36 113 33 85 Z" ${ink}/><path d="M38 87 Q60 91 83 86 L81 93 Q60 97 41 94 Z" ${white}/><path d="M46 108 Q60 95 76 107 Q70 114 61 114 Q52 114 46 108 Z" ${coral}/>`,
  grimace: `<path d="M42 86 H80 Q88 87 87 96 Q87 105 79 105 H43 Q35 105 35 96 Q35 86 42 86 Z" ${white}/><path d="M42 86 H80 Q88 87 87 96 Q87 105 79 105 H43 Q35 105 35 96 Q35 86 42 86 Z M36 96 H86 M48 87 V104 M61 87 V104 M74 87 V104" ${line}/>`,
  smile: `<path d="M36 86 Q60 113 86 84" ${line}/>`,
  frown: `<path d="M40 103 Q60 82 83 101" ${line}/>`,
  smirk: `<path d="M43 97 Q67 102 83 86 M78 82 L87 89" ${line}/>`,
  ooh: `<ellipse cx="61" cy="97" rx="8" ry="10" ${ink}/>`,
  blep: `<path d="M57 93 L78 90 Q82 109 70 109 Q59 109 57 93 Z" ${coral}/><path d="M40 89 Q60 98 82 88" ${line}/>`,
  cat: `<path d="M39 88 Q41 101 51 100 Q61 99 61 88 Q61 99 71 100 Q82 100 84 87" ${line}/>`,
  gum: `<path d="M46 90 Q61 84 77 89" ${line}/><circle cx="62" cy="103" r="16" ${coral}/><path d="M53 101 Q54 95 60 93" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`,
  pout: `<path d="M43 97 Q61 83 79 96 M53 105 Q61 109 70 104" ${line}/>`
}

export const HAIR_MARKUP: Record<AvatarHair, string> = {
  none: `<path d="M52 27 Q46 16 50 9 M62 26 Q62 14 68 7 M72 28 Q76 18 84 17" ${line}/>`,
  propeller: `<path d="M62 20 V9" ${line}/><path d="M62 9 Q42 -4 29 5 Q40 18 62 9 Z" ${coral}/><path d="M62 9 Q82 -2 95 7 Q83 19 62 9 Z" ${orange}/><path d="M28 42 Q32 17 63 17 Q92 18 97 42 Q62 32 28 42 Z" ${teal}/><path d="M50 36 Q51 21 63 17 Q75 22 76 36 Q62 34 50 36 Z" ${yellow}/>`,
  mohawk: `<path d="M41 34 L31 14 L48 21 L49 2 L62 16 L75 1 L77 20 L95 14 L83 35 Q62 25 41 34 Z" ${coral}/>`,
  curls: `<g ${orange}><circle cx="23" cy="46" r="12"/><circle cx="99" cy="46" r="12"/><circle cx="32" cy="28" r="14"/><circle cx="91" cy="28" r="14"/><circle cx="50" cy="17" r="15"/><circle cx="74" cy="17" r="15"/><circle cx="62" cy="27" r="13"/></g><path d="M44 17 a6 6 0 1 1 6 6 M76 13 a6 6 0 1 1 -5 8 M28 32 a5 5 0 1 1 6 3 M90 33 a5 5 0 1 1 5 -5" ${line}/>`,
  banana: `<path d="M21 12 L30 8 Q44 27 89 17 L96 7 L104 13 Q101 40 64 41 Q29 40 21 12 Z" ${yellow}/><path d="M39 28 Q60 36 86 27" ${line}/><path d="M21 12 L30 8 L33 13 L23 18 Z M96 7 L104 13 L102 19 L92 13 Z" ${ink}/>`,
  egg: `<path d="M27 39 Q17 24 37 21 Q45 5 64 14 Q86 4 92 21 Q108 29 96 39 Q94 56 86 41 Q62 30 43 40 Q36 56 27 39 Z" ${white}/><circle cx="64" cy="22" r="11" ${orange}/><path d="M59 19 Q61 16 65 16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  party: `<path d="M36 37 Q50 18 68 5 Q83 18 91 37 Q63 24 36 37 Z" ${coral}/><path d="M50 21 L86 28 M58 12 L77 15" fill="none" stroke="${AVATAR_YELLOW}" stroke-width="5" stroke-linecap="round"/><circle cx="68" cy="6" r="7" ${teal}/>`,
  chick: `<path d="M42 31 Q36 7 62 6 Q87 7 82 31 Q62 38 42 31 Z" ${yellow}/><circle cx="54" cy="17" r="3" ${ink}/><circle cx="73" cy="17" r="3" ${ink}/><path d="M58 20 H70 L63 28 Z" ${coral}/><path d="M62 6 Q58 1 64 -1 M31 31 Q62 43 94 30 M36 37 Q62 46 89 36" ${line}/>`,
  crown: `<path d="M33 37 L29 8 L46 20 L62 2 L78 20 L96 8 L91 37 Q62 26 33 37 Z" ${yellow}/><circle cx="62" cy="20" r="5" ${coral}/><circle cx="43" cy="26" r="4" ${teal}/><circle cx="82" cy="26" r="4" ${teal}/>`,
  tophat: `<path d="M42 30 L37 2 Q62 -4 89 2 L83 30 Z M21 31 Q62 17 103 31 Q104 39 97 39 Q62 26 27 39 Q20 39 21 31 Z" ${ink}/><path d="M40 16 Q62 11 86 16 L84 25 Q62 19 42 25 Z" ${coral}/>`,
  bunny: `<path d="M42 36 Q22 2 36 -2 Q52 -4 58 31 Z M69 30 Q74 -3 90 -1 Q104 4 84 35 Z" ${white}/><path d="M45 29 Q31 6 38 5 Q47 5 53 28 Z M74 27 Q79 6 88 6 Q94 10 81 30 Z" ${coral}/>`,
  cactus: `<path d="M52 34 V12 Q53 2 62 2 Q72 2 73 12 V34 Q62 27 52 34 Z" ${teal}/><path d="M55 24 H42 V13 M70 20 H84 V9" fill="none" stroke="${AVATAR_TEAL}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M59 12 V15 M66 18 V21 M59 24 V26" ${line}/><circle cx="63" cy="2" r="5" ${coral}/>`,
  antenna: `<path d="M50 29 Q50 14 36 9 M74 29 Q74 14 90 8" ${line}/><circle cx="33" cy="8" r="8" ${coral}/><circle cx="93" cy="7" r="8" ${yellow}/>`,
  mushroom: `<path d="M17 38 Q19 2 62 1 Q104 2 106 38 Q62 23 17 38 Z" ${coral}/><circle cx="60" cy="14" r="8" ${white}/><circle cx="34" cy="24" r="5" ${white}/><circle cx="87" cy="22" r="6" ${white}/>`,
  bow: `<path d="M63 24 Q42 4 33 13 Q28 28 36 39 Q48 38 63 24 Z M63 24 Q82 3 92 11 Q99 26 91 37 Q78 37 63 24 Z" ${coral}/><path d="M43 21 L52 24 M84 19 L74 23" ${line}/><circle cx="63" cy="24" r="8" ${yellow}/>`,
  horns: `<path d="M31 42 Q14 26 23 3 Q33 20 54 29 Z M72 28 Q93 19 101 2 Q111 26 93 41 Z" ${yellow}/><path d="M24 21 L33 17 M29 33 L41 26 M101 20 L92 16 M96 32 L84 25" ${line}/>`
}
