import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { GameModel } from '../src/models/gameModel'

const gameIds: string[] = []

afterEach(() => {
  for (const gameId of gameIds.splice(0)) {
    GameModel.end(gameId)
  }
})

test('game IDs address independent sessions', () => {
  const first = GameModel.create([1], [2])
  const second = GameModel.create([3], [4])

  assert.ok(first)
  assert.ok(second)
  gameIds.push(first.gameId, second.gameId)

  assert.notEqual(first.gameId, second.gameId)
  assert.equal(GameModel.getById(first.gameId), first)
  assert.equal(GameModel.getById(second.gameId), second)

  const secondTurnCharacter = second.engine.getCurrentCharacter()
  first.engine.nextTurn()

  assert.equal(second.engine.getCurrentCharacter(), secondTurnCharacter)
  GameModel.end(first.gameId)
  assert.equal(GameModel.getById(first.gameId), undefined)
  assert.equal(GameModel.getById(second.gameId), second)
})

test('skipping after a death compacts the remaining team forward', () => {
  const session = GameModel.create([2, 3, 4], [5])

  assert.ok(session)
  gameIds.push(session.gameId)

  const frontFighter = session.characters.get(101)
  const secondFighter = session.characters.get(102)
  const thirdFighter = session.characters.get(103)
  assert.ok(frontFighter)
  assert.ok(secondFighter)
  assert.ok(thirdFighter)

  frontFighter.receiveDamage(frontFighter.getHpCurrent() + 100)
  session.engine.nextTurn()

  assert.equal(secondFighter.position, 1)
  assert.equal(thirdFighter.position, 2)
  assert.deepEqual(
    session.engine.getTeam1().map((fighter) => fighter.id),
    [102, 103],
  )
})
