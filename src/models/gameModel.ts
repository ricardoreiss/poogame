import { randomUUID } from 'node:crypto'
import { character } from '../controllers/character'
import { game } from '../controllers/game'
import { CharacterModel } from './characterModel'

export type PlayerId = 1 | 2

export interface GameSession {
  gameId: string
  engine: game
  characters: Map<number, character>
}

const sessions = new Map<string, GameSession>()

export const GameModel = {
  create(player1Ids: number[], player2Ids: number[]): GameSession | undefined {
    const engine = new game()
    const characters = new Map<number, character>()

    const addTeam = (playerId: PlayerId, catalogIds: number[]): boolean => {
      for (const [index, catalogId] of catalogIds.entries()) {
        const instanceId = playerId * 100 + index + 1
        const fighter = CharacterModel.createInstance(catalogId, instanceId)
        if (!fighter) return false

        characters.set(instanceId, fighter)
        if (playerId === 1) {
          engine.addCharacterTeam1(fighter)
        } else {
          engine.addCharacterTeam2(fighter)
        }
      }

      return true
    }

    if (!addTeam(1, player1Ids) || !addTeam(2, player2Ids)) {
      return undefined
    }

    engine.newRound()
    const session = { gameId: randomUUID(), engine, characters }
    sessions.set(session.gameId, session)
    return session
  },

  getById(gameId: string): GameSession | undefined {
    return sessions.get(gameId)
  },

  end(gameId: string): void {
    sessions.delete(gameId)
  },
}
