import { createPortal } from 'react-dom'
import type { Dispatch, SetStateAction } from 'react'
import type {
  Ability,
  BattleHoverDetails,
  Character,
  GameState,
  HealthFeedback,
  PlayerId,
} from './gameTypes'
import CharacterPortrait from './CharacterPortrait'
import {
  describeTargeting,
  formatAbilityName,
  getIconPath,
  getSelectableTargetCount,
} from './gameUi'

interface BattleScreenProps {
  characters: Character[]
  game: GameState
  error: string | null
  busy: boolean
  isPaused: boolean
  setIsPaused: (paused: boolean) => void
  hoveredBattleDetails: BattleHoverDetails | null
  setHoveredBattleDetails: Dispatch<SetStateAction<BattleHoverDetails | null>>
  healthFeedback: Map<number, HealthFeedback>
  selectedAbility: string | null
  selectedTargets: number[]
  selectAbility: (abilityId: string) => void
  toggleTarget: (targetId: number) => void
  skipTurn: () => void
  submitAction: () => void
  restartCurrentGame: () => void
  endCurrentGame: () => void
}

export default function BattleScreen({
  characters,
  game,
  error,
  busy,
  isPaused,
  setIsPaused,
  hoveredBattleDetails,
  setHoveredBattleDetails,
  healthFeedback,
  selectedAbility,
  selectedTargets,
  selectAbility,
  toggleTarget,
  skipTurn,
  submitAction,
  restartCurrentGame,
  endCurrentGame,
}: BattleScreenProps) {
  const currentActor = game.jogadorAtual
  const actionsByCharacterId = new Map<number, Ability[]>(
    game.acoesPorPersonagem.map(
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
  const selectableTargetCount = selectedAbilityTargeting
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
  const currentActorStatus = game.status.find(
    (fighter) => fighter.personagemId === currentActor?.personagemId,
  )
  const currentActorIsLascado =
    currentActorStatus?.efeitos.some((effect) => effect.nome === 'Lascado') ?? false
  const playerOneAlive = game.status.some((fighter) => fighter.playerId === 1 && fighter.vivo)
  const playerTwoAlive = game.status.some((fighter) => fighter.playerId === 2 && fighter.vivo)
  const winnerPlayerId: PlayerId | null =
    game.jogoEncerrado && playerOneAlive !== playerTwoAlive
      ? playerOneAlive
        ? 1
        : 2
      : null
  const winner = winnerPlayerId ? `Equipe ${winnerPlayerId}` : null
  const winningTeam =
    winnerPlayerId === 1 ? game.player1 : winnerPlayerId === 2 ? game.player2 : []

  return (
    <>
      <header className="topbar topbar-battle">
        {game.jogoEncerrado ? null : (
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

      {isPaused && !game.jogoEncerrado &&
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

      {hoveredBattleDetails && !isPaused && !game.jogoEncerrado &&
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
                            <img src={getIconPath('Ativas', ability.id)} alt="" aria-hidden="true" />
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
                            <img src={getIconPath('Passivas', passive.name)} alt="" aria-hidden="true" />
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
                                <img src={getIconPath('Efeitos', effect.nome)} alt="" aria-hidden="true" />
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
                                    onMouseEnter={() => setHoveredBattleDetails({
                                      kind: 'ability',
                                      playerId,
                                      characterName: fighter.nome,
                                      ability,
                                    })}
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
                                      onFocus={() => setHoveredBattleDetails({
                                        kind: 'ability',
                                        playerId,
                                        characterName: fighter.nome,
                                        ability,
                                      })}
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
                                      onMouseEnter={() => setHoveredBattleDetails({
                                        kind: 'effect',
                                        playerId,
                                        characterName: fighter.nome,
                                        effect,
                                      })}
                                      onMouseLeave={() => setHoveredBattleDetails(null)}
                                      onFocus={() => setHoveredBattleDetails({
                                        kind: 'effect',
                                        playerId,
                                        characterName: fighter.nome,
                                        effect,
                                      })}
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
                                        <span className="battle-fighter-effect-fallback" aria-hidden="true">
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
  )
}
