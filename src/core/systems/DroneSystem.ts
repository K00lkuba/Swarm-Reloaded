import { System } from '../ecs/System';
import { Entity } from '../ecs/Entity';
import { DroneComponent } from '../components/DroneComponent';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { XPDropComponent } from '../components/XPDropComponent';
import { ExperienceComponent } from '../components/ExperienceComponent';

export class DroneSystem extends System {
    public update(delta: number): void {
        const drones = this.entityManager.getAllEntities().filter(e => e.hasComponent('drone'));
        const xpDrops = this.entityManager.getAllEntities().filter(e => e.hasComponent('xpDrop'));
        // Assuming single player for now, or find owner
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));

        if (!player) return;

        const pTransform = player.getComponent<TransformComponent>('transform');
        if (!pTransform) return;

        const dt = delta / 60; // Convert to seconds

        for (const drone of drones) {
            const droneComp = drone.getComponent<DroneComponent>('drone');
            const transform = drone.getComponent<TransformComponent>('transform');
            const motion = drone.getComponent<MotionComponent>('motion');

            if (!droneComp || !transform || !motion) continue;

            const distToPlayer = Math.sqrt((transform.x - pTransform.x) ** 2 + (transform.y - pTransform.y) ** 2);

            // State Machine
            switch (droneComp.state) {
                case 'IDLE':
                    // Update orbit angle
                    droneComp.orbitAngle += droneComp.orbitSpeed * dt;

                    // Calculate orbit target position around player
                    const orbitTargetX = pTransform.x + Math.cos(droneComp.orbitAngle) * droneComp.orbitRadius;
                    const orbitTargetY = pTransform.y + Math.sin(droneComp.orbitAngle) * droneComp.orbitRadius;

                    // Smoothly move towards orbit position
                    this.flyTowardsSmoothly(transform, motion, orbitTargetX, orbitTargetY, droneComp.speed, dt);

                    // Check for XP in range
                    let nearestXP: Entity | null = null;
                    let minDist = droneComp.searchRadius;

                    for (const xp of xpDrops) {
                        const xT = xp.getComponent<TransformComponent>('transform');
                        if (!xT) continue;
                        const d = Math.sqrt((transform.x - xT.x) ** 2 + (transform.y - xT.y) ** 2);
                        if (d < minDist) {
                            minDist = d;
                            nearestXP = xp;
                        }
                    }

                    if (nearestXP) {
                        droneComp.state = 'SEEKING';
                        droneComp.targetId = nearestXP.id;
                    }

                    // Check if too far from player
                    if (distToPlayer > droneComp.range) {
                        droneComp.state = 'RETURNING';
                    }
                    break;

                case 'SEEKING':
                    if (distToPlayer > droneComp.range) {
                        droneComp.state = 'RETURNING';
                        droneComp.targetId = null;
                        break;
                    }

                    const target = droneComp.targetId ? this.entityManager.getEntity(droneComp.targetId) : null;
                    if (!target) {
                        droneComp.state = 'IDLE';
                        break;
                    }

                    const tTransform = target.getComponent<TransformComponent>('transform');
                    if (tTransform) {
                        // Move towards XP at slightly faster speed
                        this.flyTowardsSmoothly(transform, motion, tTransform.x, tTransform.y, droneComp.speed * 1.2, dt);

                        // Check Pickup
                        const distToTarget = Math.sqrt((transform.x - tTransform.x) ** 2 + (transform.y - tTransform.y) ** 2);
                        if (distToTarget < 20) {
                            // Collect XP
                            const xpComp = target.getComponent<XPDropComponent>('xpDrop');
                            const playerXP = player.getComponent<ExperienceComponent>('experience');
                            if (xpComp && playerXP) {
                                const leveledUp = playerXP.addXP(xpComp.amount);
                                if (leveledUp) {
                                    const event = new CustomEvent('levelup', { detail: { level: playerXP.level } });
                                    window.dispatchEvent(event);
                                }
                                // Destroy XP
                                this.destroyEntity(target.id);
                                droneComp.targetId = null;
                                droneComp.state = 'IDLE';
                            }
                        }
                    } else {
                        droneComp.state = 'IDLE';
                    }
                    break;

                case 'RETURNING':
                    this.flyTowardsSmoothly(transform, motion, pTransform.x, pTransform.y, droneComp.speed * 1.5, dt);
                    if (distToPlayer < droneComp.orbitRadius + 20) {
                        droneComp.state = 'IDLE';
                    }
                    break;
            }
        }
    }

    /**
     * Smoothly accelerate towards target position with gradual velocity changes
     */
    private flyTowardsSmoothly(t: TransformComponent, m: MotionComponent, targetX: number, targetY: number, speed: number, _dt: number) {
        const dx = targetX - t.x;
        const dy = targetY - t.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 5) {
            // Target velocity
            const targetVX = (dx / dist) * speed;
            const targetVY = (dy / dist) * speed;

            // Smooth interpolation (lerp) towards target velocity
            const smoothing = 0.08; // Lower = smoother, higher = snappier
            m.velocityX += (targetVX - m.velocityX) * smoothing;
            m.velocityY += (targetVY - m.velocityY) * smoothing;
        } else {
            // Very close, slow down
            m.velocityX *= 0.9;
            m.velocityY *= 0.9;
        }
    }

    private destroyEntity(id: string) {
        const entity = this.entityManager.getEntity(id);
        if (entity) {
            // Need to remove sprite from container? 
            // Usually Systems handle this. But here I am modifying state.
            // Ideally should mark for deletion or let CollisionSystem handle it.
            // But CollisionSystem handles Player collision.
            // I'll manually remove sprite if I can access container? 
            // I don't have container reference here.
            // I will use a dirty "remove entity" but SpriteSystem might leak if not careful.
            // Standard way: removeEntity is enough if SpriteSystem listens or updates?
            // SpriteSystem query returns list. If removed from Manager, it won't render.
            // But the PIXI child remains in container! Memory Leak / Visual Ghost!

            // I need access to WorldContainer or a "CleanupSystem".
            // Since most systems don't have container access, they rely on CollisionSystem logic.
            // I should look at `LootSystem` if it exists. Line 30 in main.ts.
            // If `LootSystem` exists, maybe integrate there?

            // For now, I'll allow the ghost for a second or pass worldContainer in constructor.
            // Better: Dispatch an event or use a component 'PendingDestruction'.

            // Actually, I can check if 'sprite' component exists and just try to fetch it if I had container.
            // BUT, `SpriteSystem` usually adds/removes? No, `EntityFactory` adds.
            // Who removes? `CollisionSystem.destroyEntity`.

            // I will cheat: check `SpriteComponent`, get the sprite (it is PIXI object), and remove from parent.
            const spriteComp = entity.getComponent<any>('sprite');
            if (spriteComp && spriteComp.sprite && spriteComp.sprite.parent) {
                spriteComp.sprite.parent.removeChild(spriteComp.sprite);
            }
            this.entityManager.removeEntity(id);
        }
    }
}
