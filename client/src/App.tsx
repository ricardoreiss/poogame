import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './App.css'

type PlayerId = 1 | 2
type HealthFeedback = 'damage' | 'healing'

type TargetScope = 'enemy' | 'ally' | 'any' | 'none'

interface TargetingRules {
  scope: TargetScope
  minTargets: number
  maxTargets: number
  usePositions: number[]
  targetPositions: number[]
  targetType: string
}

interface Ability {
  id: string
  description: string
  targeting: TargetingRules
}

interface Passive {
  name: string
  description: string
}

interface FighterEffect {
  nome: string
  descricao: string
  potencia?: number
  duracao?: number
}

type BattleHoverDetails =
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

interface Character {
  id: number
  name: string
  spritePath: string
  hpMax: number
  attack: number
  defense: number
  speed: number
  abilities: Ability[]
  passives: Passive[]
}

interface PlayerCharacter {
  personagemId: number
  nome: string
  habilidades: string[]
}

interface FighterStatus {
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

interface TurnCharacter {
  playerId: PlayerId
  personagemId: number
  nome: string
}

interface TurnSequenceEntry extends TurnCharacter {
  velocidade: number
  vivo: boolean
}

interface CharacterActionChoices {
  personagemId: number
  acoes: Ability[]
}

interface GameState {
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

interface CharacterPortraitProps {
  character: Character
  className?: string
  animated?: boolean
  fullBody?: boolean
}

const TEAM_SIZE = 4
const FRAME_COUNT = 5
const NO_ACTIVE_GAME_ERROR = 'Partida não encontrada ou já encerrada.'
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

function getSelectedCount(selection: (number | null)[]): number {
  return selection.filter((characterId) => characterId !== null).length
}

function normalizeAssetName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
}

function getIconPath(category: IconCategory, name: string): string | undefined {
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

function describeTargeting(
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

function getSelectableTargetCount(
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

function formatAbilityName(id: string): string {
  if (!id.includes('-')) return id
  return id.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function CharacterPortrait({
  character,
  className = '',
  animated = true,
  fullBody = false,
}: CharacterPortraitProps) {
  const [unavailableSpritePath, setUnavailableSpritePath] = useState<string | null>(null)
  const spritePath = fullBody
    ? character.spritePath.replace('/personagens-frames/', '/personagens/')
    : character.spritePath
  const filePrefix = character.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const showFallback = unavailableSpritePath === spritePath

  return (
    <span
      className={`character-portrait ${animated ? '' : 'is-static'} ${className}`}
      role="img"
      aria-label={character.name}
    >
      {showFallback ? (
        <span className="character-portrait-fallback" aria-hidden="true">
          {character.name.slice(0, 1)}
        </span>
      ) : (
        Array.from({ length: animated ? FRAME_COUNT : 1 }, (_, index) => {
          const frameNumber = String(index + 1).padStart(2, '0')
          return (
            <img
              className={`character-frame character-frame-${index + 1}`}
              src={`${spritePath}/${filePrefix}_${frameNumber}.png`}
              alt=""
              aria-hidden="true"
              draggable={false}
              onError={() => setUnavailableSpritePath(spritePath)}
              key={frameNumber}
            />
          )
        })
      )}
    </span>
  )
}

function App() {
  const [characters, setCharacters] = useState<Character[]>([])
  const [loadingCharacters, setLoadingCharacters] = useState(true)
  const [screen, setScreen] = useState<'selection' | 'battle'>('selection')
  const [isPaused, setIsPaused] = useState(false)
  const [selectionPlayer, setSelectionPlayer] = useState<PlayerId>(1)
  const [hoveredCharacter, setHoveredCharacter] = useState<{
    characterId: number
    playerId: PlayerId
  } | null>(null)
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
  const currentActorStatus = game?.status.find(
    (fighter) => fighter.personagemId === currentActor?.personagemId,
  )
  const currentActorIsLascado =
    currentActorStatus?.efeitos.some((effect) => effect.nome === 'Lascado') ?? false
  const hoveredCharacterDetails = hoveredCharacter
    ? characters.find((character) => character.id === hoveredCharacter.characterId)
    : undefined
  const playerOneAlive = game?.status.some((fighter) => fighter.playerId === 1 && fighter.vivo)
  const playerTwoAlive = game?.status.some((fighter) => fighter.playerId === 2 && fighter.vivo)
  const winnerPlayerId =
    game?.jogoEncerrado && playerOneAlive !== playerTwoAlive
      ? playerOneAlive
        ? 1
        : 2
      : null
  const winner = winnerPlayerId ? `Equipe ${winnerPlayerId}` : null
  const winningTeam =
    winnerPlayerId === 1 ? game?.player1 ?? [] : winnerPlayerId === 2 ? game?.player2 ?? [] : []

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
    return (
      <main className="app-shell centered-state splash-screen">
        <img
          className="splash-logo"
          src="/arena-unifespers-logo.png?v=4"
          alt="Arena Unifespers"
        />
        <div className="splash-loading">
          <span className="splash-spinner" aria-hidden="true" />
          <p>Carregando o elenco...</p>
        </div>
      </main>
    )
  }

  if (characters.length === 0) {
    return (
      <main className="app-shell centered-state">
        <div className="loading-mark error-mark" aria-hidden="true">!</div>
        <h1>Não foi possível carregar o jogo</h1>
        <p className="error-copy">{error ?? 'O catálogo de personagens está vazio.'}</p>
        <button className="button button-primary" type="button" disabled={busy} onClick={() => void retryLoadingCharacters()}>
          Tentar novamente
        </button>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <header
        className={`topbar ${
          screen === 'selection' ? 'topbar-selection' : 'topbar-battle'
        }`}
      >
        {screen === 'selection' ? (
          <>
            <a
              className="brand"
              href="/"
              aria-label="Arena Unifespers"
              onClick={(event) => event.preventDefault()}
            >
              <img
                className="brand-logo"
                src="/arena-unifespers-logo.png?v=4"
                alt="Arena Unifespers"
              />
            </a>
            <div className="topbar-status">
              <span className="online-dot" />
              <span>MODO LOCAL</span>
            </div>
          </>
        ) : game?.jogoEncerrado ? null : (
          <button
            className="pause-button"
            type="button"
            aria-label="Pausar partida"
            disabled={busy}
            onClick={() => {
              setHoveredBattleDetails(null)
              setIsPaused(true)
            }}
          >
            <span aria-hidden="true">Ⅱ</span>
            <strong>PAUSAR</strong>
          </button>
        )}
      </header>

      {isPaused &&
        screen === 'battle' &&
        !game?.jogoEncerrado &&
        createPortal(
          <div
            className="pause-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setIsPaused(false)
            }}
          >
            <section
              className="pause-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pause-modal-title"
            >
              <p className="eyebrow">JOGO PAUSADO</p>
              <h2 id="pause-modal-title">Arena em pausa</h2>
              {error && <p className="pause-error" role="alert">{error}</p>}
              <button
                className="button pause-resume"
                type="button"
                disabled={busy}
                onClick={() => setIsPaused(false)}
              >
                Jogar
              </button>
              <button
                className="button pause-restart"
                type="button"
                disabled={busy}
                onClick={() => void restartCurrentGame()}
              >
                Reiniciar partida
              </button>
              <button
                className="button pause-end"
                type="button"
                disabled={busy}
                onClick={() => void endCurrentGame()}
              >
                Encerrar partida
              </button>
            </section>
          </div>,
          document.body
        )}

      {hoveredBattleDetails && screen === 'battle' && !isPaused && !game?.jogoEncerrado &&
        createPortal(
          <aside
            className={`battle-hover-details team-${hoveredBattleDetails.playerId} ${
              hoveredBattleDetails.kind === 'character' ? 'is-character-sheet' : ''
            }`}
            role="status"
            aria-live="polite"
          >
            {hoveredBattleDetails.kind === 'character' ? (
              <>
                <header className="battle-hover-character-heading">
                  <CharacterPortrait
                    character={hoveredBattleDetails.character}
                    className="battle-hover-character-portrait"
                  />
                  <div>
                    <span>FICHA DO PERSONAGEM · PLAYER 0{hoveredBattleDetails.playerId}</span>
                    <strong>{hoveredBattleDetails.character.name}</strong>
                  </div>
                </header>
                <dl className="battle-hover-character-stats">
                  <div><dt>VIDA</dt><dd>{hoveredBattleDetails.fighter.hpAtual} / {hoveredBattleDetails.fighter.hpMax}</dd></div>
                  <div><dt>ATAQUE</dt><dd>{hoveredBattleDetails.fighter.ataque}</dd></div>
                  <div><dt>DEFESA</dt><dd>{hoveredBattleDetails.fighter.defesa}</dd></div>
                  <div><dt>VELOCIDADE</dt><dd>{hoveredBattleDetails.fighter.velocidade}</dd></div>
                </dl>
                <div className="battle-hover-character-columns">
                  <section>
                    <h3>HABILIDADES</h3>
                    <ul className="battle-hover-character-list">
                      {hoveredBattleDetails.character.abilities.map((ability) => (
                        <li key={ability.id}>
                          {getIconPath('Ativas', ability.id) && (
                            <img
                              src={getIconPath('Ativas', ability.id)}
                              alt=""
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <strong>{ability.id}</strong>
                            <p>{ability.description}</p>
                            <small>{describeTargeting(ability.targeting)}</small>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h3>PASSIVAS</h3>
                    <ul className="battle-hover-character-list">
                      {hoveredBattleDetails.character.passives.map((passive) => (
                        <li key={passive.name}>
                          {getIconPath('Passivas', passive.name) && (
                            <img
                              src={getIconPath('Passivas', passive.name)}
                              alt=""
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <strong>{passive.name}</strong>
                            <p>{passive.description}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    {hoveredBattleDetails.fighter.efeitos.length > 0 && (
                      <div className="battle-hover-character-effects">
                        <h3>EFEITOS ATIVOS</h3>
                        <ul className="battle-hover-character-list">
                          {hoveredBattleDetails.fighter.efeitos.map((effect) => (
                            <li key={effect.nome}>
                              {getIconPath('Efeitos', effect.nome) && (
                                <img
                                  src={getIconPath('Efeitos', effect.nome)}
                                  alt=""
                                  aria-hidden="true"
                                />
                              )}
                              <div>
                                <strong>{effect.nome}</strong>
                                <p>{effect.descricao}</p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                </div>
              </>
            ) : (
              <>
                <header>
                  <span>
                    {hoveredBattleDetails.kind === 'ability' ? 'HABILIDADE' : 'EFEITO'}
                    {' · '}PLAYER 0{hoveredBattleDetails.playerId}
                    {' · '}{hoveredBattleDetails.characterName}
                  </span>
                  <strong>
                    {hoveredBattleDetails.kind === 'ability'
                      ? getIconPath('Ativas', hoveredBattleDetails.ability.id) && (
                          <img
                            className="battle-hover-icon"
                            src={getIconPath('Ativas', hoveredBattleDetails.ability.id)}
                            alt=""
                            aria-hidden="true"
                          />
                        )
                      : getIconPath('Efeitos', hoveredBattleDetails.effect.nome) && (
                          <img
                            className="battle-hover-icon"
                            src={getIconPath('Efeitos', hoveredBattleDetails.effect.nome)}
                            alt=""
                            aria-hidden="true"
                          />
                        )}
                    {hoveredBattleDetails.kind === 'ability'
                      ? formatAbilityName(hoveredBattleDetails.ability.id)
                      : hoveredBattleDetails.effect.nome}
                  </strong>
                </header>
                <p>
                  {hoveredBattleDetails.kind === 'ability'
                    ? hoveredBattleDetails.ability.description
                    : hoveredBattleDetails.effect.descricao}
                </p>
                <dl>
                  {hoveredBattleDetails.kind === 'ability' ? (
                    <div>
                      <dt>ALVOS</dt>
                      <dd>{describeTargeting(hoveredBattleDetails.ability.targeting)}</dd>
                    </div>
                  ) : (
                    <>
                      {hoveredBattleDetails.effect.potencia !== undefined && (
                        <div>
                          <dt>POTÊNCIA</dt>
                          <dd>{hoveredBattleDetails.effect.potencia}</dd>
                        </div>
                      )}
                      {hoveredBattleDetails.effect.duracao !== undefined && (
                        <div>
                          <dt>DURAÇÃO</dt>
                          <dd>{hoveredBattleDetails.effect.duracao} turnos</dd>
                        </div>
                      )}
                    </>
                  )}
                </dl>
              </>
            )}
          </aside>,
          document.body
        )}

      {screen === 'selection' ? (
        <section key="selection" className="selection-screen">
          {error && <div className="notice notice-error" role="alert">{error}</div>}

          <div className="versus-select" aria-label="Prévia das equipes">
            {([1, 2] as const).map((playerId) => {
              return (
                <section
                  className={`versus-side versus-side-${playerId} ${
                    selectionPlayer === playerId ? 'is-picking' : ''
                  }`}
                  key={playerId}
                >
                  <ol className="versus-team-formation">
                    {Array.from({ length: TEAM_SIZE }, (_, index) => {
                      const selectedId = selections[playerId][index]
                      const fighter =
                        selectedId === null
                          ? undefined
                          : characters.find((character) => character.id === selectedId)
                      return (
                        <li
                          className={`versus-formation-slot ${
                            playerId === 2 ? 'faces-left' : ''
                          }`}
                          key={`${playerId}-${index}`}
                        >
                          {fighter ? (
                            <>
                              <CharacterPortrait
                                character={fighter}
                                className="versus-team-fighter"
                              />
                              <strong className="versus-formation-name">
                                {fighter.name}
                              </strong>
                            </>
                          ) : (
                            <span
                              className="versus-formation-empty"
                              aria-label={`Vaga ${index + 1} vazia`}
                            >
                              0{index + 1}
                            </span>
                          )}
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )
            })}
          </div>

          <div className="selection-layout" aria-label="Elencos dos jogadores">
            {([1, 2] as const).map((playerId) => {
              return (
                <section
                className={`roster-column roster-column-${playerId} ${
                  selectionPlayer === playerId ? 'is-picking' : ''
                }`}
                key={playerId}
                onMouseLeave={() => {
                  setHoveredCharacter((current) =>
                    current?.playerId === playerId ? null : current
                  )
                }}
                onBlur={(event) => {
                  if (
                    !(event.relatedTarget instanceof Node) ||
                    !event.currentTarget.contains(event.relatedTarget)
                  ) {
                    setHoveredCharacter((current) =>
                      current?.playerId === playerId ? null : current
                    )
                  }
                }}
              >
                <header className="roster-team-heading">
                  <span className="player-tag">PLAYER 0{playerId}</span>
                  <span className="team-pick-count">
                    {getSelectedCount(selections[playerId])}<small> / 4</small>
                  </span>
                </header>
                <div className="roster-grid">
                  {characters.map((character) => {
                    const pickedAt = selections[playerId].indexOf(character.id)
                    const isSelected = pickedAt !== -1
                    const isPreviewed =
                      hoveredCharacter?.playerId === playerId &&
                      hoveredCharacter.characterId === character.id
                    const detailsId = `character-details-${playerId}-${character.id}`
                    const isDisabled =
                      !isSelected && getSelectedCount(selections[playerId]) === TEAM_SIZE

                    return (
                      <button
                        className={`roster-card ${isSelected ? 'is-selected' : ''}`}
                        type="button"
                        key={character.id}
                        aria-label={`${character.name}${isSelected ? ', selecionado' : ''}`}
                        aria-pressed={isSelected}
                        aria-expanded={isPreviewed}
                        aria-controls={isPreviewed ? detailsId : undefined}
                        disabled={isDisabled}
                        onMouseEnter={() => {
                          setSelectionPlayer(playerId)
                          setHoveredCharacter({ characterId: character.id, playerId })
                        }}
                        onFocus={() => {
                          setSelectionPlayer(playerId)
                          setHoveredCharacter({ characterId: character.id, playerId })
                        }}
                        onClick={() => {
                          setSelectionPlayer(playerId)
                          setHoveredCharacter({ characterId: character.id, playerId })
                          toggleCharacter(character.id, playerId)
                        }}
                      >
                        <CharacterPortrait
                          character={character}
                          className={`roster-portrait ${playerId === 2 ? 'faces-left' : ''}`}
                          animated={false}
                        />
                      </button>
                    )
                  })}
                </div>
                </section>
              )
            })}
            {hoveredCharacter &&
              hoveredCharacterDetails &&
              createPortal(
                <aside
                  className={`character-details character-details-player-${hoveredCharacter.playerId}`}
                  id={`character-details-${hoveredCharacter.playerId}-${hoveredCharacterDetails.id}`}
                  role="region"
                  aria-labelledby={`character-details-title-${hoveredCharacter.playerId}-${hoveredCharacterDetails.id}`}
                >
                  <header className="character-details-heading">
                    <CharacterPortrait
                      character={hoveredCharacterDetails}
                      className="character-details-portrait"
                    />
                    <div>
                      <span className="character-details-player">
                        PLAYER 0{hoveredCharacter.playerId}
                      </span>
                      <h2
                        id={`character-details-title-${hoveredCharacter.playerId}-${hoveredCharacterDetails.id}`}
                      >
                        {hoveredCharacterDetails.name}
                      </h2>
                      <p>Ficha completa do personagem</p>
                    </div>
                  </header>
                  <dl className="character-details-stats">
                    <div><dt>Vida</dt><dd>{hoveredCharacterDetails.hpMax}</dd></div>
                    <div><dt>Ataque</dt><dd>{hoveredCharacterDetails.attack}</dd></div>
                    <div><dt>Defesa</dt><dd>{hoveredCharacterDetails.defense}</dd></div>
                    <div><dt>Velocidade</dt><dd>{hoveredCharacterDetails.speed}</dd></div>
                  </dl>
                  <section className="character-details-section character-details-abilities-section">
                    <h3>Habilidades</h3>
                    <ul className="character-details-abilities">
                      {hoveredCharacterDetails.abilities.map((ability, index) => (
                        <li key={ability.id}>
                          {getIconPath('Ativas', ability.id) && (
                            <img
                              className="character-details-icon"
                              src={getIconPath('Ativas', ability.id)}
                              alt=""
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <strong>
                              0{index + 1} · {formatAbilityName(ability.id)}
                            </strong>
                            <p>{ability.description}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section className="character-details-section character-details-passives-section">
                    <h3>Passivas</h3>
                    {hoveredCharacterDetails.passives.length > 0 ? (
                      <ul className="character-details-passives">
                        {hoveredCharacterDetails.passives.map((passive) => (
                          <li key={passive.name}>
                            {getIconPath('Passivas', passive.name) && (
                              <img
                                className="character-details-icon"
                                src={getIconPath('Passivas', passive.name)}
                                alt=""
                                aria-hidden="true"
                              />
                            )}
                            <div>
                              <strong>{passive.name}</strong>
                              <p>{passive.description}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="character-details-empty">
                        Nenhuma passiva configurada para este personagem.
                      </p>
                    )}
                  </section>
                </aside>,
                document.body
              )}
          </div>
          <div className="selection-footer">
            <button
              className="button button-primary"
              type="button"
              disabled={!selectionComplete || busy}
              onClick={() => void startGame()}
            >
              {busy ? (
                <><span className="button-spinner" />...</>
              ) : (
                <>FIGHT! <span aria-hidden="true">▶</span></>
              )}
            </button>
          </div>
        </section>
      ) : game ? (
        <>
        <section key="battle" className="selection-screen battle-selection-screen">
          {error && <div className="notice notice-error battle-notice" role="alert">{error}</div>}
          {game.jogoEncerrado && (
            <p className="battle-result" role="status">
              {winner ? `${winner} venceu!` : 'A partida terminou.'}
            </p>
          )}

          <div className="versus-select battle-versus" aria-label="Arena de combate">
            {([1, 2] as const).map((playerId) => {
              const teamFighters = game.status
                .filter((fighter) => fighter.playerId === playerId && fighter.vivo)
                .sort((first, second) => first.posicao - second.posicao)

              return (
                <section
                  className={`versus-side versus-side-${playerId} battle-versus-side`}
                  key={playerId}
                  aria-label={`Equipe ${playerId}`}
                >
                  <ol className="versus-team-formation">
                    {teamFighters.map((fighter) => {
                      const character = characters.find((entry) => entry.name === fighter.nome)
                      const actions = actionsByCharacterId.get(fighter.personagemId) ?? []
                      const isActor = fighter.personagemId === currentActor?.personagemId
                      const isTarget = selectedTargets.includes(fighter.personagemId)
                      const hpChange = healthFeedback.get(fighter.personagemId)
                      const targeting = selectedAbilityDetails?.targeting
                      const targetSideMatches =
                        targeting?.scope === 'any' ||
                        (targeting?.scope === 'ally' && currentActor?.playerId === playerId) ||
                        (targeting?.scope === 'enemy' && currentActor?.playerId !== playerId)
                      const actionTargets = game.status
                        .filter((candidate) => {
                          if (!candidate.vivo || !currentActor || !targeting) return false
                          if (targeting.scope === 'any') return true
                          if (targeting.scope === 'ally') {
                            return candidate.playerId === currentActor.playerId
                          }
                          return targeting.scope === 'enemy' &&
                            candidate.playerId !== currentActor.playerId
                        })
                        .sort((first, second) => first.posicao - second.posicao)
                      const firstOrLastTarget =
                        targeting?.targetType === 'FIRST'
                          ? actionTargets[0]
                          : targeting?.targetType === 'LAST'
                            ? actionTargets[actionTargets.length - 1]
                            : undefined
                      const targetPositionAllowed =
                        targeting?.targetType !== 'POSITIONS' ||
                        targeting.targetPositions.includes(fighter.posicao)
                      const targetTypeAllows =
                        !firstOrLastTarget || firstOrLastTarget.personagemId === fighter.personagemId
                      const actorPositionAllowed =
                        targeting?.usePositions.includes(currentActorStatus?.posicao ?? -1) ?? false
                      const targetCapacityAllows =
                        isTarget ||
                        (targeting !== undefined &&
                          (selectedTargets.length < targeting.maxTargets ||
                            targeting.maxTargets === 1))
                      const canTarget =
                        Boolean(targeting) &&
                        targeting?.scope !== 'none' &&
                        Boolean(targetSideMatches) &&
                        actorPositionAllowed &&
                        targetPositionAllowed &&
                        targetTypeAllows &&
                        targetCapacityAllows &&
                        Boolean(currentActorStatus?.podeAgir) &&
                        !busy &&
                        !game.jogoEncerrado &&
                        fighter.vivo

                      return (
                        <li
                          className={`versus-formation-slot battle-formation-slot ${
                            playerId === 2 ? 'faces-left' : ''
                          } ${isActor ? 'is-acting' : ''} ${
                            isTarget ? 'is-target' : ''
                          } ${!fighter.vivo ? 'is-defeated' : ''}`}
                          key={fighter.personagemId}
                        >
                          <div className="battle-character-core">
                            <div className="battle-character-actions" aria-label={`Ações de ${fighter.nome}`}>
                              {fighter.vivo ? (
                                actions.map((ability) => {
                                  const abilityIcon = getIconPath('Ativas', ability.id)
                                  const selected = isActor && selectedAbility === ability.id

                                  return (
                                    <span
                                      className="battle-character-action-hover"
                                      key={ability.id}
                                      onMouseEnter={() => {
                                        setHoveredBattleDetails({
                                          kind: 'ability',
                                          playerId,
                                          characterName: fighter.nome,
                                          ability,
                                        })
                                      }}
                                      onMouseLeave={() => setHoveredBattleDetails(null)}
                                    >
                                      <button
                                        className={`battle-character-action team-${playerId} ${
                                          isActor ? 'is-current-character' : ''
                                        } ${selected ? 'is-selected' : ''}`}
                                        type="button"
                                        aria-pressed={selected}
                                        disabled={
                                          !isActor ||
                                          !fighter.podeAgir ||
                                          busy ||
                                          game.jogoEncerrado
                                        }
                                        onFocus={() => {
                                          setHoveredBattleDetails({
                                            kind: 'ability',
                                            playerId,
                                            characterName: fighter.nome,
                                            ability,
                                          })
                                        }}
                                        onBlur={() => setHoveredBattleDetails(null)}
                                        onClick={() => selectAbility(ability.id)}
                                      >
                                        {abilityIcon && (
                                          <img
                                            className="battle-character-action-icon"
                                            src={abilityIcon}
                                            alt=""
                                            aria-hidden="true"
                                          />
                                        )}
                                        <span>{formatAbilityName(ability.id)}</span>
                                      </button>
                                    </span>
                                  )
                                })
                              ) : (
                                <span className="battle-defeated-label">FORA DE COMBATE</span>
                              )}
                            </div>

                            {character ? (
                              <span className="battle-character-target-hover">
                                <button
                                  className={`battle-character-target ${canTarget ? 'can-target' : ''} ${
                                    isTarget ? 'is-target' : ''
                                  } ${hpChange ? `hp-${hpChange}` : ''}`}
                                  type="button"
                                  aria-label={
                                    canTarget
                                      ? `${isTarget ? 'Remover' : 'Selecionar'} ${fighter.nome} como alvo`
                                      : `${fighter.nome} não pode ser selecionado como alvo`
                                  }
                                  aria-pressed={isTarget}
                                  disabled={!canTarget}
                                  onClick={() => toggleTarget(fighter.personagemId)}
                                >
                                  <CharacterPortrait character={character} className="versus-team-fighter" />
                                </button>
                              </span>
                            ) : (
                              <span className="versus-formation-empty">{fighter.nome}</span>
                            )}

                            <strong className="versus-formation-name">{fighter.nome}</strong>
                            <div className="battle-fighter-vitals">
                              <span
                                className="health-track"
                                aria-label={`Vida ${fighter.hpAtual} de ${fighter.hpMax}`}
                              >
                                <span
                                  className="health-fill"
                                  style={{
                                    width: `${Math.max(0, (fighter.hpAtual / fighter.hpMax) * 100)}%`,
                                  }}
                                />
                              </span>
                              <span className="battle-fighter-health">
                                {fighter.vivo ? `${fighter.hpAtual} / ${fighter.hpMax} HP` : 'FORA DE COMBATE'}
                              </span>
                              <span className="battle-fighter-effects" aria-label="Efeitos ativos">
                                {fighter.efeitos.length > 0 ? (
                                  fighter.efeitos.map((effect) => {
                                    const effectIcon = getIconPath('Efeitos', effect.nome)

                                    return (
                                      <span
                                        className="battle-fighter-effect"
                                        key={`${effect.nome}-${effect.duracao ?? 'active'}`}
                                        tabIndex={0}
                                        aria-label={`${effect.nome}: ${effect.descricao}`}
                                        onMouseEnter={() =>
                                          setHoveredBattleDetails({
                                            kind: 'effect',
                                            playerId,
                                            characterName: fighter.nome,
                                            effect,
                                          })
                                        }
                                        onMouseLeave={() => setHoveredBattleDetails(null)}
                                        onFocus={() =>
                                          setHoveredBattleDetails({
                                            kind: 'effect',
                                            playerId,
                                            characterName: fighter.nome,
                                            effect,
                                          })
                                        }
                                        onBlur={() => setHoveredBattleDetails(null)}
                                      >
                                        {effectIcon ? (
                                          <img
                                            className="battle-fighter-effect-icon"
                                            src={effectIcon}
                                            alt=""
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <span
                                            className="battle-fighter-effect-fallback"
                                            aria-hidden="true"
                                          >
                                            ?
                                          </span>
                                        )}
                                      </span>
                                    )
                                  })
                                ) : (
                                  <span className="battle-fighter-no-effects">Sem efeitos</span>
                                )}
                              </span>
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                </section>
              )
            })}
          </div>

          <div className="battle-command-row" aria-live="polite">
            {game.jogoEncerrado ? (
              <span>{winner ? `${winner} venceu` : 'Fim de jogo'}</span>
            ) : currentActorIsLascado ? (
              <span>
                Lascado: este personagem não pode usar habilidades; só pode pular o turno.
              </span>
            ) : selectedAbility ? (
              <span>
                {!selectedAbilityDetails
                  ? 'Habilidade indisponível'
                  : selectedAbilityDetails.targeting.scope === 'none' ||
                      (effectiveTargeting !== undefined &&
                        selectedTargets.length >= effectiveTargeting.minTargets &&
                        selectedTargets.length <= effectiveTargeting.maxTargets)
                    ? 'Ação pronta para executar'
                    : `Selecione ${describeTargeting(
                        selectedAbilityDetails.targeting,
                        effectiveTargeting?.minTargets,
                        effectiveTargeting?.maxTargets,
                      )}`}
              </span>
            ) : null}
          </div>

          <section className="turn-sequence battle-turn-sequence" aria-label="Sequência de turnos">
            <p>SEQUÊNCIA DE TURNOS</p>
            <ol>
              {game.sequencia.map((fighter, index) => {
                const character = characters.find((entry) => entry.name === fighter.nome)
                const fighterStatus = game.status.find(
                  (entry) => entry.personagemId === fighter.personagemId,
                )
                const canShowSheet = Boolean(character && fighterStatus)
                const showCharacterSheet = () => {
                  if (!character || !fighterStatus) return
                  setHoveredBattleDetails({
                    kind: 'character',
                    playerId: fighter.playerId,
                    character,
                    fighter: fighterStatus,
                  })
                }
                const hideCharacterSheet = () => {
                  setHoveredBattleDetails((current) =>
                    current?.kind === 'character' &&
                    current.fighter.personagemId === fighter.personagemId
                      ? null
                      : current,
                  )
                }

                return (
                  <li
                    className={`team-${fighter.playerId} ${
                      fighter.personagemId === currentActor?.personagemId ? 'is-current' : ''
                    } ${!fighter.vivo ? 'is-defeated' : ''} ${
                      canShowSheet ? 'is-hoverable' : ''
                    }`}
                    key={fighter.personagemId}
                    tabIndex={canShowSheet ? 0 : undefined}
                    onMouseEnter={showCharacterSheet}
                    onMouseLeave={hideCharacterSheet}
                    onFocus={showCharacterSheet}
                    onBlur={hideCharacterSheet}
                  >
                    <span className="turn-sequence-number">{String(index + 1).padStart(2, '0')}</span>
                    {character ? (
                      <CharacterPortrait
                        character={character}
                        className="roster-portrait turn-sequence-portrait"
                        animated={false}
                      />
                    ) : (
                      <span className="turn-sequence-fallback">{fighter.nome.slice(0, 1)}</span>
                    )}
                    <span className="turn-sequence-name">{fighter.nome}</span>
                    <span className="turn-sequence-speed">{fighter.velocidade} SPD</span>
                  </li>
                )
              })}
            </ol>
          </section>

          <div className="battle-corner-actions" aria-label="Controles do turno">
            <button
              className={`battle-command-button battle-corner-button battle-skip-button team-${
                currentActor?.playerId ?? 1
              }`}
              type="button"
              disabled={!currentActor || busy || game.jogoEncerrado}
              onClick={() => void skipTurn()}
            >
              {busy ? 'AGUARDE...' : 'PULAR'}
            </button>
            <button
              className={`battle-command-button battle-corner-button battle-execute-button team-${
                currentActor?.playerId ?? 1
              }`}
              type="button"
              disabled={
                !selectedAbility ||
                !selectedAbilityDetails ||
                !effectiveTargeting ||
                !currentActorStatus?.podeAgir ||
                selectedTargets.length < effectiveTargeting.minTargets ||
                selectedTargets.length > effectiveTargeting.maxTargets ||
                busy ||
                game.jogoEncerrado
              }
              onClick={() => void submitAction()}
            >
              {busy ? 'EXECUTANDO...' : 'EXECUTAR'}
            </button>
          </div>
        </section>
        {game.jogoEncerrado && createPortal(
          <div className="pause-overlay victory-overlay">
            <section
              className="pause-modal victory-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="victory-title"
            >
              <img
                className="victory-logo"
                src="/arena-unifespers-logo.png?v=4"
                alt="Arena Unifespers"
              />
              <p className="eyebrow">FIM DE PARTIDA</p>
              <h2 id="victory-title">{winner ? `${winner} venceu!` : 'Partida encerrada'}</h2>
              {winnerPlayerId !== null && winningTeam.length > 0 && (
                <section className="victory-team" aria-label={`Time completo da ${winner}`}>
                  <p className="victory-team-heading">TIME VENCEDOR</p>
                  <ul className="victory-team-roster">
                    {winningTeam.map((fighter) => {
                      const character = characters.find((entry) => entry.name === fighter.nome)
                      return (
                        <li key={fighter.personagemId}>
                          {character ? (
                            <CharacterPortrait
                              character={character}
                              className="victory-team-portrait"
                              animated
                              fullBody
                            />
                          ) : (
                            <span className="victory-team-fallback" aria-hidden="true">
                              {fighter.nome.slice(0, 1)}
                            </span>
                          )}
                          <strong>{fighter.nome}</strong>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
              <p className="victory-description">
                {winner ? 'Parabéns pela vitória!' : 'A partida terminou sem um vencedor.'}
              </p>
              {error && <div className="notice notice-error victory-notice" role="alert">{error}</div>}
              <div className="victory-actions">
                <button
                  className="button pause-resume"
                  type="button"
                  disabled={busy}
                  onClick={() => void restartCurrentGame()}
                >
                  {busy ? 'REINICIANDO...' : 'Reiniciar partida'}
                </button>
                <button
                  className="button pause-restart"
                  type="button"
                  disabled={busy}
                  onClick={() => void endCurrentGame()}
                >
                  Voltar ao menu
                </button>
              </div>
            </section>
          </div>,
          document.body,
        )}
        </>
      ) : null}
    </main>
  )
}

export default App
