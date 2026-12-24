export type AvatarEyes = 'dots' | 'wide' | 'happy' | 'sleepy' | 'wink'
export type AvatarMouth = 'smile' | 'grin' | 'flat' | 'open' | 'tongue'
export type AvatarHair = 'none' | 'short' | 'spiky' | 'bun' | 'cap' | 'crown' | 'glasses' | 'bow'

export type AvatarConfig = {
  eyes: AvatarEyes
  mouth: AvatarMouth
  hair: AvatarHair
  color: string
}
