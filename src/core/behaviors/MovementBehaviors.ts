import { MovementBehavior, BehaviorContext } from './BehaviorContext';

/**
 * Simple chase - move directly toward player.
 * Used by: tank, grunt (base movement)
 */
export class ChasePlayer implements MovementBehavior {
    update(ctx: BehaviorContext): void {
        const { motion, enemyComp, directionToPlayer } = ctx;
        motion.velocityX = directionToPlayer.x * enemyComp.speed;
        motion.velocityY = directionToPlayer.y * enemyComp.speed;
    }
}

/**
 * Chase with separation - avoids clumping with other enemies.
 * Used by: swarmer
 */
export class ChaseWithSeparation implements MovementBehavior {
    private separationRadius: number;
    private separationForce: number;
    private jitterAmplitude: number;

    constructor(separationRadius = 40, separationForce = 2, jitterAmplitude = 3) {
        this.separationRadius = separationRadius;
        this.separationForce = separationForce;
        this.jitterAmplitude = jitterAmplitude;
    }

    update(ctx: BehaviorContext): void {
        const { enemy, transform, motion, enemyComp, enemies, directionToPlayer, distanceToPlayer } = ctx;

        // Perpendicular for jitter
        const perpX = -directionToPlayer.y;
        const perpY = directionToPlayer.x;

        // Unique jitter per enemy
        const time = Date.now() / 150;
        const phase = enemy.id.charCodeAt(0);
        const wave = Math.sin(time + phase) * this.jitterAmplitude;

        // Separation force
        let sepX = 0;
        let sepY = 0;
        for (const other of enemies) {
            if (other === enemy) continue;
            const otherTransform = other.getComponent<any>('transform');
            if (!otherTransform) continue;

            const dx = transform.x - otherTransform.x;
            const dy = transform.y - otherTransform.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < this.separationRadius && dist > 0) {
                const force = ((this.separationRadius - dist) / this.separationRadius) * this.separationForce;
                sepX += (dx / dist) * force;
                sepY += (dy / dist) * force;
            }
        }

        motion.velocityX = directionToPlayer.x * enemyComp.speed + perpX * wave + sepX;
        motion.velocityY = directionToPlayer.y * enemyComp.speed + perpY * wave + sepY;
    }
}

/**
 * Erratic chase - wavy sine-wave movement.
 * Used by: scout
 */
export class ErraticChase implements MovementBehavior {
    private amplitude: number;
    private frequency: number;

    constructor(amplitude = 2, frequency = 200) {
        this.amplitude = amplitude;
        this.frequency = frequency;
    }

    update(ctx: BehaviorContext): void {
        const { motion, enemyComp, directionToPlayer } = ctx;

        const perpX = -directionToPlayer.y;
        const perpY = directionToPlayer.x;
        const wave = Math.sin(Date.now() / this.frequency) * this.amplitude;

        motion.velocityX = directionToPlayer.x * enemyComp.speed + perpX * wave;
        motion.velocityY = directionToPlayer.y * enemyComp.speed + perpY * wave;
    }
}

/**
 * Maintain distance - keeps preferred distance, retreats if too close.
 * Used by: hydra, sniper, spitter
 */
export class MaintainDistance implements MovementBehavior {
    private desiredDistance: number;
    private retreatThreshold: number;
    private swayEnabled: boolean;

    constructor(desiredDistance = 300, retreatThreshold = 200, swayEnabled = false) {
        this.desiredDistance = desiredDistance;
        this.retreatThreshold = retreatThreshold;
        this.swayEnabled = swayEnabled;
    }

    update(ctx: BehaviorContext): void {
        const { motion, enemyComp, directionToPlayer, distanceToPlayer } = ctx;

        let moveX = 0;
        let moveY = 0;

        if (distanceToPlayer < this.retreatThreshold) {
            // Retreat - faster as player gets closer
            const urgency = 1.0 - (distanceToPlayer / this.retreatThreshold);
            const speedMult = 0.5 + (urgency * 3.5);
            moveX = -directionToPlayer.x * enemyComp.speed * speedMult;
            moveY = -directionToPlayer.y * enemyComp.speed * speedMult;
        } else if (distanceToPlayer > this.desiredDistance + 50) {
            // Approach quickly
            moveX = directionToPlayer.x * enemyComp.speed * 5;
            moveY = directionToPlayer.y * enemyComp.speed * 5;
        }

        // Optional swaying (for hydra)
        if (this.swayEnabled) {
            const perpX = -directionToPlayer.y;
            const perpY = directionToPlayer.x;
            const time = Date.now();
            const sway1 = Math.sin(time / 800) * 4.0;
            const sway2 = Math.sin(time / 2300) * 2.0;
            const totalSway = (sway1 + sway2) * enemyComp.speed;
            moveX += perpX * totalSway;
            moveY += perpY * totalSway;
        }

        motion.velocityX = moveX;
        motion.velocityY = moveY;
    }
}

/**
 * Orbit - circles around player at fixed distance.
 * Used by: boss
 */
export class Orbit implements MovementBehavior {
    private desiredDistance: number;

    constructor(desiredDistance = 300) {
        this.desiredDistance = desiredDistance;
    }

    update(ctx: BehaviorContext): void {
        const { motion, enemyComp, directionToPlayer, distanceToPlayer } = ctx;

        const diff = distanceToPlayer - this.desiredDistance;

        // Rubber-banding catch-up
        let speed = enemyComp.speed;
        if (distanceToPlayer > 800) speed = 15;
        else if (distanceToPlayer > 500) speed = 5;

        // Approach/retreat (P-controller)
        const approachFactor = 0.1;
        let approachSpeed = Math.max(-speed, Math.min(speed, diff * approachFactor));

        // Orbit perpendicular
        const distFactor = Math.max(0, 1 - Math.abs(diff) / 200);
        const orbitSpeed = speed * 0.5 * distFactor;
        const orbitX = -directionToPlayer.y;
        const orbitY = directionToPlayer.x;

        motion.velocityX = directionToPlayer.x * approachSpeed + orbitX * orbitSpeed;
        motion.velocityY = directionToPlayer.y * approachSpeed + orbitY * orbitSpeed;
    }
}

/**
 * Charge and rest - alternates between fast charge and slow movement.
 * Used by: dasher
 */
export class ChargeAndRest implements MovementBehavior {
    private chargeDuration: number;
    private restDuration: number;
    private chargeMultiplier: number;
    private restMultiplier: number;

    constructor(chargeDuration = 2000, restDuration = 2000, chargeMultiplier = 3, restMultiplier = 0.2) {
        this.chargeDuration = chargeDuration;
        this.restDuration = restDuration;
        this.chargeMultiplier = chargeMultiplier;
        this.restMultiplier = restMultiplier;
    }

    update(ctx: BehaviorContext): void {
        const { motion, enemyComp, directionToPlayer } = ctx;

        const cycleDuration = this.chargeDuration + this.restDuration;
        const timeInCycle = Date.now() % cycleDuration;
        const isCharging = timeInCycle < this.chargeDuration;

        const multiplier = isCharging ? this.chargeMultiplier : this.restMultiplier;
        motion.velocityX = directionToPlayer.x * enemyComp.speed * multiplier;
        motion.velocityY = directionToPlayer.y * enemyComp.speed * multiplier;
    }
}

/**
 * Stop movement - stops moving entirely.
 * Used when enemy is within stop range.
 */
export class StopMovement implements MovementBehavior {
    update(ctx: BehaviorContext): void {
        ctx.motion.velocityX = 0;
        ctx.motion.velocityY = 0;
    }
}
