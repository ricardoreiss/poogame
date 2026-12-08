import { Effect } from './passives'
import type { character } from './character'

export class Brainrot extends Effect {
  constructor(potency: number, count: number) {
    super("Brainrot", potency, count)
    this.description =
      "No início do turno, causa dano igual à potência e perde 1 de contagem. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override onTurnStart(): void {
    let damage = this.potency

    const menteLisa = this.user.getEffect("MenteLisa")
    if (menteLisa) {
      damage = Math.max(0, damage - menteLisa.getPotency())
      console.log(`MenteLisa reduziu o dano de Brainrot de ${this.user.name}!`)
      menteLisa.modCount(-1)
    }

    console.log(`${this.user.name} sofre com Brainrot!`)
    this.user.receiveDamage(damage)
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class MenteLisa extends Effect {
  constructor(potency: number, count: number) {
    super("MenteLisa", potency, count)
    this.description =
      "Diminui o dano de Brainrot em um valor igual à potência. " +
      "Perde 1 de contagem toda vez que reduz o dano. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class Hackeado extends Effect {
  constructor(potency: number, count: number) {
    super("Hackeado", potency, count)
    this.description = "Diminui sua capacidade de cura em um por potência" +
    "A cada turno perde 1 de contagem" +
    "Se aplicado novamente, pega as maiores potências e contagens ou adiciona um"
  }

  override beforeHeal(amount: number) {
    let finalHeal = amount - this.potency
    finalHeal = Math.max(0, finalHeal)

    return finalHeal
  }

  override onTurnStart() {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addSpeedSum(-difference)
      this.potency = newEffect.getPotency()
    }
    else {
      this.potency = this.potency + 1
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }

  public isFinished(): boolean {
    return this.count <= 0 || this.potency <= 0 || !this.user?.getEffect(this.name)
  }
}

export class DefensePwrUp extends Effect {
  constructor(potency: number, count: number) {
    super("DefensePwrUp", potency, count)
    this.description =
      "Aumenta seu Defense Power em um valor igual a potência do efeito. " +
      "Perde 1 de contagem todo início de turno. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override onApply(): void {
    this.user.addDefenseSum(this.potency)
  }

  override onRemove(): void {
    this.user.addDefenseSum(-this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addDefenseSum(difference)
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class DefensePwrDown extends Effect {
  constructor(potency: number, count: number) {
    super("DefensePwrDown", potency, count)
    this.description =
      "Diminui seu Defense Power em um valor igual a potência do efeito. " +
      "Perde 1 de contagem todo início de turno. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override onApply(): void {
    this.user.addDefenseSum(-this.potency)
  }

  override onRemove(): void {
    this.user.addDefenseSum(this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addDefenseSum(-difference)
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class RageBait extends Effect {
  public source: character

  constructor(potency: number, count: number, source: character) {
    super("RageBait", potency, count)
    this.source = source
    this.description =
      "Ataques contra quem aplicou o efeito ganham attackPwr igual à potência; " +
      "ataques contra outros alvos perdem essa quantia. " +
      "Perde 1 de contagem por turno. " +
      "Ao receber de novo, fica com a potência, quiantia e origem novas"
  }

  override attackBonus(target: character): number {
    if (target === this.source) {
      return this.potency
    }
    return -this.potency
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }

    if (newEffect instanceof RageBait) {
      this.source = newEffect.source
    }
  }
}

export class Festeiro extends Effect {
  constructor(potency: number, count: number) {
    super("Festeiro", potency, count)
    this.description =
      "No início do turno, cura vida igual à potência e perde 1 de contagem. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior. "
  }

  override onTurnStart(): void {
    console.log(`${this.user.name} está festejando e recupera vida!`)
    this.user.heal(this.potency)
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    }
  }
}

export class Lascado extends Effect {
  private blocking: boolean = false

  constructor(potency: number, count: number) {
    super("Lascado", potency, count)
    this.description =
      "Enquanto tiver este efeito, não pode agir no seu turno. " +
      "Ao receber de novo, fica sempre com o maior valor."
  }

  override onTurnStart(): void {
    if (this.blocking) {
      this.modCount(-1)
    }
    this.blocking = true
  }

  override blocksAction(): boolean {
    return this.blocking
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())
    this.count = Math.max(this.count, newEffect.getCount())
  }
}

export class AttackPwrUp extends Effect {
  constructor(potency: number, count: number) {
    super("AttackPwrUp", potency, count)
    this.description =
      "Aumenta seu Attack Power em um valor igual a potência do efeito. " +
      "Perde 1 de contagem todo início de turno. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override onApply(): void {
    this.user.addAttackSum(this.potency)
  }

  override onRemove(): void {
    this.user.addAttackSum(-this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addAttackSum(difference)
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class AttackPwrDown extends Effect {
  constructor(potency: number, count: number) {
    super("AttackPwrDown", potency, count)
    this.description =
      "Diminui seu Attack Power em um valor igual à potência do efeito. " +
      "Perde 1 de contagem todo início de turno. " +
      "Ao receber de novo, fica a maior potência; a contagem fica a maior, " +
      "ou soma 1 se a nova for menor."
  }

  override onApply(): void {
    this.user.addAttackSum(-this.potency)
  }

  override onRemove(): void {
    this.user.addAttackSum(this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addAttackSum(-difference)
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class Haste extends Effect {
  constructor(potency: number, count: number) {
    super("Haste", potency, count)
    this.description =
      "Aumenta o Speed em um valor igual à potência. " +
      "Perde um de contagem todo início de turno."
  }

  override onApply(): void {
    this.user.addSpeedSum(this.potency)
  }

  override onRemove(): void {
    this.user.addSpeedSum(-this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      const difference = newEffect.getPotency() - this.potency
      this.user.addSpeedSum(difference)
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}
export class Bind extends Effect {
  constructor (potency: number, count: number) {
    super("Bind", potency, count)
    this.description = "Diminui o Speed em um valor igual à potência" +
    "Perde um de contagem todo início de turno"
  }

  override onApply(): void {
    this.user.addSpeedSum(-this.potency)
  }

  override onRemove(): void {
    this.user.addSpeedSum(this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    if (newEffect.getPotency() > this.potency) {
      this.potency = newEffect.getPotency()
    }

    if (newEffect.getCount() > this.count) {
      this.count = newEffect.getCount()
    } else {
      this.count = this.count + 1
    }
  }
}

export class Esperanca extends Effect {
  private speedBonus: number = 2

  constructor(potency: number, count: number) {
    super("Esperança", potency, count)
    this.description =
      "Aumenta o Defense Power em um valor igual à potência e o Speed em 2. " +
      "Perde 1 de contagem todo início de turno. " +
      "Quando acaba, o personagem recebe Decepção."
  }

  override onApply(): void {
    this.user.addDefenseSum(this.potency)
    this.user.addSpeedSum(this.speedBonus)
  }

  override onRemove(): void {
    this.user.addDefenseSum(-this.potency)
    this.user.addSpeedSum(-this.speedBonus)

    // a esperança acabou... agora vem a decepção
    if (this.user.isAlive()) {
      console.log(`${this.user.name} perdeu a esperança...`)
      this.user.applyEffect(new Decepcao(3, 2))
    }
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.count = Math.max(this.count, newEffect.getCount())
  }
}

export class Decepcao extends Effect {
  constructor(potency: number, count: number) {
    super("Decepção", potency, count)
    this.description =
      "Diminui o Defense Power e o Attack Power em um valor igual à potência. " +
      "Perde 1 de contagem todo início de turno."
  }

  override onApply(): void {
    this.user.addDefenseSum(-this.potency)
    this.user.addAttackSum(-this.potency)
  }

  override onRemove(): void {
    this.user.addDefenseSum(this.potency)
    this.user.addAttackSum(this.potency)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.count = Math.max(this.count, newEffect.getCount())
  }
}

export class Iconico extends Effect {
  constructor(potency: number, count: number) {
    super("Icônico", potency, count)
    this.description = "Consegue reduzir dano igual ao triplo da potência pelo custo de uma contagem do efeito" +
    " Perde um de contagem por início de turno" +
    " Cada nova aplicação adiciona 1 de potência e de contagem"
  }

  override onTakeDamage(damage: number): number {
    const finalDamage = damage - this.potency*3
    this.modCount(-1)
    return Math.max(0, finalDamage)
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(_newEffect: Effect) {
    this.modPotency(1)
    this.modCount(1)
  }
}

export class Fury extends Effect {
  public static readonly MAX_POTENCY = 15

  constructor(potency: number, count: number) {
    super("Fury", Math.min(potency, Fury.MAX_POTENCY), count)
    this.description =
      "Aumenta seu Attack Power em potencia (máximo 15), perde 1 de quantia no início do turno."
  }

  override onApply(): void {
    this.user.addAttackSum(this.potency)
  }

  override onRemove(): void {
    this.user.addAttackSum(-this.potency)
  }

  override modPotency(amount: number): void {
    const previousPotency = this.potency
    const newPotency = Math.max(
      0,
      Math.min(Fury.MAX_POTENCY, this.potency + amount),
    )
    const modAmount = newPotency - previousPotency

    if (modAmount === 0) return

    if (newPotency === 0) {
      this.user.addAttackSum(-previousPotency)
    }

    super.modPotency(modAmount)

    if (newPotency > 0) {
      this.user.addAttackSum(modAmount)
    }
  }

  override onTurnStart(): void {
    this.modCount(-1)
  }

  override stack(newEffect: Effect): void {
    this.modPotency(newEffect.getPotency())
    this.modCount(newEffect.getCount())
  }
}

export class Banido extends Effect {
  private readonly blocking = true

  constructor(potency: number, count: number) {
    super("Banido", potency, count)
    this.description = "O personagem foi banido do jogo, jajá ele volta."
  }

  override onApply(): void {
    for (const effect of this.user.listEffects()) {
      if (effect !== this) this.user.removeEffect(effect.name)
    }
  }

  override onReceiveEffect(
    _effect: Effect,
    _potency: number,
    _count: number
  ): { potency: number; count: number } {
    return { potency: 0, count: 0 }
  }

  override tryDodge(_attacker: character): boolean {
    return true
  }

  override onTakeDamage(_damage: number): number {
    return 0
  }

  override beforeHeal(_amount: number): number {
    return 0
  }
  override onTurnStart(): void {
    this.modCount(-1)
  }

  override blocksAction(): boolean {
    return this.blocking
  }

  override stack(newEffect: Effect): void {
    this.potency = Math.max(this.potency, newEffect.getPotency())
    this.count = Math.max(this.count, newEffect.getCount())
  }
}
