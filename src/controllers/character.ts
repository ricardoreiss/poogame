import type { ActionTargeting, action } from "./types";
import { Passive, Effect } from "./passives"
import type { game } from "./game";

export class character {
  public game?: game;
  public name: string;
  public id: number;
  public position: number;
  private team: number = 0;

  private hpCurrent: number;
  private hpMax: number;
  private turnCount = 0;

  private baseAttackPwr: number;
  private baseDefensePwr: number;

  private attackPwr: number;
  private defensePwr: number;

  private bonusAttackSum: number = 0;
  private bonusAttackMult: number = 0;

  private bonusDefenseSum: number = 0;
  private bonusDefenseMult: number = 0;

  private baseSpeed: number;
  private speed: number;
  private bonusSpeedSum: number = 0;
  protected actions: action[];
  protected passives: Passive[];

  constructor(
    name: string,
    id: number,
    position: number,
    hpMax: number,
    attackPwr: number,
    defensePwr: number,
    speed: number,
    actions: action[] = [],
    passives: Passive[] = []
  ) {
    this.name = name;
    this.id = id;
    this.position = position;
    this.hpMax = hpMax;
    this.hpCurrent = hpMax;

    this.baseAttackPwr = attackPwr;
    this.baseDefensePwr = defensePwr;
    this.attackPwr = attackPwr;
    this.defensePwr = defensePwr;

    this.baseSpeed = speed;
    this.speed = speed;
    this.actions = actions;
    this.passives = [];

    for (const passive of passives) {
      this.addPassive(passive);
    }
  }

  // ------------------------------------------------------
// 1. CÁLCULO DE ATTACKPWR, DEFENSEPWR E SPEED
  // ------------------------------------------------------

  private recalculateAttributes(): void {
    const multAtk = Math.max(0, 1 + this.bonusAttackMult);
    this.attackPwr = Math.max(
      0,
      Math.floor((this.baseAttackPwr + this.bonusAttackSum) * multAtk)
    );

    const multDef = Math.max(0, 1 + this.bonusDefenseMult);
    this.defensePwr = Math.max(
      0,
      Math.floor((this.baseDefensePwr + this.bonusDefenseSum) * multDef)
    );
    
    this.speed = Math.max(
      0,
      Math.floor(this.baseSpeed + this.bonusSpeedSum)
    );
  }

  public addAttackSum(value: number): void {
    this.bonusAttackSum += value;
    this.recalculateAttributes();
  }

  public addAttackMult(multiplier: number): void {
    this.bonusAttackMult += multiplier - 1;
    this.recalculateAttributes();
  }

  public removeAttackMult(multiplier: number): void {
    this.bonusAttackMult -= multiplier - 1;
    this.recalculateAttributes();
  }

  public addDefenseSum(value: number): void {
    this.bonusDefenseSum += value;
    this.recalculateAttributes();
  }

  public addDefenseMult(multiplier: number): void {
    this.bonusDefenseMult += multiplier - 1;
    this.recalculateAttributes();
  }

  public removeDefenseMult(multiplier: number): void {
    this.bonusDefenseMult -= multiplier - 1;
    this.recalculateAttributes();
  }

  public addSpeedSum(value: number): void {
    this.bonusSpeedSum += value;
    this.recalculateAttributes();
  }

  // ------------------
  // 2. BUSCA DE VALORES
  // ------------------

  public getBaseAttackPwr(): number {
    return this.baseAttackPwr;
  }

  public getAttackPwr(): number {
    return this.attackPwr;
  }

  public getAttackBonus(target: character): number {
    let bonus = 0;
    for (const passive of this.passives) {
      bonus += passive.attackBonus(target);
    }
    return bonus;
  }

  public getBaseDefensePwr(): number {
    return this.baseDefensePwr;
  }

  public getDefensePwr(): number {
    return this.defensePwr;
  }

  public getDefenseBonus(attacker: character): number {
    let bonus = 0;
    for (const passive of this.passives) {
      bonus += passive.defenseBonus(attacker);
    }
    return bonus;
  }

  public getBaseSpeed(): number {
    return this.baseSpeed;
  }

  public getSpeed(): number {
    return this.speed;
  }

  public getHpCurrent(): number {
    return this.hpCurrent;
  }

  public getHpMax(): number {
    return this.hpMax;
  }

  public isAlive(): boolean {
    return this.hpCurrent > 0;
  }

  public getPosition(): number {
    return this.position;    
  }

  public getTeam(): number {
    return this.team;
  }

  public setTeam(team: number): void {
    this.team = team;
  }
  
  // ------------------------------------
  // 3. PASSIVAS, VIDA, ESQUIVA E DANO
  // ------------------------------------

  public addPassive(passive: Passive): void {
    passive.user = this;
    this.passives.push(passive);
  }

  public startTurn(): void {
    if (!this.isAlive()) return;
    this.turnCount++
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      passive.onTurnStart();
    }
  }

  public getTurn(): number {
    return this.turnCount
  }

  public startRound(): void {
    if (!this.isAlive()) return;
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      passive.onRoundStart();
    }
  }

  public applyEffect(newEffect: Effect): void {
    let currentPotency = newEffect.getPotency()
    let currentCount = newEffect.getCount()

    for (const passive of [...this.passives]) {
      const result = passive.onReceiveEffect(newEffect, currentPotency, currentCount);
      currentPotency = result.potency
      currentCount = result.count
    }
    newEffect.setPotencyAndCount(currentPotency, currentCount)

    if (currentPotency <= 0 || currentCount <= 0) {
      return
    }
    const existing = this.passives.find(
      (p) => p instanceof Effect && p.name === newEffect.name
    ) as Effect | undefined;

    if (existing) {
      existing.stack(newEffect)
    } else {
      this.addPassive(newEffect)
      newEffect.onApply()
    }
  }

  public removeEffect(name: string): void {
    const index = this.passives.findIndex((p): p is Effect => p instanceof Effect && p.name === name)
    if (index === -1) return

    const [removedEffect] = this.passives.splice(index, 1) as [Effect]
    removedEffect.onRemove()

    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      passive.onRemoveEffect(removedEffect);
    }
  }

  public getEffectInfo(name: string): { potency: number; count: number } | undefined {
    for (const passive of this.passives) {
      if (passive instanceof Effect && passive.name === name) {
        return { potency: passive.getPotency(), count: passive.getCount() };
      }
    }
    return undefined;
  }

  public getEffect(name: string): Effect | undefined {
    for (const passive of this.passives) {
      if (passive instanceof Effect && passive.name === name) {
        return passive;
      }
    }
    return undefined;
  }

  public notifyEffectModified(effect: Effect): void {
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue
      passive.onEffectModified(effect)
    }
  }

  public getActiveEffects(): {
    name: string;
    description: string;
    potency?: number;
    duration?: number;
  }[] {
    return this.passives
      .filter((passive): passive is Effect => passive instanceof Effect)
      .map((effect) => ({
        name: effect.name,
        description: effect.description,
        potency: effect.getPotency(),
        duration: effect.getCount(),
      }))
  }

  public tryDodge(): boolean {
    return false;
  }

  public listEffects(): Effect[] {
    return this.passives.filter((passive): passive is Effect => passive instanceof Effect);
  }

  public resistsMove(): boolean {
    for (const passive of this.passives) {
      if (passive.resistMove()) {
        return true;
      }
    }
    return false;
  }

  public canAct(): boolean {
    for (const passive of this.passives) {
      if (passive.blocksAction()) {
        return false;
      }
    }
    return true;
  }

  public executeBeforeHit(target: character, baseDamage: number): number {
    let modifiedDamage = baseDamage;
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      modifiedDamage = passive.beforeHit(target, modifiedDamage);
    }
    return modifiedDamage;
  }

  public executeAfterHit(target: character, damageInflicted: number): void {
    if (!target.isAlive()) return;

    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      passive.afterHit(target, damageInflicted);
    }
  }

  public heal(value: number): void {
    if (!this.isAlive() || value <= 0) return;

    let finalValue = value;
    for (const passive of this.passives) {
      finalValue = passive.beforeHeal(finalValue);
    }

    if (finalValue <= 0) return;

    const hpBefore = this.hpCurrent;
    this.hpCurrent = Math.min(this.hpMax, this.hpCurrent + finalValue);
    const curaReal = this.hpCurrent - hpBefore;

    for (const passive of this.passives) {
      passive.afterHeal(curaReal);
    }
  }

  public receiveDamage(damage: number, attacker?: character): void {
    if (!this.isAlive()) return;

    let finalDamage = damage;
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue;
      finalDamage = passive.onTakeDamage(finalDamage, attacker);
    }

    finalDamage = Math.max(0, finalDamage);
    this.hpCurrent = Math.max(0, this.hpCurrent - finalDamage);
    console.log(
      `${this.name} recebeu ${finalDamage} de dano! (HP: ${this.hpCurrent}/${this.hpMax})`
    );

    if (this.isAlive()) {
      for (const passive of [...this.passives]) {
        if (!this.passives.includes(passive)) continue;
        passive.afterTakeDamage(finalDamage, attacker);
      }
    }
  }
  public addMaxHp(amount: number): void {
    if (amount <= 0) return

    this.hpMax += amount
    this.hpCurrent = Math.min(this.hpCurrent, this.hpMax)
  }
  // --------------------------------------
  // 4. AÇÕES (1, 2, 3)
  // --------------------------------------

  private executeByIndex(
    targetIndices: number[],
    team: character[],
    actionIndex: number
  ): void {
    if (!this.canAct()) {
      console.log(`${this.name} não pode agir!`);
      return;
    }
    const action = this.actions[actionIndex];

    if (action) {
      action.user = this;
      let used = false;

      if (action.targeting.scope === "none") {
        action.target = this;
        action.Execute();
        used = true;
      } else {
        for (const idx of targetIndices) {
          const target = team[idx];

          if (target) {
            action.target = target;
            action.Execute();
            used = true;
          } else {
            console.log(`Nenhum alvo encontrado na posição ${idx}.`);
          }
        }
      }

      if (used) {
        action.afterUse();
        for (const passive of [...this.passives]) {
          if (!this.passives.includes(passive)) continue;
          passive.onSkillUsed(action, actionIndex + 1);
        }
      }
    } else {
      console.log("Nenhuma habilidade configurada neste slot.");
    }
  }

  public roll(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1) + min);
  }

  public verifyChance(chance: number): boolean {
    const roll = this.roll(1, 100);
    return roll <= chance;
  }

  public coinRoll(coins: number, chance: number): number {
    let count = 0;
    for (let i = 0; i < coins; i++) {
      if (this.verifyChance(chance)) {
        count++;
      }
    }
    return count;
  }

  public getActionNames(): string[] {
    return this.actions.map((action) => action.name);
  }

  public getActionDetails(): {
    id: string;
    description: string;
    targeting: ActionTargeting;
  }[] {
    return this.actions.map((action) => ({
      id: action.name,
      description: action.description,
      targeting: {
        ...action.targeting,
        usePositions: [...action.targeting.usePositions],
        targetPositions: [...action.targeting.targetPositions],
      },
    }));
  }

  public getPassiveDetails(): { name: string; description: string }[] {
    return this.passives.map(({ name, description }) => ({ name, description }));
  }

  public notifyAllyTurnSkipped(ally: character): void {
    for (const passive of [...this.passives]) {
      if (!this.passives.includes(passive)) continue
      passive.onAllyTurnSkipped(ally)
    }
  }

  public useActionByName(name: string, targets: character[]): boolean {
    const actionIndex = this.actions.findIndex((action) => action.name === name);
    if (actionIndex === -1) return false;

    this.executeByIndex(
      targets.map((_, index) => index),
      targets,
      actionIndex
    );
    return true;
  }

  public action1(targetIndices: number[], team: character[]): void {
    this.executeByIndex(targetIndices, team, 0);
  }

  public action2(targetIndices: number[], team: character[]): void {
    this.executeByIndex(targetIndices, team, 1);
  }

  public action3(targetIndices: number[], team: character[]): void {
    this.executeByIndex(targetIndices, team, 2);
  }
}
