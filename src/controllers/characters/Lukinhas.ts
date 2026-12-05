import { character } from '../character'
import { Passive } from '../passives'
import { RageBait } from '../effect_list'

// Passives:
export class HamBurger extends Passive {
  private chance: number = 25

  constructor() {
    super("Ham? Burger")
    this.description =
      "Ao tomar dano de uma skill adversária, 25% de chance de aplicar RageBait " +
      "(potência 10, contagem 2) no atacante."
  }

  override afterTakeDamage(damageTaken: number, attacker?: character): void {
    if (!attacker) return
    if (attacker.getTeam() === this.user.getTeam()) return
  
    const roll = Math.floor(Math.random() * 100) + 1
    if (roll <= this.chance) {
      console.log(`${this.user.name} deu um rage bait em ${attacker.name}!`)
      attacker.applyEffect(new RageBait(10, 2, this.user))
    }
  }
}

export class Jupter extends Passive {
  private chance: number = 75

  constructor() {
    super("Jupter")
    this.description = "75% de chance de não ser movido por habilidades que mudam de posição."
  }

  override resistMove(): boolean {
    const roll = Math.floor(Math.random() * 100) + 1
    return roll <= this.chance
  }
}

// Skills:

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
      [],                // skills 
      [new HamBurger(), new Jupter()]  // passives
    )
  }
}
