import { Component } from '../ecs/Component';

export class AbilityComponent implements Component {
    _type = 'ability';

    // Heal Station Properties
    hasHealStation: boolean = false;
    healStationCooldown: number = 0; // Current timer (decreases to 0)
    healStationMaxCooldown: number = 60000; // 60s
    healStationDuration: number = 10000; // 10s duration

    // Future abilities can be added here
    // e.g., Drone Squad, Dash, etc.

    constructor() { }
}
