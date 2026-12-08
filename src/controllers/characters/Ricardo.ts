import { character } from '../character'
import { Passive } from '../passives'
import { Haste, DefensePwrUp } from '../effect_list'
import { TargetType, attackResult, type action } from '../types'
import { Skill } from '../skill'

// passives:
export class ODesbravador extends Passive {
  private badgeHp: number = 5
  private badgeCount: number = 0
  private lastPosition?: number

  constructor() {
    super("O Desbravador")
    this.description =
      "Ricardo ganha 1 insígnia por tile que visitou. " +
      "Por insígnia, recebe 5 de vida máxima. "
  }

  public increaseBadge(): void {  
    this.badgeCount++
    this.user.addMaxHp(this.badgeHp)
  }

  public checkPosition(): void {
    if (!this.user || !this.user.isAlive()) return

    const currentPosition = this.user.getPosition()

    if (this.lastPosition === undefined) {  //só vai ser ativado no primeiro turno
      this.lastPosition = currentPosition
      return
    }

    if (currentPosition !== this.lastPosition) {
      this.increaseBadge()
      this.lastPosition = currentPosition
    }
  }

  public override onRoundStart(): void {
    this.checkPosition()     
  }

  public override onTurnStart(): void {  
    this.checkPosition()
  }
}

export class TodoMundoPodeVestirAMascara extends Passive {
  private lastSkill: action | null = null
  private bonusNextSkillDamage: boolean = false
  private ammount: number = 10

  constructor() {
    super("Todo mundo pode vestir a Mascara")
    this.description =
      "(se estiver no primeiro tile): Dá +3 de dano no primeiro inimigo. " +
      "(se estiver no segundo tile): Ganha Defense PWR Up. " +
      "(se estiver no terceiro tile): Ganha Haste. " +
      "(se estiver no quatro tile): Só pode usar Cambiar. "
  }

  public override onSkillUsed(skill: action, _slot: number): void {
    this.lastSkill = skill
  }

  public override afterHit(target: character, damageInflicted: number): void { //função que vai ser chama no case 1 para dar +3 de dano nos golpes de ricardo
    if (!this.user || !this.user.isAlive()) return
    if (!target.isAlive() || damageInflicted <= 0) return
    if (!this.bonusNextSkillDamage) return
    if (!this.lastSkill) return

    target.receiveDamage(this.ammount, this.user)
    this.bonusNextSkillDamage = false
  }

  public override onTurnStart(): void {  //confere a posição a cada inicio de turno
    if (!this.user || !this.user.isAlive()) return

    const position = this.user.getPosition()

    switch (position) {   //para ver qual passiva é ativada
      case 1:
        this.bonusNextSkillDamage = true
        break
      case 2:
        this.user.applyEffect(new DefensePwrUp(10, 2))
        this.bonusNextSkillDamage = false
        break
      case 3:
        this.user.applyEffect(new Haste(6, 2))
        this.bonusNextSkillDamage = false
        break
      case 4: //a maneira para ativar está em uma função do ricardo
        this.bonusNextSkillDamage = false
        break
    }
  }
}

// skills:
export class Cambiar extends Skill {
  private allyHeal: number = 20
  private userHeal: number = 15

  constructor() {
    super(
      "Cambiar",            // name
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
      "Troca de lugar com o aliado da frente dele, e recupera a vida dele em 10." +
      "Ricardo recupera 5 de vida"
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    const allies = this.user.game.getAllies(this.user)

    for (const ally of allies) {
      if (ally.position === this.user.position - 1) {
        if (ally.resistsMove()) return
        this.move(this.user, -1)
        ;(this.user as character & { onMove?: () => void }).onMove?.()
        this.user.heal(this.userHeal)
        ally.heal(this.allyHeal)
        return
      }
    }
  }
}

export class TicksTicksTicks extends Skill {
  private baseDamage: number = 10
  private MaxHpPercent: number = 15

  constructor() {
    super(
      "Ticks Ticks Ticks",  // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description =
      "(se estiver na frente): Pode escolher 1 alvo inimigo e dar 15 de dano nele. " +
      "(se estiver no segundo tile): Pode escolher 1 alvo inimigo e dar 10 de dano nele. " +
      "(se estiver no terceiro tile): Ataca o primeiro inimigo e da 10 de dano. "
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    const enemies = this.user.game.getEnemies(this.user)
    if (!this.canUse(enemies)) return

    const position = this.user.getPosition()

    const MaxHpDamage = Math.floor(this.user.getHpMax() * this.MaxHpPercent / 100)
    
    const damage = this.baseDamage + MaxHpDamage

    switch (position) {
      case 1:
        if (!this.target || !this.target.isAlive()) return
        this.tryAttack(this.target, damage)
        break
      case 2:
        if (!this.target || !this.target.isAlive()) return
        this.tryAttack(this.target, this.baseDamage)
        break
      case 3: {
        const firstEnemy = enemies[0]
        this.tryAttack(firstEnemy, this.baseDamage)
        break
      }
    }
  }
}

export class ImprimindoCamiseta extends Skill {
  private baseDamage: number = 12

  constructor() {
    super(
      "Imprimindo Camiseta",    // name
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
      "Se estiver no primeiro tile. " +
      "Faz um ataque no primeiro alvo, dá 12 de dano, e move ambos 1 tile para trás. " +
      "se estiver no segundo ou terceiro tile. " +
      "Ricardo faz uma camisa para o aliado da frente, dando DefensePWR Up para ele e move 1 tile para trás. "
  }

  Execute(): void {
    if (!this.user.isAlive()) return
    if (!this.user.game) return

    const enemies = this.user.game.getEnemies(this.user)
    if (!this.canUse(enemies)) return

    const allies = this.user.game.getAllies(this.user)
    const position = this.user.getPosition()
    const frontAlly = allies.find((ally) => ally.position === position - 1 && ally.isAlive())

    switch (position) {
      case 1: {
        const firstEnemy = enemies[0]
        const result = this.tryAttack(firstEnemy, this.baseDamage)
        if (result === attackResult.HIT) {
          this.move(firstEnemy, 1)
          this.move(this.user, 1)
          ;(this.user as character & { onMove?: () => void }).onMove?.()
        }
        break
      }
      case 2:
      case 3: {
        if (!frontAlly || !frontAlly.isAlive()) return
        frontAlly.applyEffect(new DefensePwrUp(10, 3))
        this.move(this.user, 1)
        ;(this.user as character & { onMove?: () => void }).onMove?.()
        break
      }
    }
  }
}

export class Ricardo extends character {
  private desbravadorPassive: ODesbravador

  constructor(id: number) {
    const desbravador = new ODesbravador()

    super(
      "Ricardo",    // name
      id,        // id
      0,         // position
      120,       // hpMax
      7,         // attackPwr
      13,        // defensePwr
      4,         // speed
      [new Cambiar(), new TicksTicksTicks(), new ImprimindoCamiseta()],  // skills
      [desbravador, new TodoMundoPodeVestirAMascara()]       // passives
    )
    this.desbravadorPassive = desbravador
  }
  
//Chama uma função da passiva ODesbravador
  public onMove(): void {
    this.desbravadorPassive.checkPosition()
  }
  
//Relacionado a passiva TodoMundoPodeVestirAMascara
  private canExecuteSlot(slotIndex: number): boolean {   
    if (this.getPosition() !== 4) return true
    const skill = this.actions[slotIndex] as { name?: string } | undefined
    return skill?.name === "Cambiar"
  }

  public override action2(targetIndices: number[], team: character[]): void {
    if (!this.canExecuteSlot(1)) {
      console.log("Na última posição, só pode usar Cambiar!")
      return
    }
    super.action2(targetIndices, team)
  }

  public override action3(targetIndices: number[], team: character[]): void {
    if (!this.canExecuteSlot(2)) {
      console.log("Na última posição, só pode usar Cambiar!")
      return
    }
    super.action3(targetIndices, team)
  }
}
