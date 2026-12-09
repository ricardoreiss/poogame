import { useEffect, useRef, useState } from 'react'
import BattleScreen from './BattleScreen'
import CharactersUnavailableScreen from './CharactersUnavailableScreen'
import type {
  Ability,
  BattleHoverDetails,
  Character,
  GameState,
  HealthFeedback,
  PlayerId,
} from './gameTypes'
import { getSelectableTargetCount, getSelectedCount } from './gameUi'
import LoadingScreen from './LoadingScreen'
import SelectionHeader from './SelectionHeader'
import SelectionScreen, { type CharacterHover } from './SelectionScreen'
import './App.css'

const NO_ACTIVE_GAME_ERROR = 'Partida não encontrada ou já encerrada.'
const SECRET_SKIN_CODE = 'tuntuntun'

async function requestApi<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const payload: unknown = await response.json()

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : `A requisição falhou (${response.status}).`
    throw new Error(message)
  }

  return payload as T
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.'
}

function App() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loadingCharacters, setLoadingCharacters] = useState(true)
  const [secretSkinActive, setSecretSkinActive] = useState(false)
  const [screen, setScreen] = useState<'selection' | 'battle'>('selection')
  const [isPaused, setIsPaused] = useState(false)
  const [selectionPlayer, setSelectionPlayer] = useState<PlayerId>(1)
  const [hoveredCharacter, setHoveredCharacter] = useState<CharacterHover | null>(null)
  const [selections, setSelections] = useState<Record<PlayerId, (number | null)[]>>({
    1: [null, null, null, null],
    2: [null, null, null, null],
  })
  const [game, setGame] = useState<GameState | null>(null)
  const [healthFeedback, setHealthFeedback] = useState<Map<number, HealthFeedback>>(
    () => new Map(),
  )
  const [selectedAbility, setSelectedAbility] = useState<string | null>(null)
  const [selectedTargets, setSelectedTargets] = useState<number[]>([])
  const [hoveredBattleDetails, setHoveredBattleDetails] = useState<BattleHoverDetails | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previousHealth = useRef<Map<number, { name: string; hp: number }> | null>(null)
  const healthFeedbackTimers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map())

  function clearHealthFeedback() {
    previousHealth.current = null
    for (const timer of healthFeedbackTimers.current.values()) clearTimeout(timer)
    healthFeedbackTimers.current.clear()
    setHealthFeedback(new Map())
  }

  function updateGameState(nextGame: GameState) {
    const previous = previousHealth.current
    const currentHealth = new Map(
      nextGame.status.map((fighter) => [
        fighter.personagemId,
        { name: fighter.nome, hp: fighter.hpAtual },
      ]),
    )
    previousHealth.current = currentHealth

    if (previous) {
      const changes: Array<[number, HealthFeedback]> = []
      for (const fighter of nextGame.status) {
        const oldStatus = previous.get(fighter.personagemId)
        if (!oldStatus || oldStatus.name !== fighter.nome) continue
        if (fighter.hpAtual < oldStatus.hp) changes.push([fighter.personagemId, 'damage'])
        else if (fighter.hpAtual > oldStatus.hp) changes.push([fighter.personagemId, 'healing'])
      }

      if (changes.length > 0) {
        setHealthFeedback((current) => {
          const next = new Map(current)
          for (const [characterId, feedback] of changes) next.set(characterId, feedback)
          return next
        })

        for (const [characterId, feedback] of changes) {
          const existingTimer = healthFeedbackTimers.current.get(characterId)
          if (existingTimer) clearTimeout(existingTimer)
          healthFeedbackTimers.current.set(
            characterId,
            setTimeout(() => {
              setHealthFeedback((current) => {
                if (current.get(characterId) !== feedback) return current
                const next = new Map(current)
                next.delete(characterId)
                return next
              })
              healthFeedbackTimers.current.delete(characterId)
            }, 700),
          )
        }
      }
    }

    setGame(nextGame)
  }

  useEffect(
    () => () => {
      for (const timer of healthFeedbackTimers.current.values()) clearTimeout(timer)
    },
    [],
  )

  useEffect(() => {
    let typedCharacters = ''

    function handleSecretSkinCode(event: KeyboardEvent) {
      if (event.key.length !== 1 || !/[a-z]/i.test(event.key)) {
        if (event.key.length === 1) typedCharacters = ''
        return
      }

      typedCharacters = `${typedCharacters}${event.key.toLowerCase()}`.slice(
        -SECRET_SKIN_CODE.length,
      )
      if (typedCharacters === SECRET_SKIN_CODE) {
        setSecretSkinActive((active) => !active)
        typedCharacters = ''
      }
    }

    window.addEventListener('keydown', handleSecretSkinCode)
    return () => window.removeEventListener('keydown', handleSecretSkinCode)
  }, [])

  function handleGameRequestError(requestError: unknown) {
    const message = getErrorMessage(requestError)
    if (message !== NO_ACTIVE_GAME_ERROR) {
      setError(message)
      return
    }

    clearHealthFeedback()
    setGame(null)
    setScreen('selection')
    setIsPaused(false)
    setSelectedAbility(null)
    setSelectedTargets([])
    setHoveredBattleDetails(null)
    setError('Esta partida não está mais ativa. Confira as equipes e inicie uma nova partida.')
  }

  useEffect(() => {
    let cancelled = false

    requestApi<Character[]>('/personagens')
      .then((roster) => {
        if (!cancelled) setCharacters(roster)
      })
      .catch((requestError: unknown) => {
        if (!cancelled) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setLoadingCharacters(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const displayCharacters = secretSkinActive
    ? characters.map((character) =>
        character.name.toLowerCase() === 'gabriel'
          ? {
              ...character,
              spritePath: '/personagens-frames/09_tuntuntun',
              spriteName: 'tuntuntun',
              frameCount: 6,
            }
          : character,
      )
    : characters

  const currentActor = game?.jogadorAtual ?? null
  const actionsByCharacterId = new Map<number, Ability[]>(
    (game?.acoesPorPersonagem ?? []).map(
      ({ personagemId, acoes }) => [personagemId, acoes] as const
    )
  )
  const currentActorActions = currentActor
    ? actionsByCharacterId.get(currentActor.personagemId) ?? []
    : []
  const selectedAbilityDetails = currentActorActions.find(
    (ability) => ability.id === selectedAbility,
  )
  const selectedAbilityTargeting = selectedAbilityDetails?.targeting
  const selectableTargetCount =
    selectedAbilityTargeting && game
      ? getSelectableTargetCount(selectedAbilityTargeting, game.status, currentActor)
      : 0
  const effectiveTargeting = selectedAbilityTargeting
    ? {
        ...selectedAbilityTargeting,
        minTargets:
          selectedAbilityTargeting.minTargets > 0 && selectableTargetCount > 0
            ? Math.min(selectedAbilityTargeting.minTargets, selectableTargetCount)
            : selectedAbilityTargeting.minTargets,
        maxTargets:
          selectedAbilityTargeting.scope !== 'none' && selectableTargetCount > 0
            ? Math.min(selectedAbilityTargeting.maxTargets, selectableTargetCount)
            : selectedAbilityTargeting.maxTargets,
      }
    : undefined
  const hoveredCharacterDetails = hoveredCharacter
    ? displayCharacters.find((character) => character.id === hoveredCharacter.characterId)
    : undefined

  function toggleCharacter(characterId: number, playerId: PlayerId) {
    setError(null)
    setSelections((current) => {
      const team = current[playerId]
      const selectedIndex = team.indexOf(characterId)

      if (selectedIndex !== -1) {
        const nextTeam = [...team]
        nextTeam[selectedIndex] = null
        return {
          ...current,
          [playerId]: nextTeam,
        }
      }

      const emptyIndex = team.indexOf(null)
      if (emptyIndex === -1) return current

      const nextTeam = [...team]
      nextTeam[emptyIndex] = characterId
      return {
        ...current,
        [playerId]: nextTeam,
      }
    })
  }

  async function startGame() {
    const player1 = selections[1].filter((characterId): characterId is number => characterId !== null)
    const player2 = selections[2].filter((characterId): characterId is number => characterId !== null)
    if (player1.length === 0 || player2.length === 0) return

    setBusy(true)
    setError(null)
    try {
      const startedGame = await requestApi<GameState>('/jogo', {
        method: 'POST',
        body: JSON.stringify({
          player1,
          player2,
        }),
      })
      clearHealthFeedback()
      updateGameState(startedGame)
      setIsPaused(false)
      setSelectedAbility(null)
      setSelectedTargets([])
      setScreen('battle')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function retryLoadingCharacters() {
    setBusy(true)
    setError(null)
    try {
      setCharacters(await requestApi<Character[]>('/personagens'))
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  function selectAbility(abilityId: string) {
    setSelectedAbility(abilityId)
    setSelectedTargets([])
    setError(null)
  }

  function toggleTarget(targetId: number) {
    const targeting = selectedAbilityDetails?.targeting
    if (!targeting || targeting.scope === 'none') return

    setSelectedTargets((current) => {
      if (current.includes(targetId)) {
        return current.filter((id) => id !== targetId)
      }
      if (current.length >= targeting.maxTargets) {
        return targeting.maxTargets === 1 ? [targetId] : current
      }
      return [...current, targetId]
    })
  }

  async function submitAction() {
    const targeting = selectedAbilityDetails?.targeting
    if (
      !game ||
      !currentActor ||
      !selectedAbility ||
      !targeting ||
      !effectiveTargeting ||
      selectedTargets.length < effectiveTargeting.minTargets ||
      selectedTargets.length > effectiveTargeting.maxTargets
    ) return

    setBusy(true)
    setError(null)
    try {
      const updatedGame = await requestApi<GameState>(
        `/jogo/${encodeURIComponent(game.gameId)}/acao/${encodeURIComponent(selectedAbility)}`,
        {
          method: 'POST',
          body: JSON.stringify({
            playerId: currentActor.playerId,
            personagemId: currentActor.personagemId,
            alvos: selectedTargets,
          }),
        },
      )
      updateGameState(updatedGame)
      setSelectedAbility(null)
      setSelectedTargets([])
    } catch (requestError) {
      handleGameRequestError(requestError)
    } finally {
      setBusy(false)
    }
  }

  async function skipTurn() {
    if (!game) return

    setBusy(true)
    setError(null)
    try {
      const nextState = await requestApi<GameState>(
        `/jogo/${encodeURIComponent(game.gameId)}/turno/pular`,
        { method: 'POST' },
      )
      updateGameState(nextState)
      setSelectedAbility(null)
      setSelectedTargets([])
    } catch (requestError) {
      handleGameRequestError(requestError)
    } finally {
      setBusy(false)
    }
  }

  function startNewGame() {
    clearHealthFeedback()
    setScreen('selection')
    setIsPaused(false)
    setGame(null)
    setSelectionPlayer(1)
    setSelections({
      1: [null, null, null, null],
      2: [null, null, null, null],
    })
    setSelectedAbility(null)
    setSelectedTargets([])
    setHoveredBattleDetails(null)
    setError(null)
  }

  async function restartCurrentGame() {
    if (!game) return

    const player1 = selections[1].filter((characterId): characterId is number => characterId !== null)
    const player2 = selections[2].filter((characterId): characterId is number => characterId !== null)

    setBusy(true)
    setError(null)
    try {
      const restartedGame = await requestApi<GameState>('/jogo', {
        method: 'POST',
        body: JSON.stringify({ player1, player2 }),
      })
      clearHealthFeedback()
      updateGameState(restartedGame)
      setSelectedAbility(null)
      setSelectedTargets([])
      setIsPaused(false)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  async function endCurrentGame() {
    if (!game) return

    setBusy(true)
    setError(null)
    try {
      await requestApi<{ message: string }>(
        `/jogo/${encodeURIComponent(game.gameId)}/encerrar`,
        { method: 'POST' },
      )
      startNewGame()
    } catch (requestError) {
      handleGameRequestError(requestError)
    } finally {
      setBusy(false)
    }
  }

  const selectionComplete =
    getSelectedCount(selections[1]) > 0 &&
    getSelectedCount(selections[2]) > 0

  if (loadingCharacters) {
    return <LoadingScreen />
  }

  if (characters.length === 0) {
    return <CharactersUnavailableScreen error={error} busy={busy} onRetry={retryLoadingCharacters} />
  }

  return (
    <main className="app-shell">
      {screen === 'selection' ? (
        <>
          <SelectionHeader />
          <SelectionScreen
            characters={displayCharacters}
            selectionPlayer={selectionPlayer}
            setSelectionPlayer={setSelectionPlayer}
            hoveredCharacter={hoveredCharacter}
            setHoveredCharacter={setHoveredCharacter}
            selections={selections}
            hoveredCharacterDetails={hoveredCharacterDetails}
            error={error}
            selectionComplete={selectionComplete}
            busy={busy}
            toggleCharacter={toggleCharacter}
            startGame={() => void startGame()}
          />
        </>
      ) : game ? (
        <BattleScreen
          characters={displayCharacters}
          game={game}
          error={error}
          busy={busy}
          isPaused={isPaused}
          setIsPaused={setIsPaused}
          hoveredBattleDetails={hoveredBattleDetails}
          setHoveredBattleDetails={setHoveredBattleDetails}
          healthFeedback={healthFeedback}
          selectedAbility={selectedAbility}
          selectedTargets={selectedTargets}
          selectAbility={selectAbility}
          toggleTarget={toggleTarget}
          skipTurn={() => void skipTurn()}
          submitAction={() => void submitAction()}
          restartCurrentGame={() => void restartCurrentGame()}
          endCurrentGame={() => void endCurrentGame()}
        />
      ) : null}
    </main>
  )
}

export default App
