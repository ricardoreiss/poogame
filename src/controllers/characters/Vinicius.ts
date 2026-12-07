import { character } from '../character'
import { Passive, Effect } from '../passives'
import { RageBait, DefensePwrUp, Bind, Iconico } from '../effect_list'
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

  override onReceiveEffect(effect: Effect, potency: number, count: number): { potency: number, count: number } {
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
  private allies: number = -1

  constructor() {
    super("Ce é burro?")
    this.description = "Se um aliado morrer, Vinícius fica incrédulo com a péssima performance dele e aplica Defense PWR Up em todos os seus aliados"
  }

  override onRoundStart() {
    if (!this.user.game) return

    const vivos = this.user.game.getAllies(this.user).length
    if(vivos < this.allies) {
      for (const allie of this.user.game.getAllies(this.user)) {
        const dPwr = allie.getEffect("DefensePwrUp")
        if (dPwr) {
          dPwr.modPotency(1)
          dPwr.modCount(1)
        }
        else{
          allie.applyEffect(new DefensePwrUp(1, 1))
        }
      }
    }
    this.allies = this.user.game.getAllies(this.user).length
  }
}

// skills:
export class TropecouMano extends Skill {
  private amount: number = 10

  constructor() {
    super(
      "Tropeçou mano?",     // name
      0,                    // coins
      0,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1],                  // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",              //targetScope
      1,                    //minTargets
      1,                    //maxTargets
    )
    this.description = "Vinicius causa 10 de dano e aplica Ragebait no primeiro oponente"
  }

  Execute(): void {
    if (!this.user.isAlive()) return

    const acertou = this.tryAttack(this.target, this.amount)
    if (acertou === attackResult.HIT) {
      this.target.applyEffect(new RageBait(1, 1, this.user))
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
      TargetType.POSITIONS,  // targetType
      "none",              //targetScope
      0,                    //minTargets
      0,                    //maxTargets
    )
    this.description = "Ao repetir seu bordão, os aliados vizinhos de Vinícius recebem o efeito Icônico e tem seu próximo dano reduzido em 6 pontos."
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    const allies = this.user.game.getAllies(this.user)
      for (const ally of allies) {
        if (ally.position === this.user.position + 1 && ally.isAlive()) {
          ally.applyEffect(new Iconico(2, 1))
        }
        if (ally.position === this.user.position - 1 && ally.isAlive()) {
          ally.applyEffect(new Iconico(2, 1))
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
      40,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",              //targetScope
      2,                    //minTargets
      2,                    //maxTargets
    )
    this.description = "Vinícius dá 5 de dano em 2 personagens, com 40% de chance de aplicar Bind."
  }

  Execute(): void {
    if(!this.user.isAlive()) return
    const hit1 = this.tryAttack(this.target, this.amount)
    if (hit1 === attackResult.HIT) {
      const chance = this.user.roll(1, 100)
      if (chance <= this.chance) {
        this.target.applyEffect(new Bind(1,1))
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
