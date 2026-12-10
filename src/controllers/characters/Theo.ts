import { character } from '../character'
import { Passive } from '../passives'
import { RageBait, Lascado, Esperanca, AttackPwrUp } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// passives:
export class IndianoGuerreiro extends Passive {
  private used: boolean = false        
  private revivePending: boolean = false
  private limitPercent: number = 5    
  private healPercent: number = 40     

  constructor() {
    super("Indiano Guerreiro")
    this.description =
      "Uma vez por batalha, ao sofrer dano que deixaria sua vida abaixo de 5%, " +
      "fica com 1 de vida, recupera 40% da vida máxima e troca " +
      "\"O Theo, Trivago\" por \"Códex de Lux\"."
  }

  override onTakeDamage(damage: number, _attacker?: character): number {
    if (this.used) return damage

    const hpAfter = this.user.getHpCurrent() - damage
    const limit = this.user.getHpMax() * this.limitPercent / 100

    if (hpAfter < limit) {
      this.used = true
      this.revivePending = true
      return Math.max(0, this.user.getHpCurrent() - 1)
    }

    return damage
  }

  override afterTakeDamage(_damageTaken: number, _attacker?: character): void {
    if (!this.revivePending) return
    this.revivePending = false

    console.log(`${this.user.name}: o Indiano Guerreiro volta pra pegar o que é seu por direito!`)
    const healAmount = Math.floor(this.user.getHpMax() * this.healPercent / 100)
    this.user.heal(healAmount)

    if (this.user instanceof Theo) {
      this.user.trocarParaCodex()
    }
  }
}

export class Perdi extends Passive {
  private ragePotency: number = 10
  private cooldownMax: number = 6
  private cooldown: number = 0
  private nextEnemy: number = -1       // -1 para a corrente

  constructor() {
    super("Perdi…")
    this.description =
      "Ao estar sob RageBait, Theo grita PERDI e os inimigos começam a perder: " +
      "o primeiro inimigo recebe RageBait (com o Theo como origem) por 1 turno, " +
      "depois o próximo, e assim até o último. Cooldown de 6 turnos."
  }

  override onTurnStart(): void {
    if (this.cooldown > 0) {
      this.cooldown = this.cooldown - 1
    }
  }

  override onRoundStart(): void {
    if (!this.user.game) return

    if (this.nextEnemy === -1 && this.cooldown === 0 && this.user.getEffect("RageBait")) {
      this.nextEnemy = 0
      this.cooldown = this.cooldownMax
    }

    if (this.nextEnemy === -1) return

    const enemies = this.user.game.getEnemies(this.user)
    if (this.nextEnemy >= enemies.length) {
      this.nextEnemy = -1 
      return
    }

    const enemy = enemies[this.nextEnemy]
    enemy.applyEffect(new RageBait(this.ragePotency, 2, this.user))
    this.nextEnemy = this.nextEnemy + 1
  }
}

// skills:
export class TheoDoOnibus extends Skill {
  private lascadoChance: number = 20
  private damage: number = 10

  constructor() {
    super(
      "Théo do Ônibus",     // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",               // targetScope
      1,                     // minTargets
      4                      // maxTargets
    )
    this.description = "Ataca um inimigo causando 10 de dano, se acertar tem 20% de chance de receber Lascado."
  }

  Execute(): void {
    if (!this.canUse()) return
    const result = this.tryAttack(this.target, this.damage, 0)

    if (this.user.verifyChance(this.lascadoChance) && result === attackResult.HIT) {
      this.target.applyEffect(new Lascado(1, 1))
    }
  }
}

export class VaiTerSessao extends Skill {
  private sessionCheckComplete: boolean = false
  private canApplySession: boolean = false

  constructor() {
    super(
      "Vai ter sessão…",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "ally",               // targetScope
      1,                     // minTargets
      4                      // maxTargets
    )
    this.description =
      "Aplica Esperança (Defense Power +8 e Speed +2, 2 turnos) nos aliados escolhidos. " +
      "Quando acaba, eles ficam com Decepção (Defense e Attack Power -3, 2 turnos). " +
      "Só pode ser usada de novo quando nenhum aliado tiver Esperança ou Decepção."
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    if (!this.sessionCheckComplete) {
      this.sessionCheckComplete = true
      const allies = this.user.game.getAllies(this.user)
      this.canApplySession = !allies.some(
        (ally) => ally.getEffect("Esperança") || ally.getEffect("Decepção")
      )
    }

    if (this.canApplySession && this.target.getTeam() === this.user.getTeam()) {
      this.target.applyEffect(new Esperanca(8, 2))
    }
  }

  override afterUse(): void {
    this.sessionCheckComplete = false
    this.canApplySession = false
  }
}

export class OTheoTrivago extends Skill {
  private healAmount: number = 15

  constructor() {
    super(
      "O Theo, Trivago",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "ally",               // targetScope
      1,                     // minTargets
      2                      // maxTargets
    )
    this.description =
      "Reserva um hotel da trivago: cura 15 de vida de até dois aliados escolhidos " +
      "e aplica AttackPwrUp (potência 5, contagem 2) neles."
  }

  Execute(): void {
    if (!this.canUse()) return
    if (this.target.getTeam() !== this.user.getTeam()) return

    this.target.heal(this.healAmount)
    this.target.applyEffect(new AttackPwrUp(5, 2))
  }
}

export class CodexDeLux extends Skill {
  private damage: number = 18

  constructor() {
    super(
      "Códex de Lux",       // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS,  // targetType
      "enemy",               // targetScope
      1,                     // minTargets
      2                      // maxTargets
    )
    this.description =
      "Causa 18 de dano verdadeiro nos inimigos escolhidos. " +
      "Ignora o Defense Power, com metade da eficiência no aumento de dano pelo Attack Power."
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    this.trueAttack(this.target, this.damage)
  }

  private trueAttack(target: character, baseDamage: number): number {
    if (!target || !target.isAlive()) {
      return attackResult.DEAD_TARGET
    }

    if (target.tryDodge()) {
      return attackResult.DODGED
    }

    baseDamage = this.user.executeBeforeHit(target, baseDamage)

    const totalAtck = this.user.getAttackPwr() + this.user.getAttackBonus(target)
    const difference = totalAtck / 2 
    const pwrFactor = 1 + difference / (Math.abs(difference) + 25)

    const finalDamage = Math.max(0, Math.floor(baseDamage * pwrFactor))
    target.receiveDamage(finalDamage, this.user)

    this.user.executeAfterHit(target, finalDamage)

    return attackResult.HIT
  }
}

export class Theo extends character {
  constructor(id: number) {
    super(
      "Théo",    // name
      id,        // id
      0,         // position
      120,       // hpMax
      7,         // attackPwr
      13,        // defensePwr
      4,         // speed
      [new TheoDoOnibus(), new VaiTerSessao(), new OTheoTrivago()],  // skills
      [new IndianoGuerreiro(), new Perdi()]                         // passives
    )
  }

  public trocarParaCodex(): void {
    this.actions[2] = new CodexDeLux()
  }
}
