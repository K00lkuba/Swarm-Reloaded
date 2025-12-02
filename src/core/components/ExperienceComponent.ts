import { Component } from '../ecs/Component';

export class ExperienceComponent implements Component {
    _type = 'experience';
    currentXP: number = 0;
    level: number = 1;
    xpToNextLevel: number = 100;
    pickupRadius: number = 50;

    constructor(initialLevel: number = 1) {
        this.level = initialLevel;
        this.calculateNextLevelXP();
    }

    public addXP(amount: number): boolean {
        this.currentXP += amount;
        if (this.currentXP >= this.xpToNextLevel) {
            this.level++;
            this.currentXP -= this.xpToNextLevel;
            this.calculateNextLevelXP();
            return true; // Level Up occurred
        }
        return false;
    }

    private calculateNextLevelXP(): void {
        // Simple scaling: Base 100 * 1.2^Level
        this.xpToNextLevel = Math.floor(100 * Math.pow(1.2, this.level - 1));
    }
}
