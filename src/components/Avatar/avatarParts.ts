import { AVATAR_INK } from '@/config/avatar'
import type { AvatarEyes, AvatarHair, AvatarMouth } from '@/types/avatar'

// Each part is SVG markup on the 120 by 160 figure drawn by AvatarFace: hair sits in the top
// quarter, eyes in the second, mouth in the third, matching the rows of arrows in AvatarEditor.
const outline = `stroke="${AVATAR_INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"`
const line = `fill="none" ${outline}`
const ink = `fill="${AVATAR_INK}"`

const eyeball = (x: number, y: number, radius: number): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff" ${outline}/>`
const pupil = (x: number, y: number, radius: number): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" ${ink}/>`
const lid = (x: number): string =>
  `<path d="M${x - 14} 67 A14 14 0 0 1 ${x + 14} 65 Z" fill="#c9b6e4" ${outline}/>`
const spiral = (x: number): string =>
  `<path d="M${x} 65 a3 3 0 0 1 6 0 a6 6 0 0 1 -12 0 a8 8 0 0 1 16 1" ${line}/>`

export const EYES_MARKUP: Record<AvatarEyes, string> = {
  googly: `${eyeball(42, 65, 18)}${pupil(51, 71, 7)}${eyeball(81, 61, 12)}${pupil(76, 55, 5)}`,
  cyclops: `${eyeball(60, 65, 20)}${pupil(60, 68, 10)}<circle cx="56" cy="63" r="3.5" fill="#fff"/><path d="M38 42 Q60 30 80 45" ${line}/>`,
  sleepy: `${eyeball(41, 66, 14)}${pupil(43, 73, 5)}${lid(41)}${eyeball(79, 66, 14)}${pupil(77, 73, 5)}${lid(79)}`,
  dizzy: `${eyeball(41, 65, 15)}${spiral(41)}${eyeball(80, 65, 15)}${spiral(80)}`,
  shifty: `${eyeball(41, 67, 14)}${pupil(32, 67, 6)}${eyeball(78, 67, 14)}${pupil(69, 67, 6)}<path d="M24 46 L54 54 M64 52 L94 40" ${line}/>`,
  shades: `<path d="M18 56 H102" ${line}/><path d="M24 54 H57 L54 74 Q40 84 28 73 Z M63 54 H97 L92 73 Q80 84 66 74 Z" ${ink} ${outline}/><path d="M33 60 L41 71 M73 60 L81 71" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`
}

export const MOUTH_MARKUP: Record<AvatarMouth, string> = {
  buck: `<path d="M51 98 V113 H60 V99 M61 99 V116 H71 V96" fill="#fff" ${outline}/><path d="M37 91 Q60 106 84 89" ${line}/>`,
  tongue: `<path d="M36 90 Q60 97 85 88 Q82 113 60 113 Q40 112 36 90 Z" ${ink} ${outline}/><path d="M56 102 Q66 96 77 101 L80 121 Q73 132 64 123 Z" fill="#f08fa3" ${outline}/><path d="M68 106 L71 117" ${line}/>`,
  gappy: `<path d="M34 89 Q60 95 87 87 Q84 112 60 113 Q38 112 34 89 Z" fill="#fff" ${outline}/><path d="M48 92 V109 M74 91 V109 M36 100 Q60 105 85 99" ${line}/><path d="M61 93 H74 V103 H61 Z" ${ink}/>`,
  duck: `<path d="M60 86 Q92 86 95 98 Q78 104 60 102 Q42 104 25 98 Q28 86 60 86 Z" fill="#f5a24b" ${outline}/><path d="M34 102 Q60 122 86 102 Q60 106 34 102 Z" fill="#e0812f" ${outline}/><path d="M53 92 V94 M67 92 V94" ${line}/>`,
  moustache: `<path d="M60 91 Q48 82 36 92 Q26 101 17 90 Q17 111 38 108 Q53 107 60 98 Q67 107 82 108 Q103 111 103 90 Q94 101 84 92 Q72 82 60 91 Z" fill="#9b6a4a" ${outline}/><path d="M54 113 Q60 117 67 112" ${line}/>`,
  wobbly: `<path d="M34 97 Q40 86 47 97 T60 97 T73 97 T87 95" ${line}/><path d="M82 101 Q90 114 82 116 Q74 114 82 101 Z" fill="#9fd8ef" ${outline}/>`
}

export const HAIR_MARKUP: Record<AvatarHair, string> = {
  none: `<path d="M56 34 Q50 20 62 16 M63 34 Q64 24 74 24" ${line}/>`,
  propeller: `<path d="M27 48 Q30 20 60 20 Q90 20 94 46 Q60 34 27 48 Z" fill="#f3d36b" ${outline}/><path d="M48 40 Q48 24 60 20 Q72 24 74 39 Q60 36 48 40 Z" fill="#ee8a8a" ${outline}/><path d="M60 20 V9" ${line}/><path d="M60 9 Q38 -4 28 7 Q40 17 60 9 Q80 -3 92 8 Q80 18 60 9 Z" fill="#8ecbe8" ${outline}/>`,
  mohawk: `<path d="M42 40 L30 20 L46 24 L45 4 L59 18 L70 2 L74 21 L92 16 L80 41 Q60 32 42 40 Z" fill="#f28cc0" ${outline}/>`,
  curls: `<g fill="#e8925b" ${outline}><circle cx="24" cy="50" r="12"/><circle cx="97" cy="48" r="12"/><circle cx="33" cy="32" r="14"/><circle cx="88" cy="31" r="14"/><circle cx="50" cy="20" r="15"/><circle cx="73" cy="20" r="15"/><circle cx="61" cy="32" r="12"/></g>`,
  banana: `<path d="M20 14 L28 10 Q42 34 88 22 L96 12 L102 18 Q98 44 62 45 Q28 44 20 14 Z" fill="#f7de6b" ${outline}/><path d="M36 31 Q58 42 86 32" ${line}/>`,
  egg: `<path d="M30 42 Q18 28 38 25 Q46 10 63 18 Q84 9 90 26 Q104 34 91 42 Q90 58 83 44 Q60 34 44 43 Q38 58 30 42 Z" fill="#fff" ${outline}/><ellipse cx="62" cy="25" rx="14" ry="11" fill="#f7b731" ${outline}/>`,
  party: `<path d="M36 42 L68 5 L88 39 Q62 30 36 42 Z" fill="#a8dcc0" ${outline}/><path d="M49 27 L83 31 M59 15 L76 19" ${line}/><circle cx="68" cy="6" r="7" fill="#f28cc0" ${outline}/>`,
  chick: `<path d="M32 40 Q30 28 40 32 Q60 42 80 32 Q92 28 88 40 Q60 50 32 40 Z" fill="#b98a5e" ${outline}/><path d="M42 33 Q36 10 60 8 Q84 9 78 33 Q60 40 42 33 Z" fill="#f9e27a" ${outline}/><path d="M56 21 H68 L62 29 Z" fill="#f5a24b" ${outline}/>${pupil(52, 19, 3)}${pupil(71, 19, 3)}<path d="M60 8 Q56 1 63 0" ${line}/>`
}
