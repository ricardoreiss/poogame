import { useState } from 'react'
import type { CharacterPortraitProps } from './gameTypes'

const DEFAULT_FRAME_COUNT = 5

export default function CharacterPortrait({
  character,
  className = '',
  animated = true,
  fullBody = false,
}: CharacterPortraitProps) {
  const [unavailableSpritePath, setUnavailableSpritePath] = useState<string | null>(null)
  const spritePath = fullBody
    ? character.spritePath.replace('/personagens-frames/', '/personagens/')
    : character.spritePath
  const filePrefix = (character.spriteName ?? character.name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const showFallback = unavailableSpritePath === spritePath

  return (
    <span
      className={`character-portrait ${
        character.frameCount === 6 && animated ? 'has-six-frames' : ''
      } ${character.spriteName === 'tuntuntun' ? 'is-tuntuntun-skin' : ''} ${
        animated ? '' : 'is-static'
      } ${className}`}
      role="img"
      aria-label={character.name}
    >
      {showFallback ? (
        <span className="character-portrait-fallback" aria-hidden="true">
          {character.name.slice(0, 1)}
        </span>
      ) : (
        Array.from(
          { length: animated ? character.frameCount ?? DEFAULT_FRAME_COUNT : 1 },
          (_, index) => {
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
          },
        )
      )}
    </span>
  )
}
