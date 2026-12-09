export type PlayerId = 1 | 2
export type HealthFeedback = 'damage' | 'healing'
export type TargetScope = 'enemy' | 'ally' | 'any' | 'none'

export interface TargetingRules {
  scope: TargetScope
  minTargets: number
  maxTargets: number
  usePositions: number[]
  targetPositions: number[]
  targetType: string
}

export interface Ability {
  id: string
  description: string
  targeting: TargetingRules
}

export interface Passive {
  name: string
  description: string
}

export interface FighterEffect {
  nome: string
  descricao: string
  potencia?: number
  duracao?: number
}

export interface Character {
  id: number
  name: string
  spritePath: string
  spriteName?: string
  frameCount?: number
  hpMax: number
  attack: number
  defense: number
  speed: number
  abilities: Ability[]
  passives: Passive[]
}

export interface PlayerCharacter {
  personagemId: number
  nome: string
  habilidades: string[]
}

export interface FighterStatus {
  personagemId: number
  nome: string
  playerId: PlayerId
  posicao: number
  hpAtual: number
  hpMax: number
  ataque: number
  defesa: number
  velocidade: number
  efeitos: FighterEffect[]
  podeAgir: boolean
  vivo: boolean
}

export interface TurnCharacter {
  playerId: PlayerId
  personagemId: number
  nome: string
}

export interface TurnSequenceEntry extends TurnCharacter {
  velocidade: number
  vivo: boolean
}

export interface CharacterActionChoices {
  personagemId: number
  acoes: Ability[]
}

export interface GameState {
  gameId: string
  rodada: number
  jogadorAtual: TurnCharacter | null
  player1: PlayerCharacter[]
  player2: PlayerCharacter[]
  sequencia: TurnSequenceEntry[]
  acoesDisponiveis: string[]
  acoesPorPersonagem: CharacterActionChoices[]
  status: FighterStatus[]
  jogoEncerrado: boolean
  acao?: string
}

export type BattleHoverDetails =
  | {
      kind: 'ability'
      playerId: PlayerId
      characterName: string
      ability: Ability
    }
  | {
      kind: 'effect'
      playerId: PlayerId
      characterName: string
      effect: FighterEffect
    }
  | {
      kind: 'character'
      playerId: PlayerId
      character: Character
      fighter: FighterStatus
    }

export interface CharacterPortraitProps {
  character: Character
  className?: string
  animated?: boolean
  fullBody?: boolean
}
