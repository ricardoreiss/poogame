import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { AttackPwrDown, AttackPwrUp, Banido, Fury } from '../src/controllers/effect_list'
import { CharacterModel } from '../src/models/characterModel'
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

test('turn order is recalculated each round after a speed change', () => {
  const session = GameModel.create([7], [3])

  assert.ok(session)
  gameIds.push(session.gameId)

  const fasterFighter = session.characters.get(101)
  const boostedFighter = session.characters.get(201)
  assert.ok(fasterFighter)
  assert.ok(boostedFighter)
  assert.ok(fasterFighter.getSpeed() > boostedFighter.getSpeed())
  assert.equal(session.engine.getTurnSequence()[0], fasterFighter)

  boostedFighter.addSpeedSum(fasterFighter.getSpeed() - boostedFighter.getSpeed() + 1)
  session.engine.nextTurn()
  session.engine.nextTurn()

  assert.equal(session.engine.getTurnSequence()[0], boostedFighter)
})

test('Fury bonuses are removed when its potency reaches zero', () => {
  const felipe = CharacterModel.createInstance(7, 701)

  assert.ok(felipe)
  felipe.applyEffect(new Fury(20, 2))
  assert.equal(felipe.getAttackPwr(), 25)
  assert.equal(felipe.getDefensePwr(), 17)

  const fury = felipe.getEffect('Fury')
  assert.ok(fury)
  fury.modPotency(-15)

  assert.equal(felipe.getAttackPwr(), 10)
  assert.equal(felipe.getDefensePwr(), 10)
  assert.equal(felipe.getEffect('Fury'), undefined)
})

test('AttackPwrDown restores attack power when its duration expires', () => {
  const felipe = CharacterModel.createInstance(7, 702)

  assert.ok(felipe)
  felipe.applyEffect(new AttackPwrDown(8, 1))
  assert.equal(felipe.getAttackPwr(), 2)

  felipe.startTurn()

  assert.equal(felipe.getAttackPwr(), 10)
  assert.equal(felipe.getEffect('AttackPwrDown'), undefined)
})

test('Arthur is registered with matching sprite and heals a skipped ally', () => {
  const session = GameModel.create([8, 2], [4])

  assert.ok(session)
  gameIds.push(session.gameId)
  const arthur = session.characters.get(101)
  const ally = session.characters.get(102)
  assert.ok(arthur)
  assert.ok(ally)
  assert.equal(arthur.name, 'Arthur')
  assert.equal(
    CharacterModel.findAll().find((entry) => entry.id === 8)?.spritePath,
    '/personagens-frames/07_arthur',
  )

  while (session.engine.getCurrentCharacter() !== ally) {
    session.engine.nextTurn()
  }

  ally.receiveDamage(20)
  const previousRandom = Math.random
  Math.random = () => 0
  try {
    session.engine.nextTurn()
  } finally {
    Math.random = previousRandom
  }

  assert.equal(ally.getHpCurrent(), ally.getHpMax() - 5)
})

test('Banido clears other effects and blocks the target until it expires', () => {
  const target = CharacterModel.createInstance(1, 901)

  assert.ok(target)
  target.applyEffect(new AttackPwrUp(5, 2))
  target.applyEffect(new Banido(1, 1))

  assert.equal(target.getAttackPwr(), target.getBaseAttackPwr())
  assert.equal(target.getEffect('AttackPwrUp'), undefined)
  assert.equal(target.canAct(), false)

  target.startTurn()

  assert.equal(target.getEffect('Banido'), undefined)
  assert.equal(target.canAct(), true)
})
