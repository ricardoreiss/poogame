import { character } from '../character'
import { Passive, Effect } from '../passives'
import { RageBait, Lascado, Esperanca, AttackPwrUp } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// passives:
export class Energetico extends Passive {
  private damage: number = 5
  private bonusDamage: number = 10
  private lastSkill: action | null = null;

  constructor() {
    super("Energético")
    this.description = "Os ataques da Evelyn causam um adicional de 10 de dano, mas ela perde 5 de vida depois de toda ação utilizada"
  }

  override onSkillUsed(skill: action, slot: number) {
    this.lastSkill = skill
    if(!(this.lastSkill instanceof GarotaProgramacao)) {
      this.user.receiveDamage(this.damage)
    }
  }

  override afterHit(target: character, damageInflicted: number) {
    if (target.isAlive() && damageInflicted > 0 && !(this.lastSkill instanceof GarotaProgramacao)) {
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
        const hackeado = target.getEffect("Hackeado")
        if (hackeado) {
          hackeado.modPotency(1)
          hackeado.modCount(1)
        }
        else {
          target.applyEffect(new Hackeado(1, 1))
        }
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
      TargetType.POSITIONS  // targetType
    )
    this.description = "Evelyn tira todos os efeitos de um aliado e aumenta o próprio Attack Power"
  }

  Execute(): void {
    const allies = this.user.game.getAllies(this.user)
    if (allies.includes(this.target)) {
      for (const effect of [...this.target.listEffects()]) {
          this.target.removeEffect(effect.name)
        }
      const atkPwr = this.user.getEffect("AttackPwrUp")
      if (atkPwr) {
        atkPwr.modPotency(1)
      }
      else {
        this.user.applyEffect(new AttackPwrUp(1, 1))
      }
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
      TargetType.POSITIONS  // targetType
    )
    this.description = "Evelyn abre um jogo de gacha e dá 4 tiros no banner de ataques" + 
    "Primeiro tiro: Causa 15 de dano no primeiro oponente da fila (100%)" + 
    "Segundo tiro: Causa 20 de dano no segundo oponente da fila (75%)" +
    "Terceiro tiro: Causa 20 de dano no primeiro oponente da fila (45%)" +
    "Quarto tiro: Causa 30 de dano no primeiro oponente da fila (20%)"
  }

  Execute(): void {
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
      TargetType.POSITIONS  // targetType
    )
    this.description = "Evelyn liberta seu tubarão em campo, dando 15 de dano no alvo selecionado e 10 de dano em oponentes adjacentes ao alvo principal" + 
    "Alvos acertados tem 30% de chance de serem afetados com Brainrot"
  }

  Execute(): void {
    const t1 = this.tryAttack(this.target, this.amount1)
    if (t1 === attackResult.HIT) {
      if (this.user.verifyChance(this.chance)) {
        const brainrot = this.target.getEffect("Brainrot")
        if (brainrot) {
          brainrot.modPotency(1)
          brainrot.modCount(1)
        }
        else {
          this.target.applyEffect(new Brainrot(1, 1))
        }
      }

      const target2 = this.target.game.getAllies(this.target)[this.target.position]
      if (target2) {
        const t2 = this.tryAttack(target2, this.amount2)
        if (t2 === attackResult.HIT) {
          if (this.user.verifyChance(this.chance)) {
            const brainrot = target2.getEffect("Brainrot")
            if (brainrot) {
              brainrot.modPotency(1)
              brainrot.modCount(1)
            }
            else {
              target2.applyEffect(new Brainrot(1, 1))
            }
          }
        }
      }

      const target3 = this.target.game.getAllies(this.target)[this.target.position - 2]
      if (target3) {
        const t3 = this.tryAttack(target3, this.amount2)
        if (t3 === attackResult.HIT) {
          if (this.user.verifyChance(this.chance)) {
            const brainrot = target3.getEffect("Brainrot")
            if (brainrot) {
              brainrot.modPotency(1)
              brainrot.modCount(1)
            }
            else {
              target3.applyEffect(new Brainrot(1, 1))
            }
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
      100,       // hpMax
      11,         // attackPwr
      8,        // defensePwr
      4,         // speed
      [new GarotaProgramacao(), new VicioEmGacha(), new OoTubarao()],  // skills
      [new Energetico(), new Hacker()]                         // passives
    )
  }
}
