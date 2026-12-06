import { character } from "./character"

 export class game {
    private rounds = 0
    private team1: (character | null)[] = [null, null, null, null]
    private team2: (character | null)[] = [null, null, null, null]
    private currentTurn: number = 0
    
    private turnOrder: character[] = []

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
        this.team1 = this.team1.map(char => (char && char.isAlive()) ? char : null);
        this.team2 = this.team2.map(char => (char && char.isAlive()) ? char : null);
        this.updatePositions(this.team1)
        this.updatePositions(this.team2)
    }

    private updatePositions(team: (character | null)[]): void {
        team.forEach((char, index) => { if (char !== null) {
        char.position = index + 1;
    }});
    }

    private organizeOrder(): void {
        this.turnOrder = [...this.team1, ...this.team2].filter(
            (c): c is character => c !== null && c.isAlive()
        )
        this.turnOrder.sort((a, b) => b.getSpeed() - a.getSpeed())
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
        this.removeDeadChar();

        for (const char of [...this.getTeam1(), ...this.getTeam2()]) {
            char.startRound();
        }

        this.organizeOrder();
        this.getCurrentCharacter()?.startTurn();
    }

    public getCurrentCharacter(): character | undefined {
        return this.turnOrder[this.currentTurn]
    }

    public nextTurn(): character | undefined {
        this.removeDeadChar()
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
}
