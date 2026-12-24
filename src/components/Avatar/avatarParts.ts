import { AVATAR_INK } from '@/config/avatar'
import type { AvatarEyes, AvatarHair, AvatarMouth } from '@/types/avatar'

/** Each part is SVG markup for a 100 by 100 face, drawn in its own layer. */
const stroke = `fill="none" stroke="${AVATAR_INK}" stroke-width="4" stroke-linecap="round"`
const ink = `fill="${AVATAR_INK}"`

export const EYES_MARKUP: Record<AvatarEyes, string> = {
  dots: `<circle cx="35" cy="45" r="4.5" ${ink}/><circle cx="65" cy="45" r="4.5" ${ink}/>`,
  wide: `<circle cx="35" cy="45" r="8" fill="#fff" stroke="${AVATAR_INK}" stroke-width="3"/><circle cx="35" cy="45" r="3.5" ${ink}/><circle cx="65" cy="45" r="8" fill="#fff" stroke="${AVATAR_INK}" stroke-width="3"/><circle cx="65" cy="45" r="3.5" ${ink}/>`,
  happy: `<path d="M28 48 Q35 38 42 48" ${stroke}/><path d="M58 48 Q65 38 72 48" ${stroke}/>`,
  sleepy: `<path d="M28 45 H42" ${stroke}/><path d="M58 45 H72" ${stroke}/>`,
  wink: `<circle cx="35" cy="45" r="4.5" ${ink}/><path d="M58 46 Q65 40 72 46" ${stroke}/>`
}

export const MOUTH_MARKUP: Record<AvatarMouth, string> = {
  smile: `<path d="M35 66 Q50 78 65 66" ${stroke}/>`,
  grin: `<path d="M32 64 Q50 84 68 64 Z" fill="#fff" stroke="${AVATAR_INK}" stroke-width="3" stroke-linejoin="round"/>`,
  flat: `<path d="M38 70 H62" ${stroke}/>`,
  open: `<ellipse cx="50" cy="70" rx="9" ry="10" ${ink}/>`,
  tongue: `<path d="M35 64 Q50 78 65 64" ${stroke}/><path d="M44 71 Q50 84 56 71 Z" fill="#e8737f"/>`
}

/** Drawn last, over the face, so hair and accessories can sit on top of the eyes. */
export const HAIR_MARKUP: Record<AvatarHair, string> = {
  none: '',
  short: `<path d="M12 42 Q10 10 50 10 Q90 10 88 42 Q70 24 50 26 Q30 24 12 42 Z" ${ink}/>`,
  spiky: `<path d="M12 42 L16 14 L30 26 L40 6 L52 24 L66 6 L72 26 L86 14 L88 42 Q70 28 50 28 Q30 28 12 42 Z" ${ink}/>`,
  bun: `<circle cx="50" cy="8" r="11" ${ink}/><path d="M12 42 Q10 14 50 14 Q90 14 88 42 Q70 26 50 28 Q30 26 12 42 Z" ${ink}/>`,
  cap: `<path d="M12 38 Q12 8 50 8 Q88 8 88 38 Z" fill="#d6455d"/><path d="M60 36 H98 Q98 44 84 44 H60 Z" fill="#a8283e"/>`,
  crown: `<path d="M24 22 L30 4 L40 16 L50 2 L60 16 L70 4 L76 22 Z" fill="#f2c200" stroke="${AVATAR_INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  glasses: `<circle cx="35" cy="45" r="12" fill="rgba(255,255,255,0.35)" stroke="${AVATAR_INK}" stroke-width="3"/><circle cx="65" cy="45" r="12" fill="rgba(255,255,255,0.35)" stroke="${AVATAR_INK}" stroke-width="3"/><path d="M47 45 H53" ${stroke}/>`,
  bow: `<path d="M70 14 L88 6 L88 26 Z M70 14 L52 6 L52 26 Z" fill="#e0589a"/><circle cx="70" cy="14" r="5" fill="#b83b79"/>`
}
