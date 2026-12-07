import { character } from '../character'
import { Passive, Effect } from '../passives'
import { Bind, DefensePwrUp, Iconico, RageBait } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// passives:
export class a_nao_mano_nao_e_possivel extends Passive {
  private used: boolean = false   
  private immuneName: string = ""        
  private immuneActive: boolean = false  
  private turnsLeft: number = 3

  constructor() {
    super("A não mano não é possível")
    this.description = "Vinicius ignora o primeiro efeito que lhe é imposto e fica imune a ele por três turnos"
  }

  override onReceveEffect(effect: Effect, potency: number, count: number): { potency: number, count: number } {
    if (this.immuneActive && effect.name === this.immuneName) {
      return { potency: 0, count: 0 }
    }

    if (!this.used) {
      this.used = true
      this.immuneName = effect.name
      this.immuneActive = true
      this.turnsLeft = 3
      return { potency: 0, count: 0 }
    }

    return { potency: potency, count: count }
  }

  override onTurnStart(): void {
    if (!this.immuneActive) return

    if (this.turnsLeft === 0) {
      this.immuneActive = false
    } else {
      this.turnsLeft = this.turnsLeft - 1
    }
  }
}

export class Ce_e_burro extends Passive {
  private previousAllyCount: number | undefined

  constructor() {
    super("Ce é burro?")
    this.description = "Se um aliado morrer, Vinícius fica incrédulo com a péssima performance dele e aplica Defense PWR Up em todos os seus aliados"
  }

  override onRoundStart(): void {
    const game = this.user.game
    if (!game) return

    const allies = game.getAllies(this.user)
    if (
      this.previousAllyCount !== undefined &&
      allies.length < this.previousAllyCount
    ) {
      for (const ally of allies) {
        const defense = ally.getEffect("DefensePwrUp")
        if (defense) {
          defense.modPotency(1)
        } else {
          ally.applyEffect(new DefensePwrUp(1, 1))
        }
      }
    }

    this.previousAllyCount = allies.length
  }
}

// skills:
export class TropecouMano extends Skill {
  private amount: number = 5

  constructor() {
    super(
      "Tropeçou mano?",     // name
      0,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1],         // targetPositions
      TargetType.FIRST,     // targetType
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description = "Vinicius causa um dano baixo e aplica Ragebait no primeiro oponente"
  }

  Execute(): void {
    if (!this.canUse()) return

    const acertou = this.tryAttack(this.target, this.amount)
    if (acertou === attackResult.HIT) {
      const ragebait = this.target.getEffect("RageBait")
      if (ragebait) {
        ragebait.modPotency(1)
        ragebait.modCount(1)
      }
      else {
        this.target.applyEffect(new RageBait(1, 1, this.user))
      }
    }
  }
}

export class NamoralCara extends Skill {
  constructor() {
    super(
      "Namoral Cara",    // name
      0,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "none",               // targetScope
      0,                    // minTargets
      0                     // maxTargets
    )
    this.description = "Ao repetir seu bordão, os aliados vizinhos de Vinícius recebem o efeito Icônico e tem seu próximo dano cortado pela metade (ou 25%, decidem ai)."
  }

  Execute(): void {
    const game = this.user.game
    if (!game) return

    const allies = game.getAllies(this.user)
    for (const ally of allies) {
      if (Math.abs(ally.position - this.user.position) !== 1) continue

      const iconico = ally.getEffect("Icônico")
      if (iconico) {
        iconico.modPotency(1)
        iconico.modCount(1)
      }
      else {
        ally.applyEffect(new Iconico(1, 1))
      }
    }
  }
}

export class ConfiaNoPai extends Skill {
  private amount: number = 5

  constructor() {
    super(
      "Confia no Pai",       // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "enemy",              // targetScope
      2,                    // minTargets
      2                     // maxTargets
    )
    this.description = "Causa 5 de dano em até 2 inimigos, com 40% de chance de aplicar Bind e reduzir a velocidade."
  }

  Execute(): void {
    if (!this.canUse()) return

    const hit = this.tryAttack(this.target, this.amount)
    if (hit !== attackResult.HIT || Math.random() >= 0.4) return

    const bind = this.target.getEffect("Bind")
    if (bind) {
      bind.modPotency(1)
      bind.modCount(1)
    } else {
      this.target.applyEffect(new Bind(1, 1))
    }
  }
}

export class Vinicius extends character {
  constructor(id: number) {
    super(
      "Vinicius",    // name
      id,        // id
      0,         // position
      110,       // hpMax
      8,         // attackPwr
      9,        // defensePwr
      4,         // speed
      [new TropecouMano(), new NamoralCara(), new ConfiaNoPai()],  // skills
      [new a_nao_mano_nao_e_possivel(), new Ce_e_burro()]                         // passives
    )
  }
}
