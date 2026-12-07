import type { character } from './character'
import type { action } from './types'

export abstract class Passive {
  public description: string = "";
  public name: string;
  public user!: character;

  constructor(name: string) {
    this.name = name;
  }

  // Início de cada rodada, para todos os personagens
  onRoundStart(): void {}

  // Início do turno do próprio personagem
  onTurnStart(): void {}

  beforeHeal(value: number): number {
    return value
  }

  afterHeal(value: number): number {
    return value
  }

  beforeHit(_target: character, baseDamage: number): number {
    return baseDamage;
  }

  afterHit(_target: character, _damageInflicted: number): void {}

  onTakeDamage(damage: number, _attacker?: character): number {
    return damage;
  }

  afterTakeDamage(_damageTaken: number, _attacker?: character): void {}

  tryDodge(_attacker: character): boolean {
    return false;
  }

  onSkillUsed(_skill: action, _slot: number): void {}

  onReceiveEffect(_effect: Effect, potency: number, count: number): {potency: number, count: number} {
    return { potency: potency, count: count }
  }

  onRemoveEffect(_effect: Effect): void {}

  onEffectModified(_effect: Effect): void {}

  attackBonus(_target: character): number {
    return 0;
  }

  defenseBonus(_attacker: character): number {
    return 0;
  }

  resistMove(): boolean {
    return false;
  }
  
  blocksAction(): boolean {
    return false;
  }
}

export abstract class Effect extends Passive {
  protected potency: number;
  protected count: number;
  protected stackPotency: boolean;
  protected stackCount: boolean;

  constructor(
    name: string,
    potency: number = 1,
    count: number = 1,
    stackPotency: boolean = true,
    stackCount: boolean = true
  ) {
    super(name);
    this.potency = potency;
    this.count = count;
    this.stackPotency = stackPotency;
    this.stackCount = stackCount;
  }

  public getPotency(): number {
    return this.potency;
  }

  public getCount(): number {
    return this.count;
  }

  public setPotencyAndCount(potency: number, count: number): void {
    this.potency = potency;
    this.count = count;
  }

  public modPotency(amount: number): void {
    this.potency += amount;
    if (this.potency <= 0) {
      this.user.removeEffect(this.name);
    }
    if (!this.user) return;
    for (const passive of [...this.user.passives]) {
      if (this.user.passives.includes(passive)) {
        passive.onEffectModified(this);
      }
    }
  }

  public modCount(amount: number): void {
    this.count += amount;
    if (this.count <= 0) {
      this.user.removeEffect(this.name);
    }
    if (!this.user) return;
    for (const passive of [...this.user.passives]) {
      if (this.user.passives.includes(passive)) {
        passive.onEffectModified(this);
      }
    }
  }

  public stack(newEffect: Effect): void {
    if (this.stackPotency) {
      this.modPotency(newEffect.getPotency());
    }
    if (this.stackCount) {
      this.modCount(newEffect.getCount());
    }
  }

  onApply(): void {}
  onRemove(): void {}
}
