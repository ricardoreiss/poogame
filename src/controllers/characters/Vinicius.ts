import { character } from '../character'
import { Passive, Effect } from '../passives'
import { RageBait, Lascado, Esperanca, AttackPwrUp } from '../effect_list'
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
  private allies: number = 3;

  constructor() {
    super("Ce é burro?")
    this.description = "Se um aliado morrer, Vinícius fica incrédulo com a péssima performance dele e aplica Defense PWR Up em todos os seus aliados"
  }

  override onRoundStart() {
    const vivos = this.user.game.getAllies(this.user).length
    if(vivos < allies) {
      for (const allie of this.user.game.getAllies(this.user)) {
        const dPwr = allie.getEffect("DefensePwrUp")
        if (dPwr) {
          dPwr.modPotency(1)
          dPwr.modPotency(1)
        }
        else{
          allie.applyEffect(new DefensePwrUp(1, 1))
        }
      }
    }
  }

}

// skills:
export class TropecouMano extends Skill {
  private amount: 

  constructor() {
    super(
      "Tropeçou mano?",     // name
      0,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1],         // targetPositions
      TargetType.POSITIONS  // targetType
    )
    this.description = "Vinicius causa um dano baixo e aplica Ragebait no primeiro oponente"
  }

  Execute(): void {
    if (!this.user.isAlive()) return

    const acertou = this.tryAttack(this.target, this.amount)
    if (acertou === attackResult.HIT) {
      const ragebait = this.target.getEffect("RageBait")
      if (ragebait) {
        ragebait.modPotency(1)
        ragebait.modCount(1)
      }
      else {
        this.target.applyEffect(new RageBait(1, 1))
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
      TargetType.POSITIONS  // targetType
    )
    this.description = "Ao repetir seu bordão, os aliados vizinhos de Vinícius recebem o efeito Icônico e tem seu próximo dano cortado pela metade (ou 25%, decidem ai)."
  }

  Execute(): void {
    const position = this.user.position;
    if (this.user.game.getAllies(this.user)[position]) {
      const allie = this.user.game.getAllies(this.user)[position]
      const iconico = allie.getEffect("Icônico")
      if (iconico) {
        iconico.modPotency(1)
        iconico.modCount(1)
      }
      else {
        allie.applyEffect(new Icônico(1, 1))
      }
    }
    if (this.user.game.getAllies(this.user)[position-2]) {
      const allie = this.user.game.getAllies(this.user)[position-2]
      const iconico = allie.getEffect("Icônico")
      if (iconico) {
        iconico.modPotency(1)
        iconico.modCount(1)
      }
      else {
        allie.applyEffect(new Icônico(1, 1))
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
      TargetType.POSITIONS  // targetType
    )
    this.description = "Vinícius dá N de dano em 2 personagens, com 40% de chance de aplicar Slow."
  }

  Execute(): void {
    const hit1 = this.tryAttack(this.target, this.amount)
    if (hit1 === attackResult.HIT) {
      const chance = this.user.roll(1, 100)
      if (chance > 60) {
        const bind = this.target.getEffect("Bind")
        if (bind) {
          bind.modPotency(1)
          bind.modCount(1)
        }
        else {
          this.target.applyEffect(new Bind(1,1))
        }
      }
    }

    const hit2 = this.tryAttack(this.target, this.amount)
    if (hit2 === attackResult.HIT) {
      const chance = this.user.roll(1, 100)
      if (chance > 60) {
        const bind = this.target.getEffect("Bind")
        if (bind) {
          bind.modPotency(1)
          bind.modPotency(1)
        }
        else {
          this.target.applyEffect(new Bind(1,1))
        }
      }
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
