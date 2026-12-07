import { character } from '../character'
import { Passive, Effect } from '../passives'
import { Brainrot, Hackeado, AttackPwrUp } from '../effect_list'
import { TargetType, attackResult, action } from '../types'
import { Skill } from '../skill'

// passives:
export class Energetico extends Passive {
  private damage: number = 5
  private bonusDamage: number = 10

  constructor() {
    super("Energético")
    this.description = "Os ataques da Evelyn causam um adicional de 10 de dano, mas ela perde 5 de vida depois de toda ação utilizada"
  }

  override onSkillUsed(skill: action, slot: number) {
    if(!(skill instanceof GarotaProgramacao)) {
      this.user.receiveDamage(this.damage)
    }
  }

  override afterHit(target: character, damageInflicted: number) {
    if (target.isAlive() && damageInflicted > 0) {
      target.receiveDamage(this.bonusDamage)
    }
  }
}

export class Hacker extends Passive {
  private chance: number = 30;

  constructor() {
    super("Hacker")
    this.description = "Oponentes atingidos por Evelyn tem 30% de chance de serem Hackeados (corta cura)"
  }

  override afterHit(target: character, damageInflicted: number) {
    if (target.isAlive() && damageInflicted > 0) {
      const roll = this.user.roll(1, 100)
      if (roll <= this.chance) {
        target.applyEffect(new Hackeado(1, 1))
      }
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
      TargetType.POSITIONS,  // targetType
      "ally",              //targetScope
      1,                    //minTargets
      1,                    //maxTargets
    )
    this.description = "Evelyn tira todos os efeitos de um aliado e aumenta o próprio Attack Power"
  }

  Execute(): void {
    if (!this.user.game) return
    const allies = this.user.game.getAllies(this.user)
    if (allies.includes(this.target)) {
      for (const effect of [...this.target.listEffects()]) {
          this.target.removeEffect(effect.name)
        }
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
      [1],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",              //targetScope
      1,                    //minTargets
      1,                    //maxTargets
    )
    this.description = "Evelyn abre um jogo de gacha e dá 4 tiros no banner de ataques" + 
    "Primeiro tiro: Causa 15 de dano no primeiro oponente da fila (100%)" + 
    "Segundo tiro: Causa 20 de dano no segundo oponente da fila (75%)" +
    "Terceiro tiro: Causa 20 de dano no primeiro oponente da fila (45%)" +
    "Quarto tiro: Causa 30 de dano no primeiro oponente da fila (20%)"
  }

  Execute(): void {
    if (!this.target.game) return
    const t = this.target
    for(let i = 0; i < this.coins; i++) {
      if (this.user.verifyChance(this.chances[i])) {
        if (i === 1) {
          const target2 = this.target.game.getAllies(t)[1]
          if (target2) {
            this.target = target2
          }
          if (this.target) {
            this.tryAttack(this.target, this.amounts[i])
          }
        }
        else {
          this.target = t
          this.tryAttack(this.target, this.amounts[i])
        }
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
      TargetType.POSITIONS,  // targetType
      "enemy",              //targetScope
      1,                    //minTargets
      1,                    //maxTargets
    )
    this.description = "Evelyn liberta seu tubarão em campo, dando 15 de dano no alvo selecionado e 10 de dano em oponentes adjacentes ao alvo principal" + 
    "Alvos acertados tem 30% de chance de serem afetados com Brainrot"
  }

  Execute(): void {
    if (!this.target.game) return
    const t1 = this.tryAttack(this.target, this.amount1)
    if (t1 === attackResult.HIT) {
      if (this.user.verifyChance(this.chance)) {
        this.target.applyEffect(new Brainrot(1, 1))
      }

      const target2 = this.target.game.getAllies(this.target)[this.target.position]
      if (target2) {
        const t2 = this.tryAttack(target2, this.amount2)
        if (t2 === attackResult.HIT) {
          if (this.user.verifyChance(this.chance)) {
            target2.applyEffect(new Brainrot(1, 1))
          }
        }
      }

      const target3 = this.target.game.getAllies(this.target)[this.target.position - 2]
      if (target3) {
        const t3 = this.tryAttack(target3, this.amount2)
        if (t3 === attackResult.HIT) {
          if (this.user.verifyChance(this.chance)) {
            target3.applyEffect(new Brainrot(1, 1))
          }
        }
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
