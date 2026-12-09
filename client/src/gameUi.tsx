import type {
  FighterStatus,
  TargetingRules,
  TurnCharacter,
} from './gameTypes'

export const TEAM_SIZE = 4

const iconFiles = {
  Ativas: [
    'A mimir Ronca',
    'Abra o Roblox',
    'Cambiar',
    'Cigarettes After Sex',
    'Códex de Lux',
    'Confia no pai',
    'Copo dágua GOAT',
    'Fêi cê tem que entender',
    'Garota Programação',
    'Imprimindo camiseta',
    'Namoral cara',
    'Olha esse Vídeo',
    'O Theo Trivago',
    'Ó o Tubarão',
    'Théo do Ônibus',
    'Ticks Ticks Ticks',
    'To vendo reels',
    'Tropeçou mano',
    'Vai ter sessão',
    'Vício em Gacha',
  ],
  Passivas: [
    'A não mano não é possível',
    'Bicho-Pau',
    'Cê é burro',
    'Energético',
    'Hacker',
    'Ham Burger',
    'I love Stacking',
    'Indiano Guerreiro',
    'Põe no Node',
    'Deixa eu te curar',
    'Mestre Ragebaiter',
    'Perdi',
    'O Desbravador',
    'Todo mundo pode vestir a máscara',
  ],
  Efeitos: [
    'Attack PWR Down',
    'Attack PWR Up',
    'Brainrot',
    'Decepção',
    'Defense PWR Down',
    'Defense PWR Up',
    'Esperança',
    'Festeiro',
    'Banido',
    'Hackeado',
    'Icônico',
    'Lascado',
    'Mente Lisa',
    'Ragebait',
    'Slow',
    'Speed',
  ],
} as const

type IconCategory = keyof typeof iconFiles

const customAbilityIcons: Record<string, string> = {
  'Deixa que eu balanceio': 'felipe-balanceio.svg',
  'Indígena': 'felipe-indigena.svg',
  'Combo Do Renekton': 'felipe-combo.svg',
  'Vai ser banido': 'Banido.png',
  'Pedi para a IA fazer essa habilidade': 'Pedi para a IA.png',
}

const customPassiveIcons: Record<string, string> = {
  'Individuo Imovel': 'Objeto imóvel.png',
  'Main Renekton': 'Main Renekon.png',
  'Farmando Dopamina': 'I love Stacking.png',
}

export function getSelectedCount(selection: (number | null)[]): number {
  return selection.filter((characterId) => characterId !== null).length
}

function normalizeAssetName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
}

export function getIconPath(category: IconCategory, name: string): string | undefined {
  const customIcon =
    category === 'Ativas'
      ? customAbilityIcons[name]
      : category === 'Passivas'
        ? customPassiveIcons[name]
        : undefined
  if (customIcon) return `/Icones/${category}/${encodeURIComponent(customIcon)}`

  const assetName =
    category === 'Efeitos' && name === 'Haste'
      ? 'Speed'
      : category === 'Efeitos' && name === 'Bind'
        ? 'Slow'
        : category === 'Efeitos' && name === 'Fury'
          ? 'Attack PWR Up'
          : name
  const filename = iconFiles[category].find(
    (candidate) => normalizeAssetName(candidate) === normalizeAssetName(assetName),
  )
  return filename
    ? `/Icones/${category}/${encodeURIComponent(filename)}.png`
    : undefined
}

export function describeTargeting(
  targeting: TargetingRules,
  minTargets = targeting.minTargets,
  maxTargets = targeting.maxTargets,
): string {
  if (targeting.scope === 'none') return 'Sem alvo'

  const targetType =
    targeting.scope === 'enemy'
      ? 'inimigo'
      : targeting.scope === 'ally'
        ? 'aliado'
        : 'aliado ou inimigo'
  const count =
    minTargets === maxTargets
      ? `${minTargets} ${minTargets === 1 ? 'alvo' : 'alvos'}`
      : `${minTargets} a ${maxTargets} alvos`

  return `${count} · ${targetType}`
}

export function getSelectableTargetCount(
  targeting: TargetingRules,
  fighters: FighterStatus[],
  actor: TurnCharacter | null,
): number {
  if (targeting.scope === 'none' || !actor) return 0

  const eligibleTargets = fighters.filter((fighter) => {
    if (!fighter.vivo) return false

    const matchesScope =
      targeting.scope === 'any' ||
      (targeting.scope === 'ally' && fighter.playerId === actor.playerId) ||
      (targeting.scope === 'enemy' && fighter.playerId !== actor.playerId)
    const matchesPosition =
      targeting.targetType !== 'POSITIONS' ||
      targeting.targetPositions.includes(fighter.posicao)

    return matchesScope && matchesPosition
  })

  if (targeting.targetType === 'FIRST' || targeting.targetType === 'LAST') {
    return Math.min(eligibleTargets.length, 1)
  }

  return eligibleTargets.length
}

export function formatAbilityName(id: string): string {
  if (!id.includes('-')) return id
  return id.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}
