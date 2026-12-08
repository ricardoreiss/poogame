import { character } from "./character"
import type { ActionTargeting } from "./types"

 export class game {
    private rounds = 0
    private team1: (character | null)[] = [null, null, null, null]
    private team2: (character | null)[] = [null, null, null, null]
    private currentTurn: number = 0
    private currentCharacterActed: boolean = false   //novo
    
    private turnOrder: character[] = []
    private actionsByCharacter = new Map<number, number[]>()

    public addCharacterTeam1(character: character): void {
        const avaliable = this.team1.indexOf(null)
        if (avaliable !== -1) {
            this.team1[avaliable] = character
            character.position = avaliable + 1
            character.setTeam(1)
            character.game = this
        }
        else {
            console.log("Time cheio")
        }
    }

    public removeCharacterTeam1(characterR: character): void {
        const removeChar = this.team1.indexOf(characterR)
        if (removeChar !== -1) {
            this.team1[removeChar] = null
            characterR.setTeam(0)
        } 
        else {
            console.log("Personagem não encontrado")
        }
    }
    
    public addCharacterTeam2(character: character): void {
        const avaliable = this.team2.indexOf(null)
        if (avaliable !== -1) {
            this.team2[avaliable] = character
            character.position = avaliable + 1
            character.setTeam(2)
            character.game = this
        }
        else {
            console.log("Time cheio")
        }
    }
    
    public removeCharacterTeam2(characterR: character): void {
        const removeChar = this.team2.indexOf(characterR)
        if (removeChar !== -1) {
            this.team2[removeChar] = null
            characterR.setTeam(0)
        }
        else {
            console.log("Personagem não encontrado")
        }
    }

    public removeDeadChar(): void {
        this.team1 = this.compactTeam(this.team1)
        this.team2 = this.compactTeam(this.team2)
    }

    private compactTeam(team: (character | null)[]): (character | null)[] {
        const survivors = team.filter(
            (fighter): fighter is character => fighter !== null && fighter.isAlive()
        )
        this.updatePositions(survivors)
        return [...survivors, ...Array<null>(team.length - survivors.length).fill(null)]
    }

    private updatePositions(team: (character | null)[]): void {
        team.forEach((char, index) => { if (char !== null) {
        char.position = index + 1;
    }});
    }

    private organizeOrder(): void {
        const fighters = [...this.team1, ...this.team2].filter(
            (c): c is character => c !== null && c.isAlive()
        )
        const speedGroups = new Map<number, character[]>()

        for (const fighter of fighters) {
            const group = speedGroups.get(fighter.getSpeed()) ?? []
            group.push(fighter)
            speedGroups.set(fighter.getSpeed(), group)
        }

        this.turnOrder = []
        for (const speed of [...speedGroups.keys()].sort((a, b) => b - a)) {
            const group = speedGroups.get(speed)
            if (!group) continue

            for (let index = group.length - 1; index > 0; index--) {
                const randomIndex = Math.floor(Math.random() * (index + 1))
                ;[group[index], group[randomIndex]] = [group[randomIndex], group[index]]
            }

            this.turnOrder.push(...group)
        }
    }

    private chooseActionsForCharacter(fighter: character): number[] {
        const actions = fighter
            .getActionDetails()
            .map((ability, index) => ({ ability, index }))
            .filter(({ ability }) => {
                const { targeting } = ability
                if (!targeting.usePositions.includes(fighter.position)) return false
                if (targeting.scope === "none") return true

                const validTargets = this.getValidTargets(fighter, targeting)
                return targeting.minTargets === 0 || validTargets.length > 0
            })
            .map(({ index }) => index)

        for (let index = actions.length - 1; index > 0; index--) {
            const randomIndex = Math.floor(Math.random() * (index + 1))
            ;[actions[index], actions[randomIndex]] = [actions[randomIndex], actions[index]]
        }

        return actions.slice(0, 2)
    }

    private chooseActionsForRound(): void {
        for (const fighter of this.turnOrder) {
            if (fighter.isAlive() && !this.actionsByCharacter.has(fighter.id)) {
                this.actionsByCharacter.set(fighter.id, this.chooseActionsForCharacter(fighter))
            }
        }
    }
  
    public ChangeOrder(char: character, team: (character | null)[], direction: number): void {
        const index = char.getPosition() - 1

        let newIndex: number
        if (direction === 0) {
            newIndex = index - 1
        } else if (direction === 1) {
            newIndex = index + 1
        } else {
            console.log("Inválido")
            return
        }

        if (newIndex < 0 || newIndex >= team.length) {
            console.log("Não da para trocar")
            return
        }

        const other = team[newIndex]
        team[newIndex] = char
        team[index] = other
        this.updatePositions(team)
    }

    public move(char: character, steps: number): void {
        let team = this.team1
        if (char.getTeam() === 2) {
            team = this.team2
        }

        let direction = 1
        if (steps < 0) {
            direction = 0
        }

        for (let i = 0; i < Math.abs(steps); i++) {
            this.ChangeOrder(char, team, direction)
        }
    }
    
    public newRound(): void {
        this.rounds++;
        this.currentTurn = 0;
        this.currentCharacterActed = false;
        this.removeDeadChar();

        for (const char of [...this.getTeam1(), ...this.getTeam2()]) {
            char.startRound();
        }

        this.organizeOrder();
        while (
            this.currentTurn < this.turnOrder.length &&
            !this.turnOrder[this.currentTurn].isAlive()
        ) {
            this.currentTurn++
        }
        this.getCurrentCharacter()?.startTurn();
        this.chooseActionsForRound()
    }

    public getCurrentCharacter(): character | undefined {
        return this.turnOrder[this.currentTurn]
    }

    public getRoundNumber(): number {
        return this.rounds
    }

    public getTurnSequence(): character[] {
        return [...this.turnOrder]
    }

    public getCurrentActions(): string[] {
        const fighter = this.getCurrentCharacter()
        return fighter ? this.getActionsForCharacter(fighter.id) : []
    }

    public getActionsForCharacter(characterId: number): string[] {
        const fighter = this.turnOrder.find((entry) => entry.id === characterId)
        if (!fighter) return []

        return (this.actionsByCharacter.get(characterId) ?? [])
            .map((index) => fighter.getActionNames()[index])
            .filter((name): name is string => name !== undefined)
    }

    public nextTurn(): character | undefined {
        const completedCharacter = this.getCurrentCharacter()
        const skippedTurn =
        completedCharacter !== undefined &&
        completedCharacter.isAlive() &&
        (!completedCharacter.canAct() || !this.currentCharacterActed)

        if (skippedTurn && completedCharacter) {
            for (const ally of this.getAllies(completedCharacter)) {
               for (const passive of [...ally.getPassives()]) { // ou expondo/iterando passivas do aliado
                  passive.onAllyTurnSkipped(completedCharacter)
               }
            }
        }
        this.currentCharacterActed = false;
     
        this.removeDeadChar()
        if (completedCharacter?.isAlive()) {
            this.actionsByCharacter.set(
                completedCharacter.id,
                this.chooseActionsForCharacter(completedCharacter)
            )
        }
        this.currentTurn++

        while (this.currentTurn < this.turnOrder.length && !this.turnOrder[this.currentTurn].isAlive()) {
            this.currentTurn++
        }

        if (this.currentTurn >= this.turnOrder.length) {
            this.newRound()
        } else {
            this.getCurrentCharacter()?.startTurn();
        }

        return this.getCurrentCharacter()
    }

    public getTeam1(): character[] {
        return this.team1.filter(c => c !== null)
    }

    public getTeam2(): character[] {
        return this.team2.filter(c => c !== null)
    }

    public isGameOver(): boolean {
        const team1Alive = this.team1.some((c) => c !== null && c.isAlive());
        const team2Alive = this.team2.some((c) => c !== null && c.isAlive());
        return !team1Alive || !team2Alive;
    }

    public getEnemies(char: character): character[] {
        if (char.getTeam() === 1) return this.getTeam2();
        if (char.getTeam() === 2) return this.getTeam1();
        return [];
    }

    public getAllies(char: character): character[] {
        if (char.getTeam() === 1) return this.getTeam1();
        if (char.getTeam() === 2) return this.getTeam2();
        return [];
    }

    public getValidTargets(fighter: character, targeting: ActionTargeting): character[] {
        if (targeting.scope === "none") return []

        const candidates =
            targeting.scope === "enemy"
                ? this.getEnemies(fighter)
                : targeting.scope === "ally"
                    ? this.getAllies(fighter)
                    : [...this.getAllies(fighter), ...this.getEnemies(fighter)]
        const validTargets = candidates.filter(
            (target) =>
                target.isAlive() &&
                (targeting.targetType !== "POSITIONS" ||
                    targeting.targetPositions.includes(target.position))
        )

        if (targeting.targetType === "FIRST") return validTargets.slice(0, 1)
        if (targeting.targetType === "LAST") return validTargets.slice(-1)
        return validTargets
    }
  
    public markCurrentCharacterActed(): void {   //novo
       this.currentCharacterActed = true
    }
    
}
