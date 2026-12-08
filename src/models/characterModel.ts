import { CodexDeLux, Theo } from '../controllers/characters/Theo'
import { Gabriel } from '../controllers/characters/gabriel'
import { Lukinhas } from '../controllers/characters/Lukinhas'
import { Evelyn } from '../controllers/characters/Evelyn'
import { Vinicius } from '../controllers/characters/Vinicius'
import { Ricardo } from '../controllers/characters/Ricardo'
import { Felipe } from '../controllers/characters/Felipe'
import { Arthur } from '../controllers/characters/Arthur'
import { character } from '../controllers/character'
import type { ActionTargeting } from '../controllers/types'

interface CharacterAbility {
  id: string
  description: string
  targeting: ActionTargeting
}

interface CharacterPassive {
  name: string
  description: string
}

export interface CharacterCatalogEntry {
  id: number
  name: string
  spritePath: string
  hpMax: number
  attack: number
  defense: number
  speed: number
  abilities: CharacterAbility[]
  passives: CharacterPassive[]
}

interface CharacterDefinition {
  id: number
  spritePath: string
  create: (instanceId: number) => character
}

const characters: CharacterDefinition[] = [
  {
    id: 1,
    spritePath: '/personagens-frames/03_theo',
    create: (instanceId) => new Theo(instanceId),
  },
  {
    id: 2,
    spritePath: '/personagens-frames/04_gabriel',
    create: (instanceId) => new Gabriel(instanceId),
  },
  {
    id: 3,
    spritePath: '/personagens-frames/08_lukinhas',
    create: (instanceId) => new Lukinhas(instanceId),
  },
  {
    id: 4,
    spritePath: '/personagens-frames/01_evelyn',
    create: (instanceId) => new Evelyn(instanceId),
  },
  {
    id: 5,
    spritePath: '/personagens-frames/06_vinicius',
    create: (instanceId) => new Vinicius(instanceId),
  },
  {
    id: 6,
    spritePath: '/personagens-frames/02_ricardo',
    create: (instanceId) => new Ricardo(instanceId),
  },
  {
    id: 7,
    spritePath: '/personagens-frames/05_felipe',
    create: (instanceId) => new Felipe(instanceId),
  },
  {
    id: 8,
    spritePath: '/personagens-frames/07_arthur',
    create: (instanceId) => new Arthur(instanceId),
  },
]

function createCatalogEntry(definition: CharacterDefinition): CharacterCatalogEntry {
  const fighter = definition.create(0)
  const abilities = fighter.getActionDetails()

  if (fighter instanceof Theo) {
    const codex = new CodexDeLux()
    abilities.push({
      id: codex.name,
      description: codex.description,
      targeting: {
        ...codex.targeting,
        usePositions: [...codex.targeting.usePositions],
        targetPositions: [...codex.targeting.targetPositions],
      },
    })
  }

  return {
    id: definition.id,
    name: fighter.name,
    spritePath: definition.spritePath,
    hpMax: fighter.getHpMax(),
    attack: fighter.getBaseAttackPwr(),
    defense: fighter.getBaseDefensePwr(),
    speed: fighter.getBaseSpeed(),
    abilities,
    passives: fighter.getPassiveDetails(),
  }
}

export const CharacterModel = {
  findAll(): CharacterCatalogEntry[] {
    return characters.map(createCatalogEntry)
  },

  findById(id: number): CharacterDefinition | undefined {
    return characters.find((entry) => entry.id === id)
  },

  createInstance(catalogId: number, instanceId: number): character | undefined {
    return this.findById(catalogId)?.create(instanceId)
  },
}
