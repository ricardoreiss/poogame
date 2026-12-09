import { createPortal } from 'react-dom'
import type { Dispatch, SetStateAction } from 'react'
import type { Character, PlayerId } from './gameTypes'
import CharacterPortrait from './CharacterPortrait'
import { formatAbilityName, getIconPath, getSelectedCount, TEAM_SIZE } from './gameUi'

export interface CharacterHover {
  characterId: number
  playerId: PlayerId
}

interface SelectionScreenProps {
  characters: Character[]
  selectionPlayer: PlayerId
  setSelectionPlayer: (playerId: PlayerId) => void
  hoveredCharacter: CharacterHover | null
  setHoveredCharacter: Dispatch<SetStateAction<CharacterHover | null>>
  selections: Record<PlayerId, (number | null)[]>
  hoveredCharacterDetails: Character | undefined
  error: string | null
  selectionComplete: boolean
  busy: boolean
  toggleCharacter: (characterId: number, playerId: PlayerId) => void
  startGame: () => void
}

export default function SelectionScreen({
  characters,
  selectionPlayer,
  setSelectionPlayer,
  hoveredCharacter,
  setHoveredCharacter,
  selections,
  hoveredCharacterDetails,
  error,
  selectionComplete,
  busy,
  toggleCharacter,
  startGame,
}: SelectionScreenProps) {
  return (
    <section key="selection" className="selection-screen">
      {error && <div className="notice notice-error" role="alert">{error}</div>}

      <div className="versus-select" aria-label="Prévia das equipes">
        {([1, 2] as const).map((playerId) => (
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
                        <strong className="versus-formation-name">{fighter.name}</strong>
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
        ))}
      </div>

      <div className="selection-layout" aria-label="Elencos dos jogadores">
        {([1, 2] as const).map((playerId) => (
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
        ))}
        {hoveredCharacter && hoveredCharacterDetails &&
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
          onClick={startGame}
        >
          {busy ? (
            <><span className="button-spinner" />...</>
          ) : (
            <>FIGHT! <span aria-hidden="true">▶</span></>
          )}
        </button>
      </div>
    </section>
  )
}
