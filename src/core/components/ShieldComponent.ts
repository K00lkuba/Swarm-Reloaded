import { Component } from '../ecs/Component';

export class ShieldComponent implements Component {
    _type = 'shield';
    current: number;
    max: number;
    rechargeRate: number; // Shield points per second
    rechargeDelay: number; // Seconds before recharge starts after hit
    lastHitTime: number = 0;

    constructor(max: number = 0, rechargeRate: number = 5, rechargeDelay: number = 3) {
        this.max = max;
        this.current = max;
        this.rechargeRate = rechargeRate;
        this.rechargeDelay = rechargeDelay;
    }
}
