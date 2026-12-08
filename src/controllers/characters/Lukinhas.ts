import { character } from '../character'
import { Passive } from '../passives'
import { RageBait, Festeiro, Lascado, DefensePwrUp } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// Passives:
export class HamBurger extends Passive {
  private chance: number = 25

  constructor() {
    super("Ham? Burger")
    this.description =
      "Ao tomar dano de uma skill adversária, 25% de chance de aplicar RageBait " +
      "(potência 10, contagem 2) no atacante."
  }

  override afterTakeDamage(_damageTaken: number, attacker?: character): void {
    if (!attacker) return
    if (attacker.getTeam() === this.user.getTeam()) return
  
    const roll = Math.floor(Math.random() * 100) + 1
    if (roll <= this.chance) {
      console.log(`${this.user.name} deu um rage bait em ${attacker.name}!`)
      attacker.applyEffect(new RageBait(10, 2, this.user))
    }
  }
}

export class IndividuoImovel extends Passive {
  private chance: number = 75

  constructor() {
    super("Individuo Imovel")
    this.description = "75% de chance de não ser movido por habilidades que mudam de posição."
  }

  override resistMove(): boolean {
    const roll = Math.floor(Math.random() * 100) + 1
    return roll <= this.chance
  }
}

// Skills:
export class FeiCeTemQueEntender extends Skill {
  private baseDamage: number = 5 
  private hpPercent: number = 20 

  constructor() {
    super(
      "Fêi, cê tem que entender...", // name
      0,                // coins
      50,               // chance
      1,                // activate
      [1],              // usePositions (só no primeiro tile)
      [1, 2, 3, 4],     // targetPositions
      TargetType.FIRST, // targetType (primeiro inimigo)
      "enemy",          // targetScope
      1,                // minTargets
      1                 // maxTargets
    )
    this.description =
      "Só pode ser usada na posição 1. O primeiro inimigo toma 5 + 20% da vida atual " +
      "do Lukinhas de dano e recebe Lascado (1 turno). O aliado logo atrás toma 5 de dano."
  }

  Execute(): void {
    if (!this.user.game) return
    const enemies = this.user.game.getEnemies(this.user)
    if (!this.canUse(enemies)) return

    const hpDamage = Math.floor(this.user.getHpCurrent() * this.hpPercent / 100)
    const result = this.tryAttack(this.target, this.baseDamage + hpDamage)

    if (result === attackResult.HIT) {
      this.target.applyEffect(new Lascado(1, 1))
    }

    const allies = this.user.game.getAllies(this.user)
    for (const ally of allies) {
      if (ally.position === this.user.position + 1) {
        ally.receiveDamage(this.baseDamage)
      }
    }
  }
}

export class CopoDaguaGoat extends Skill {
  constructor() {
    super(
      "Copo d'água GOAT",   // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "none",               // targetScope
      0,                    // minTargets
      0                     // maxTargets
    )
    this.description =
      "Lukinhas toma do seu copo de água e recebe Festeiro (potência 5, contagem 3) " +
      "junto com o aliado atrás dele."
  }

  Execute(): void {
    if (!this.user.isAlive()) return

    this.user.applyEffect(new Festeiro(5, 3))

    if (!this.user.game) return
    const allies = this.user.game.getAllies(this.user)
    for (const ally of allies) {
      if (ally.position === this.user.position + 1) {
        ally.applyEffect(new Festeiro(5, 3))
      }
    }
  }
}

export class AMimir extends Skill {
  private ragePotency: number = 15

  constructor() {
    super(
      "A mimir *Ronca*",    // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "none",               // targetScope
      0,                    // minTargets
      0                     // maxTargets
    )
    this.description =
      "Todo mundo quer chutar o Lukinhas: aplica RageBait (potência 15) em todos os inimigos. " +
      "Lukinhas recebe DefensePwrUp de mesma potência + 5 com quantia 1. "
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    console.log(`${this.user.name} dormiu... *ronca*`)

    const enemies = this.user.game.getEnemies(this.user)
    for (const enemy of enemies) {
      enemy.applyEffect(new RageBait(this.ragePotency, 2, this.user))
    }

    this.user.applyEffect(new DefensePwrUp(this.ragePotency+5, 1))
  }
}

export class Lukinhas extends character {
  constructor(id: number) {
    super(
      "Lukinhas", // name
      id,         // id
      0,          // position
      150,        // hpMax
      6,          // attackPwr
      25,         // defensePwr
      2,          // speed
      [new FeiCeTemQueEntender(), new CopoDaguaGoat(), new AMimir()],                // skills 
      [new HamBurger(), new IndividuoImovel()]  // passives
    )
  }
}
