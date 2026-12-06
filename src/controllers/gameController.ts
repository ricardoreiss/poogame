import type { Request, Response } from 'express'
import type { character } from './character'
import { CharacterModel } from '../models/characterModel'
import { GameModel, type GameSession, type PlayerId } from '../models/gameModel'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value)
}

function isIntegerList(value: unknown): value is number[] {
  return Array.isArray(value) && value.every(isInteger)
}

function isCharacterIdList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 4 &&
    value.every(isInteger)
  )
}

function getSnapshot(session: GameSession) {
  const allCharacters = [...session.characters.values()]
  const currentCharacter = session.engine.getCurrentCharacter()
  const turnSequence = session.engine
    .getTurnSequence()
    .map((fighter) => ({
      playerId: fighter.getTeam(),
      personagemId: fighter.id,
      nome: fighter.name,
      velocidade: fighter.getSpeed(),
      vivo: fighter.isAlive(),
    }))

  const getPlayerDetails = (playerId: PlayerId) =>
    allCharacters
      .filter((fighter) => fighter.getTeam() === playerId)
      .map((fighter) => ({
        personagemId: fighter.id,
        nome: fighter.name,
        habilidades: fighter.getActionNames(),
      }))

  const status = allCharacters.map((fighter) => ({
    personagemId: fighter.id,
    nome: fighter.name,
    playerId: fighter.getTeam(),
    posicao: fighter.position,
    hpAtual: fighter.getHpCurrent(),
    hpMax: fighter.getHpMax(),
    ataque: fighter.getAttackPwr(),
    defesa: fighter.getDefensePwr(),
    velocidade: fighter.getSpeed(),
    efeitos: fighter.getActiveEffects().map((effect) => ({
      nome: effect.name,
      descricao: effect.description,
      potencia: effect.potency,
      duracao: effect.duration,
    })),
    podeAgir: fighter.canAct(),
    vivo: fighter.isAlive(),
  }))

  return {
    rodada: session.engine.getRoundNumber(),
    jogadorAtual: currentCharacter
      ? {
          playerId: currentCharacter.getTeam(),
          personagemId: currentCharacter.id,
          nome: currentCharacter.name,
        }
      : null,
    player1: getPlayerDetails(1),
    player2: getPlayerDetails(2),
    sequencia: turnSequence,
    acoesDisponiveis: session.engine.getCurrentActions(),
    acoesPorPersonagem: allCharacters.map((fighter) => ({
      personagemId: fighter.id,
      acoes: fighter
        .getActionDetails()
        .filter(({ id }) => session.engine.getActionsForCharacter(fighter.id).includes(id)),
    })),
    status,
    jogoEncerrado: session.engine.isGameOver(),
  }
}

export const GameController = {
  getCharacters(_req: Request, res: Response): void {
    res.json(CharacterModel.findAll())
  },

  createGame(req: Request, res: Response): void {
    const body: unknown = req.body
    if (!isRecord(body)) {
      res.status(400).json({ error: 'O corpo da requisição deve ser um objeto.' })
      return
    }

    if (!isCharacterIdList(body.player1) || !isCharacterIdList(body.player2)) {
      res.status(400).json({
        error: 'player1 e player2 devem conter de 1 a 4 IDs de personagens.',
      })
      return
    }

    const knownIds = new Set(CharacterModel.findAll().map(({ id }) => id))
    for (const [playerId, ids] of [
      [1, body.player1],
      [2, body.player2],
    ] as const) {
      if (new Set(ids).size !== ids.length) {
        res.status(400).json({ error: `player${playerId} não pode repetir personagens.` })
        return
      }

      if (ids.some((id) => !knownIds.has(id))) {
        res.status(400).json({ error: `player${playerId} contém um personagem inexistente.` })
        return
      }
    }

    const session = GameModel.create(body.player1, body.player2)
    if (!session) {
      res.status(500).json({ error: 'Não foi possível criar os personagens da partida.' })
      return
    }

    res.status(201).json(getSnapshot(session))
  },

  startNextRound(_req: Request, res: Response): void {
    const session = GameModel.getActive()
    if (!session) {
      res.status(404).json({ error: 'Nenhuma partida foi iniciada.' })
      return
    }

    if (session.engine.isGameOver()) {
      res.status(409).json({ error: 'A partida já terminou.' })
      return
    }

    session.engine.nextTurn()
    res.json(getSnapshot(session))
  },

  endGame(_req: Request, res: Response): void {
    if (!GameModel.getActive()) {
      res.status(404).json({ error: 'Nenhuma partida foi iniciada.' })
      return
    }

    GameModel.end()
    res.json({ message: 'A partida foi encerrada.' })
  },

  performAction(req: Request, res: Response): void {
    const session = GameModel.getActive()
    if (!session) {
      res.status(404).json({ error: 'Nenhuma partida foi iniciada.' })
      return
    }

    if (session.engine.isGameOver()) {
      res.status(409).json({ error: 'A partida já terminou.' })
      return
    }

    const body: unknown = req.body
    if (!isRecord(body)) {
      res.status(400).json({ error: 'O corpo da requisição deve ser um objeto.' })
      return
    }

    const playerId = body.playerId
    const personagemId = body.personagemId ?? body.personagem
    const alvos = body.alvos
    if (
      (playerId !== 1 && playerId !== 2) ||
      !isInteger(personagemId) ||
      !isIntegerList(alvos)
    ) {
      res.status(400).json({
        error: 'Envie playerId, personagemId e uma lista de IDs em alvos.',
      })
      return
    }

    if (new Set(alvos).size !== alvos.length) {
      res.status(400).json({ error: 'alvos não pode conter IDs repetidos.' })
      return
    }

    const currentCharacter = session.engine.getCurrentCharacter()
    if (!currentCharacter) {
      res.status(409).json({ error: 'Não há personagem ativo neste turno.' })
      return
    }

    if (currentCharacter.getTeam() !== playerId || currentCharacter.id !== personagemId) {
      res.status(409).json({
        error: 'A ação deve pertencer ao jogador e ao personagem do turno atual.',
      })
      return
    }

    const actionName = req.params.id
    if (typeof actionName !== 'string') {
      res.status(400).json({ error: 'O ID da habilidade é inválido.' })
      return
    }

    if (!currentCharacter.getActionNames().includes(actionName)) {
      res.status(404).json({ error: `A habilidade "${actionName}" não existe para este personagem.` })
      return
    }

    if (!session.engine.getCurrentActions().includes(actionName)) {
      res.status(409).json({
        error: 'Essa habilidade não está entre as ações disponíveis neste turno.',
      })
      return
    }

    if (!currentCharacter.canAct()) {
      res.status(409).json({ error: 'Este personagem não pode agir; pule o turno.' })
      return
    }

    const actionDetails = currentCharacter.getActionDetails().find(({ id }) => id === actionName)
    if (!actionDetails) {
      res.status(404).json({ error: `A habilidade "${actionName}" não foi encontrada.` })
      return
    }

    const { targeting } = actionDetails
    if (
      alvos.length < targeting.minTargets ||
      alvos.length > targeting.maxTargets ||
      !targeting.usePositions.includes(currentCharacter.position)
    ) {
      res.status(400).json({ error: 'A quantidade de alvos ou posição não é válida para esta habilidade.' })
      return
    }

    const targets: character[] = []
    for (const targetId of alvos) {
      const target = session.characters.get(targetId)
      if (!target) {
        res.status(400).json({ error: 'alvos contém um personagem que não está na partida.' })
        return
      }
      targets.push(target)
    }

    const enemies = session.engine.getEnemies(currentCharacter)
    const allies = session.engine.getAllies(currentCharacter)
    const allowedTargets =
      targeting.scope === 'enemy'
        ? enemies
        : targeting.scope === 'ally'
          ? allies
          : [...allies, ...enemies]

    if (
      targets.some(
        (target) =>
          !target.isAlive() ||
          !allowedTargets.includes(target) ||
          (targeting.targetType === 'POSITIONS' &&
            !targeting.targetPositions.includes(target.position))
      )
    ) {
      res.status(400).json({ error: 'Um ou mais alvos não são válidos para esta habilidade.' })
      return
    }

    if (
      (targeting.targetType === 'FIRST' || targeting.targetType === 'LAST') &&
      targets.some((target) => {
        const orderedTargets =
          targeting.scope === 'enemy'
            ? enemies
            : targeting.scope === 'ally'
              ? allies
              : allowedTargets
        const expectedTarget =
          targeting.targetType === 'FIRST'
            ? orderedTargets[0]
            : orderedTargets[orderedTargets.length - 1]
        return target !== expectedTarget
      })
    ) {
      res.status(400).json({ error: 'O alvo escolhido não corresponde à posição exigida.' })
      return
    }

    if (!currentCharacter.useActionByName(actionName, targets)) {
      res.status(404).json({ error: `A habilidade "${actionName}" não foi encontrada.` })
      return
    }

    if (!session.engine.isGameOver()) {
      session.engine.nextTurn()
    }

    res.json({ acao: actionName, ...getSnapshot(session) })
  },
}
