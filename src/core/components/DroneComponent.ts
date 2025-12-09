import { Component } from '../ecs/Component';

export class DroneComponent implements Component {
    _type = 'drone';
    state: 'IDLE' | 'SEEKING' | 'RETURNING' = 'IDLE';
    targetId: string | null = null;
    range: number = 300; // Max distance from player before returning
    speed: number = 80; // Slow, smooth movement
    ownerId: string; // The player it follows
    searchRadius: number = 250; // How far it looks for XP

    // Orbit behavior
    orbitAngle: number = 0; // Current angle around player
    orbitRadius: number = 60; // How far from player to orbit
    orbitSpeed: number = 1.5; // Radians per second

    constructor(ownerId: string) {
        this.ownerId = ownerId;
        this.orbitAngle = Math.random() * Math.PI * 2; // Random starting angle
    }
}
