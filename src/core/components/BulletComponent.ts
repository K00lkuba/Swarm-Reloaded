import { Component } from '../ecs/Component';

export class BulletComponent implements Component {
    _type = 'bullet';
    damage: number;
    ownerId: string; // 'enemy' or 'player'
    sourceId: string; // Specific entity ID

    // Special effects
    fireChance: number = 0;
    slowChance: number = 0;
    slowAmount: number = 0.5;

    // Grenade Properties
    isGrenade: boolean = false;
    explosionRadius: number = 0;
    fuseTimer: number = 0;

    // Saw Properties
    isSaw: boolean = false;
    sawTargetX: number = 0;
    sawTargetY: number = 0;
    hasReachedTarget: boolean = false;
    sawHitTimes: Map<string, number> = new Map();

    // Boomerang Properties
    isBoomerang: boolean = false;
    boomerangState: 'OUT' | 'RETURNING' | 'HOMING' = 'OUT';
    boomerangPath: 'STRAIGHT' | 'CURVE_LEFT' | 'CURVE_RIGHT' = 'STRAIGHT';
    initialX: number = 0;
    initialY: number = 0;
    maxDist: number = 400;
    returnToPlayer: boolean = false;

    // Bezier Return Props
    returnT: number = 0;
    returnStartX: number = 0;
    returnStartY: number = 0;
    controlX: number = 0;
    controlY: number = 0;
    isRefundable: boolean = false;

    // Circular Path Props
    pivotX: number = 0;
    pivotY: number = 0;
    currentAngle: number = 0;
    angularVelocity: number = 0;

    constructor(
        damage: number,
        ownerId: string,
        sourceId: string,
        fireChance: number = 0,
        slowChance: number = 0,
        slowAmount: number = 0.5,
        isGrenade: boolean = false,
        explosionRadius: number = 0,
        fuseTime: number = 0,
        isSaw: boolean = false,
        sawTargetX: number = 0,
        sawTargetY: number = 0
    ) {
        this.damage = damage;
        this.ownerId = ownerId;
        this.sourceId = sourceId;
        this.fireChance = fireChance;
        this.slowChance = slowChance;
        this.slowAmount = slowAmount;
        this.isGrenade = isGrenade;
        this.explosionRadius = explosionRadius;
        this.fuseTimer = fuseTime;
        this.isSaw = isSaw;
        this.sawTargetX = sawTargetX;
        this.sawTargetY = sawTargetY;
    }
}
