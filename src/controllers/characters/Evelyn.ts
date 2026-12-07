import { character } from '../character'
import { Passive } from '../passives'
import { AttackPwrUp, Brainrot, Hackeado } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

function rollChance(chance: number): boolean {
  return Math.floor(Math.random() * 100) + 1 <= chance
}

// passives:
export class Energetico extends Passive {
  private damage: number = 5
  private bonusDamage: number = 10

  constructor() {
    super("Energético")
    this.description = "Os ataques da Evelyn causam um adicional de 10 de dano, mas ela perde 5 de vida depois de toda ação utilizada"
  }

  override onSkillUsed(): void {
    this.user.receiveDamage(this.damage, this.user)
  }

  override afterHit(target: character, damageInflicted: number): void {
    if (target.isAlive() && damageInflicted > 0) {
      target.receiveDamage(this.bonusDamage, this.user)
    }
  }
}

export class Hacker extends Passive {
  private chance: number = 30;

  constructor() {
    super("Hacker")
    this.description = "Oponentes atingidos por Evelyn tem 30% de chance de serem Hackeados (corta cura)"
  }

  override afterHit(target: character, damageInflicted: number): void {
    if (!target.isAlive() || damageInflicted <= 0 || !rollChance(this.chance)) return

    const hackeado = target.getEffect("Hackeado")
    if (hackeado) {
      hackeado.modPotency(1)
      hackeado.modCount(1)
    } else {
      target.applyEffect(new Hackeado(1, 1))
      }
  }
}

// skills:
export class GarotaProgramacao extends Skill {
  constructor() {
    super(
      "Garota Programação",     // name
      0,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "ally",               // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description = "Evelyn tira todos os efeitos de um aliado e aumenta o próprio Attack Power"
  }

  Execute(): void {
    const game = this.user.game
    if (!game || !this.canUse()) return

    for (const effect of [...this.target.listEffects()]) {
      this.target.removeEffect(effect.name)
    }

    const attackPower = this.user.getEffect("AttackPwrUp")
    if (attackPower) {
      attackPower.modPotency(1)
    } else {
      this.user.applyEffect(new AttackPwrUp(1, 1))
    }
  }
}

export class VicioEmGacha extends Skill {
  private chances: number [] = [100, 75, 45, 20]
  private amounts: number [] = [15, 20, 20, 30]

  constructor() {
    super(
      "Vício em Gacha",    // name
      4,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description = "Evelyn abre um jogo de gacha e dá 4 tiros no banner de ataques" +
    "Primeiro tiro: Causa 15 de dano no primeiro oponente da fila (100%)" +
    "Segundo tiro: Causa 20 de dano no segundo oponente da fila (75%)" +
    "Terceiro tiro: Causa 20 de dano no primeiro oponente da fila (45%)" +
    "Quarto tiro: Causa 30 de dano no primeiro oponente da fila (20%)"
  }

  Execute(): void {
    const game = this.user.game
    if (!game || !this.canUse()) return

    const enemies = game.getEnemies(this.user)
    const targetIndices = [0, 1, 0, 0]
    for(let i = 0; i < this.coins; i++) {
      const target = enemies[targetIndices[i]]
      const chance = this.chances[i]
      const amount = this.amounts[i]
      if (target && chance !== undefined && amount !== undefined && rollChance(chance)) {
        this.tryAttack(target, amount)
      }
    }
  }
}

export class OoTubarao extends Skill {
  private amount1: number = 15
  private amount2: number = 10

  constructor() {
    super(
      "Ó o Tubarão",       // name
      0,                    // coins
      30,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description =
      "Evelyn libera seu tubarão em campo, causando 15 de dano ao alvo escolhido e 10 de dano aos inimigos adjacentes. " +
      "Cada alvo atingido tem 30% de chance de receber Brainrot."
  }

  Execute(): void {
    const game = this.user.game
    if (!game || !this.canUse()) return

    const enemies = game.getEnemies(this.user)
    const targetIndex = enemies.indexOf(this.target)
    if (targetIndex === -1) return

    const hitTargets = [
      { target: this.target, amount: this.amount1 },
      ...[targetIndex - 1, targetIndex + 1]
        .map((index) => enemies[index])
        .filter((target): target is character => target !== undefined)
        .map((target) => ({ target, amount: this.amount2 })),
    ]

    for (const { target, amount } of hitTargets) {
      const result = this.tryAttack(target, amount)
      if (result !== attackResult.HIT || !rollChance(this.chance)) continue

      const brainrot = target.getEffect("Brainrot")
      if (brainrot) {
        brainrot.modPotency(1)
        brainrot.modCount(1)
      } else {
        target.applyEffect(new Brainrot(1, 1))
      }
    }
  }
}

export class Evelyn extends character {
  constructor(id: number) {
    super(
      "Evelyn",    // name
      id,        // id
      0,         // position
      75,       // hpMax
      12,         // attackPwr
      8,        // defensePwr
      6,         // speed
      [new GarotaProgramacao(), new VicioEmGacha(), new OoTubarao()],  // skills
      [new Energetico(), new Hacker()]                         // passives
    )
  }
}
