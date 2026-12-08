import { character } from '../character'
import { Passive } from '../passives'
import { Banido, DefensePwrDown, Haste, Hackeado } from '../effect_list'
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
  
  override afterTakeDamage(_damageTaken: number, _attacker?: character): void {
    if (this.triggered) return
    if (!this.user) return
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    const hpPercent = (this.user.getHpCurrent() / this.user.getHpMax()) * 100
    if (hpPercent > 10) return

    const allies = this.user.game.getAllies(this.user).filter((ally) => ally.isAlive())

    const pool = allies.flatMap((ally) =>
      ally
        .getActionDetails()
        .filter((ability) => {
          const { targeting } = ability
          if (targeting.scope === "none") return true

          const validTargets = this.user.game!.getValidTargets(ally, targeting)
          return targeting.minTargets === 0 || validTargets.length > 0
        })
        .map((ability) => ({ owner: ally, ability }))
    )

    if (pool.length === 0) return

    this.triggered = true

    const chosen = pool[Math.floor(Math.random() * pool.length)]
    const { owner, ability } = chosen
    const { targeting } = ability

    let targets: character[] = []
    if (targeting.scope !== "none") {
      const validTargets = this.user.game.getValidTargets(owner, targeting)
      const shuffled = [...validTargets].sort(() => Math.random() - 0.5)
      targets = shuffled.slice(0, targeting.maxTargets)
    }

    owner.useActionByName(ability.id, targets)
  }

  
}

export class DeixaEuTeCurar extends Passive {
  private healAmout: number = 15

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
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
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
  private ArthurOqueVoceFez: boolean = false
  private hasLastHackeado: boolean = false

  constructor() {
    super(
      "Pedi para a IA fazer essa habilidade",   // name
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
    this.description =
      "Arthur vai terá preguiça de utilizar suas capacidades mentais, e pede para a IA aplicar os hackea-los. " +
      "Por conta da preguiça de arthur de deixar tudo para a IA, os inimigos terão o efeito Hackeado por apenas dois turno," +
      "e logo em seguida irão ter um boost de velocidade, pois a IA não tem permissão para hackear completamente."
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    if (!this.ArthurOqueVoceFez) {
      this.ArthurOqueVoceFez = true

      if (this.hasLastHackeado) {
        const enemies = this.user.game.getEnemies(this.user)
        const stillHackeado = enemies.some((enemy) => enemy.getEffect("Hackeado"))

        if (!stillHackeado) {
          for (const enemy of enemies) {
            if (enemy.isAlive()) {
              enemy.applyEffect(new Haste(1, 2))
            }
          }
          this.hasLastHackeado = false
        }
      }
    }

    if (this.target.getTeam() !== this.user.getTeam()) {
      this.target.applyEffect(new Hackeado(3, 2))
      if (this.target.getEffect("Hackeado")) {
        this.hasLastHackeado = true
      }
    }
  }

  override afterUse(): void {
    this.ArthurOqueVoceFez = false
  }
}

  override afterUse(): void {
    this.ArthurOqueVoceFez = false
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
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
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
