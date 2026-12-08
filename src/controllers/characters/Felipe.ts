import { character } from '../character'
import { Passive, Effect } from '../passives'
import { AttackPwrUp, AttackPwrDown, DefensePwrUp, DefensePwrDown, Bind, Fury, Lascado } from '../effect_list'
import { TargetType, attackResult } from '../types'
import { Skill } from '../skill'

// Passives:
export class MestreRagebaiter extends Passive {
  constructor() {
    super("Mestre ragebaiter")
    this.description =
      "Ao atacar um inimigo com RageBait, adiciona 2 de contagem ao RageBait dele."
  }

  override afterHit(target: character, _damageInflicted: number): void {
    const rageBait = target.getEffect("RageBait")
    if (rageBait) {
      rageBait.modCount(2)
    }
  }
}

export class MainRenekton extends Passive {
  private currentDefenseBonus: number = 0;

  constructor() {
    super("Main Renekton");
    this.description =
      "Sempre que acertar um golpe ganha 2 de fúria, além disso para cada 2 de fúria se ganha 1 de defense Power.";
  }

  private updateDefenseBonus(furyPotency: number): void {
    const boundedPotency = Math.min(Fury.MAX_POTENCY, Math.max(0, furyPotency))
    const newBonus = Math.floor(boundedPotency / 2)

    if (newBonus === this.currentDefenseBonus) return;

    this.user.addDefenseSum(-this.currentDefenseBonus);
    this.currentDefenseBonus = newBonus;
    this.user.addDefenseSum(this.currentDefenseBonus);
  }

  override afterHit(_target: character, _damageInflicted: number): void {
    this.user.applyEffect(new Fury(2, 4));
  }

  override onReceiveEffect(
    effect: Effect,
    potency: number,
    count: number
  ): { potency: number; count: number } {
    if (effect.name === "Fury") {
      const existingFury = this.user.getEffect("Fury");
      const totalFury = (existingFury ? existingFury.getPotency() : 0) + potency;
      this.updateDefenseBonus(totalFury);
    }
    return { potency, count };
  }

  override onEffectModified(effect: Effect): void {
    if (effect.name === "Fury") {
      this.updateDefenseBonus(effect.getPotency());
    }
  }

  override onRemoveEffect(effect: Effect): void {
    if (effect.name === "Fury") {
      this.updateDefenseBonus(0);
    }
  }
}

// Skills:
export class DeixaQueEuBalanceio extends Skill {
  private potency: number = 8
  private lastTarget?: character
  private lastTurn: number = 0

  constructor() {
    super(
      "Deixa que eu balanceio", // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2, 3, 4],         // targetPositions
      TargetType.POSITIONS, // targetType
      "ally",               // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description =
      "O aliado recebe um efeito aleatório (potência 8, contagem 2): AttackPwrUp, " +
      "AttackPwrDown, DefensePwrUp ou DefensePwrDown. Não pode repetir o aliado do turno anterior."
  }

  Execute(): void {
    if (!this.canUse()) return

    const turn = this.user.getTurn()
    if (this.target === this.lastTarget && this.lastTurn === turn - 1) {
      return
    }

    switch (this.user.roll(1, 4)) {
      case 1:
        this.target.applyEffect(new AttackPwrUp(this.potency, 2))
        break
      case 2:
        this.target.applyEffect(new AttackPwrDown(this.potency, 2))
        break
      case 3:
        this.target.applyEffect(new DefensePwrUp(this.potency, 2))
        break
      case 4:
        this.target.applyEffect(new DefensePwrDown(this.potency, 2))
        break
    }

    this.lastTarget = this.target
    this.lastTurn = turn
  }
}

export class Indigena extends Skill {
  private spearDamage: number = 15
  private secondDamage: number = 10
  private secondChance: number = 60
  private bowDamage: number = 10
  private slowChance: number = 40

  constructor() {
    super(
      "Indígena",           // name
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
      "Na posição 1: lança com 15 de dano e 60% de chance de um segundo golpe de 10. " +
      "Nas outras: arco com 10 de dano e 40% de chance de causar Slow se acertar."
  }

  Execute(): void {
    if (!this.canUse()) return

    if (this.user.position === 1) {
      this.tryAttack(this.target, this.spearDamage)
      if (this.user.verifyChance(this.secondChance)) {
        this.tryAttack(this.target, this.secondDamage)
      }
    } else {
      const result = this.tryAttack(this.target, this.bowDamage)
      if (result === attackResult.HIT && this.user.verifyChance(this.slowChance)) {
        this.target.applyEffect(new Bind(2, 1))
      }
    }
  }
}

export class ComboDoRenekton extends Skill {
  private dashDamage: number = 4
  private hitDamage: number = 8
  private stunDamage: number = 6
  private areaDamage: number = 8
  private defenseDown: number = 8
  private bonusHp: number = 10
  private fury?: Effect
 
  constructor() {
    super(
      "Combo Do Renekton",  // name
      0,                    // coins
      50,                   // chance
      1,                    // activate
      [1, 2, 3, 4],         // usePositions
      [1, 2],               // targetPositions
      TargetType.POSITIONS, // targetType
      "enemy",              // targetScope
      1,                    // minTargets
      1                     // maxTargets
    )
    this.description =
      "Faz o Combo do Renekton, escolhendo 1 alvo principal entre os 2 primeiros. " +
      "Causa 4 de dano no alvo principal e todos na frente, dando Defense Power Down (8, 2) se tiver 5 de Fury, " +
      "depois dando 1 ataque de 8 de dano e outro de 6 de dano, mas que aplica Lascado se tiver 5 de Fury, " +
      "ganha 10 de vida máxima e ataca o alvo principal e adjacentes causando 8 de dano, curando metade do dano se tiver 5 de Fury, " +
      "causando 6 de dano no alvo principal e todos na frente novamente e causando Defense Power Down novamente com a mesma condição."
  }
 
  Execute(): void {
    if (!this.canUse()) return
    const game = this.user.game
    if (!game) return
    const enemies = game.getEnemies(this.user)
 
    this.dash(enemies)
 
    this.tryAttack(this.target, this.hitDamage)
 
    this.fury = this.user.getEffect("Fury")
    let empowerW = false
    if (this.fury && this.fury.getPotency() >= 5) {
      this.fury.modPotency(-5)
      empowerW = true
    }
    const result = this.tryAttack(this.target, this.stunDamage)
    if (empowerW && result === attackResult.HIT) {
      this.target.applyEffect(new Lascado(1, 1))
    }
 
    this.user.addMaxHp(this.bonusHp)
 
    this.fury = this.user.getEffect("Fury")
    let empowerQ = false
    if (this.fury && this.fury.getPotency() >= 5) {
      this.fury.modPotency(-5)
      empowerQ = true
    }
    let totalDamage = 0
    for (const enemy of enemies) {
      const distance = Math.abs(enemy.position - this.target.position)
      if (distance <= 1) {
        const hpBefore = enemy.getHpCurrent()
        this.tryAttack(enemy, this.areaDamage)
        totalDamage += hpBefore - enemy.getHpCurrent()
      }
    }
    if (empowerQ && totalDamage > 0) {
      this.user.heal(Math.floor(totalDamage / 2))
    }
 
    this.dash(enemies)
  }
 
  private dash(enemies: character[]): void {
    const hasEnemiesInFront = enemies.some(e => e.position <= this.target.position)
    this.fury = this.user.getEffect("Fury")

    let empoweredE = false
    if (hasEnemiesInFront && this.fury && this.fury.getPotency() >= 5) {
      this.fury.modPotency(-5)
      empoweredE = true
    }

    for (const enemy of enemies) {
      if (enemy.position <= this.target.position) {
        const result = this.tryAttack(enemy, this.dashDamage)
        if (empoweredE && result === attackResult.HIT && enemy.position <= this.target.position) {
          enemy.applyEffect(new DefensePwrDown(this.defenseDown, 2))
        }
      }
    }
  }
}

export class Felipe extends character {
  constructor(id: number) {
    super(
      "Felipe", // name
      id,       // id
      0,        // position
      110,      // hpMax
      10,       // attackPwr
      10,       // defensePwr
      5,        // speed
      [new DeixaQueEuBalanceio(), new Indigena(), new ComboDoRenekton()], // skills
      [new MestreRagebaiter(), new MainRenekton()]                     // passives
    )
  }
}
