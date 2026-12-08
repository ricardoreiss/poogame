import { character } from '../character'
import { Passive } from '../passives'
import { Banido, DefensePwrDown, Haste } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// Passives:
export class PoeNoNode extends Passive {
  private triggered: boolean = false

  constructor() {
    super("Põe no Node")
    this.description =
      "Arthur pode escolher qualquer habilidade sua, (ou de um aliado), " +
      "para ser usado automaticamente ao chegar em 10% de vida."
  }

  
}

export class DeixaEuTeCurar extends Passive {
  private chance: number = 75

  constructor() {
    super("Deixa eu te curar")
    this.description = "Se algum aliado não agir, ele recebe N de cura. "
  }
  override onAllyTurnSkipped(ally: character): void {
    if (!this.user || !this.user.isAlive()) return
    if (!ally.isAlive()) return

    if (this.user.verifyChance(this.chance)) {
      console.log(`${this.user.name} ativou "Deixa eu te curar" em ${ally.name}!`)
      ally.heal(this.healAmount)
    }
  }

  
}

// Skills:
export class VaiSerBanido extends Skill {
  
  constructor() {
    super(
      "Vai ser banido", // name
      0,                // coins
      50,               // chance
      1,                // activate
      [1],              // usePositions (só no primeiro tile)
      [1, 2, 3, 4],     // targetPositions
      TargetType.POSITIONS  // targetType 
    )
    this.description =
      "Seleciona qualquer inimigo e coloca o efeito banido nele" 
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return
    const enemies = this.user.game.getEnemies(this.user)
    if (!this.canUse(enemies)) return

    this.target.applyEffect(new Banido(1, 3))
     
  }
}

export class PediParaA_IA extends Skill {
  constructor() {
    super(
      "Pedi para a IA fazer essa habilidade",   // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS  // targetType
    )
    this.description =
      "Seleciona um aliado, esse aliado no próximo turno irá receber as três cartas. " 
  }

  Execute(): void {
    
  }
}

export class CigarettesAfterSex extends Skill {
  private Damage: number = 15

  constructor() {
    super(
      "Cigarettes After Sex",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.FIRST  // targetType
    )
    this.description =
      " O primeiro personagem do inimigo vai ficar incrédulo com o gosto musical de Arthur," +
      "e sofre N de dano, aplicada DefensePWR Down. "
  }

  Execute(): void {
    if (!this.user.game) return
    const enemies = this.user.game.getEnemies(this.user)
    if (!this.canUse(enemies)) return
    
    const result = this.tryAttack(this.target, this.Damage)

    if (result === attackResult.HIT) {
      this.target.applyEffect(new DefensePwrDown(15, 3))
    }
  }
}

export class Arthur extends character {
  constructor(id: number) {
    super(
      "Lukinhas", // name
      id,         // id
      0,          // position
      100,        // hpMax
      10,          // attackPwr
      10,         // defensePwr
      5,          // speed
      [new VaiSerBanido(), new PediParaA_IA(), new CigarettesAfterSex()],                // skills 
      [new PoeNoNode(), new DeixaEuTeCurar()]  // passives
    )
  }
}
