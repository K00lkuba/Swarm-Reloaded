import { Component } from '../ecs/Component';

export class ShieldComponent implements Component {
    _type = 'shield';
    current: number;
    max: number;
    rechargeRate: number; // Shield points per second
    rechargeDelay: number; // Seconds before recharge starts after hit
    lastHitTime: number = 0;

    // Shield Gen Branches
    damageReduction: number = 0; // Percentage damage reduction while shield active (0-1)
    empOnBreak: boolean = false; // If true, release stun wave when shield breaks
    empRadius: number = 0; // Radius of EMP stun wave
    empStunDuration: number = 0; // Duration of EMP stun in seconds

    constructor(max: number = 0, rechargeRate: number = 5, rechargeDelay: number = 5) {
        this.max = max;
        this.current = max;
        this.rechargeRate = rechargeRate;
        this.rechargeDelay = rechargeDelay;
    }
}
