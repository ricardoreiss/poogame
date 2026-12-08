import { character } from '../character'
import { Passive } from '../passives'
import { Brainrot, MenteLisa, DefensePwrUp, DefensePwrDown } from '../effect_list'
import { type action, TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// Passives:
export class BichoPau extends Passive {
  private baseDodgeChance: number = 10

  constructor() {
    super("Bicho-Pau")
    this.description = "10% de chance de esquivar de ataques, +1% por speed até +40%."
  }

  override tryDodge(): boolean {
    const roll = Math.floor(Math.random() * 100) + 1  // número de 1 a 100
    const dodgeChance = this.baseDodgeChance + Math.min(this.user.getSpeed(), 40)
    return roll <= dodgeChance
  }
}

export class FarmandoDopamina extends Passive {
  private lastSkill: number = 0  // 0 = nenhuma skill

  constructor() {
    super("Farmando Dopamina")
    this.description = "Após usar uma habilidade, no começo do próximo turno você recebe um efeito diferente. "
  }

  // slot = 1, 2 ou 3
  override onSkillUsed(_skill: action, slot: number): void {
    this.lastSkill = slot
  }

  override onTurnStart(): void {
    switch (this.lastSkill) {
      case 1: {
        const menteLisa = this.user.getEffect("MenteLisa")
        if (menteLisa) {
          menteLisa.modPotency(1)
          menteLisa.modCount(2)
        } else {
          this.user.applyEffect(new MenteLisa(1, 3))
        }
        break
      }
      case 2: {
        console.log(`${this.user.name} recebeu o benefício da skill 2`)
        this.user.addSpeedSum(1)
        break
      }
      case 3: {
        console.log(`${this.user.name} recebeu o benefício da skill 3`)
        this.user.addDefenseSum(5)
        this.user.addAttackSum(5)
        break
      }
      default: {
        break
      }
    }

    this.lastSkill = 0
  }
}

// Skills:
export class ToVendoReels extends Skill {
  private damage: number = 10

    constructor() {
    super(
      "To Vendo Reels",     // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",               // targetScope
      1,                     // minTargets
      1                      // maxTargets
    )
    this.description =
      "Causa 10 de dano no alvo escolhido (qualquer uma das 4 posições) e no que está atrás dele. " +
      "Se o alvo for o último, acerta ele e o da frente. " +
      "O usuário recebe Brainrot (1 de potência e 3 de contagem); " +
      "se já tiver Brainrot, ganha +1 de potência e +2 de contagem."
    }

  Execute(): void {
    if (!this.canUse()) return

    if (!this.user.game) return
    const enemies = this.user.game.getEnemies(this.user)
    const targetIndex = enemies.indexOf(this.target)
    if (targetIndex === -1) return

    const affectedIndices =
      enemies.length === 1
        ? [targetIndex]
        : targetIndex === enemies.length - 1
          ? [targetIndex, targetIndex - 1]
          : [targetIndex, targetIndex + 1]

    for (const index of affectedIndices) {
      const target = enemies[index]
      if (!target) continue

      const brainrot = this.user.getEffect("Brainrot")
      if (brainrot) {
        brainrot.modPotency(1)
        brainrot.modCount(2)
      } else {
        this.user.applyEffect(new Brainrot(1, 3))
      }

      this.tryAttack(target, this.damage)
    }
  }

  public getTargetIndices(chosenPosition: number, enemies: character[]): number[] {
    const index = enemies.findIndex((enemy) => enemy.position === chosenPosition)
    if (index === -1) return []

    if (enemies.length === 1) {
      return [index]
    }

    if (index === enemies.length - 1) {
      return [index, index - 1]
    }

    return [index, index + 1]
  }
}

export class OlhaEsseVideo extends Skill {
  private amount: number = 8
  
  constructor() {
    super(
      "Olha Esse Vídeo",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "any",               // targetScope
      1,                     // minTargets
      1                      // maxTargets
    )
    this.description =
      "Escolhe 1 aliado ou inimigo em qualquer posição. " +
      "Causa 8 + 4 por potência de Brainrot do usuário de dano (ou cura essa quantia, se for aliado). " +
      "Depois aplica Brainrot no alvo com 2 de contagem e potência igual à do usuário - 2."
  }

  Execute(): void {
    if (!this.canUse()) return

    let userPotency = 0
    const userBrainrot = this.user.getEffect("Brainrot")
    if (userBrainrot) {
      userPotency = userBrainrot.getPotency()
    }
    const newPotency = userPotency - 2
    
    let result: number | undefined
    if (this.target.getTeam() === this.user.getTeam()) {
      this.target.heal(this.amount + userPotency * 4)
      console.log(`${this.target.name} foi curado em ${this.amount}!`)
      this.target.applyEffect(new Brainrot(newPotency, 2))
    } else {
      result = this.tryAttack(this.target, this.amount + userPotency * 4, 0)
      if (newPotency > 0 && result === attackResult.HIT) {
        this.target.applyEffect(new Brainrot(newPotency, 2))
      }
    }
    
  }
}

export class AbraORoblox extends Skill {
  private amount: number = 10
  
  constructor() {
    super(
      "Abra o Roblox",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "any",               // targetScope
      1,                     // minTargets
      1                      // maxTargets
    )
    this.description =
      "Escolhe 1 aliado ou inimigo entre as primeiras 2 casas. " +
      "Aliado: Cura 10 de Vida, move 1 passo para frente, aplica DefensePwrUp (Potency 5, Count 2)" +
      "Inimigo: Ataca com 10 de dano, move 1 passo para trás, aplica DefensePwrDown (Potency 5, Count 2) se acertar"
  }

  Execute(): void {
    if (!this.canUse()) return

    if (this.target.getTeam() === this.user.getTeam()) {
      this.target.heal(this.amount)
      console.log(`${this.target.name} foi curado em ${this.amount}!`)
      this.move(this.target, -1)                          
      this.target.applyEffect(new DefensePwrUp(5, 2))
    } else {
      const result = this.tryAttack(this.target, this.amount)
                               
      if (result === attackResult.HIT) {
        this.move(this.target, 1)
        this.target.applyEffect(new DefensePwrDown(5, 2))
      }
    }
  }
}

export class Gabriel extends character {
  constructor(id: number) {
    super(
      "Gabriel", // name
      id,        // id
      0,         // position
      100,       // hpMax
      10,        // attackPwr
      10,        // defensePwr
      5,         // speed
      [new ToVendoReels(), new OlhaEsseVideo(), new AbraORoblox()],        // skills
      [new BichoPau(), new FarmandoDopamina()] // passives
    )
  }

  override tryDodge(): boolean {
    for (const passive of this.passives) {
      if (passive instanceof BichoPau) {
        return passive.tryDodge()
      }
    }
    return false
  }
}
