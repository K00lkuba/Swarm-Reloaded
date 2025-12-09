import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { WeaponComponent } from '../components/WeaponComponent';
import { ChildComponent } from '../components/ChildComponent';
import { EntityFactory } from '../EntityFactory';
import { HydraHeadComponent } from '../components/HydraHeadComponent';
import { GameConfig } from '../GameConfig';
import { HealthComponent } from '../components/HealthComponent';
import { StunComponent } from '../components/StunComponent';

export class EnemySystem extends System {
    private entityFactory: EntityFactory;

    constructor(entityManager: IEntityManager, entityFactory: EntityFactory) {
        super(entityManager);
        this.entityFactory = entityFactory;
    }

    public update(delta: number): void {
        // --- Accelerating Bullets Logic ---
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;

        const playerTransform = player.getComponent<TransformComponent>('transform');
        if (!playerTransform) return;

        const enemies = this.entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));

        for (const enemy of enemies) {
            const transform = enemy.getComponent<TransformComponent>('transform');
            const motion = enemy.getComponent<MotionComponent>('motion');
            const enemyComp = enemy.getComponent<EnemyComponent>('enemy');
            const weapon = enemy.getComponent<WeaponComponent>('weapon');
            const childComp = enemy.getComponent<ChildComponent>('child');

            // --- Stun Logic ---
            const stun = enemy.getComponent<StunComponent>('stun');
            if (stun) {
                stun.elapsed += delta / 60;
                if (stun.elapsed >= stun.duration) {
                    enemy.removeComponent('stun');
                } else {
                    // Stunned enemies: stop movement and skip to next enemy
                    if (motion) {
                        motion.velocityX = 0;
                        motion.velocityY = 0;
                    }
                    continue; // Skip movement and shooting logic
                }
            }

            // --- Hydra Logic ---
            const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
            if (hydraHead) {
                if (hydraHead.state === 'DORMANT') {
                    hydraHead.respawnTimer += delta / 60;
                    if (hydraHead.respawnTimer >= GameConfig.Enemies.Hydra.RespawnTime) {
                        // Respawn
                        hydraHead.state = 'ACTIVE';
                        hydraHead.respawnTimer = 0;
                        const health = enemy.getComponent<HealthComponent>('health');
                        if (health) health.current = health.max;

                        const sprite = enemy.getComponent<SpriteComponent>('sprite');
                        if (sprite) sprite.sprite.alpha = 1.0;
                    }
                    continue; // Skip other logic if dormant
                } else {
                    // Regen
                    hydraHead.regenTimer += delta / 60;
                    if (hydraHead.regenTimer >= 1.0) {
                        hydraHead.regenTimer = 0;
                        const health = enemy.getComponent<HealthComponent>('health');
                        if (health && health.current < health.max) {
                            health.current = Math.min(health.max, health.current + GameConfig.Enemies.Hydra.RegenRate);
                        }
                    }
                }
            }

            // --- Hydra Body Death Check ---
            if (enemyComp && enemyComp.type === 'hydra') {
                let allHeadsDormant = true;
                const allEntities = this.entityManager.getAllEntities();
                let headCount = 0;
                for (const e of allEntities) {
                    const child = e.getComponent<ChildComponent>('child');
                    if (child && child.parentId === enemy.id) {
                        const head = e.getComponent<HydraHeadComponent>('hydraHead');
                        if (head) {
                            headCount++;
                            if (head.state === 'ACTIVE') {
                                allHeadsDormant = false;
                                break;
                            }
                        }
                    }
                }

                if (allHeadsDormant && headCount > 0) {
                    // Kill Body and All Heads
                    this.entityManager.removeEntity(enemy.id); // Remove body
                    for (const e of allEntities) {
                        const child = e.getComponent<ChildComponent>('child');
                        if (child && child.parentId === enemy.id) {
                            this.entityManager.removeEntity(e.id);
                        }
                    }
                    continue;
                }
            }

            if (transform && enemyComp) {
                // Child Entity Logic (Guns and Hydra Heads)
                if (childComp) {
                    const parent = this.entityManager.getEntity(childComp.parentId);
                    if (parent) {
                        const pTrans = parent.getComponent<TransformComponent>('transform');
                        if (pTrans) {
                            // Check if this is a Hydra head
                            const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');

                            if (hydraHead) {
                                // Hydra heads: stay in a LINE PERPENDICULAR to facing direction
                                // offsetX = horizontal spread (perpendicular to movement)
                                // offsetY = distance in front of body (toward player)
                                const angle = pTrans.rotation;

                                // Forward direction (toward player)
                                const forwardX = Math.cos(angle - Math.PI / 2);
                                const forwardY = Math.sin(angle - Math.PI / 2);

                                // Right direction (perpendicular)
                                const rightX = Math.cos(angle);
                                const rightY = Math.sin(angle);

                                // Position: forward by offsetY, spread by offsetX perpendicular
                                transform.x = pTrans.x + forwardX * childComp.offsetY + rightX * childComp.offsetX;
                                transform.y = pTrans.y + forwardY * childComp.offsetY + rightY * childComp.offsetX;
                                transform.rotation = pTrans.rotation;
                            } else {
                                // Regular child: rotate offset with parent
                                const cos = Math.cos(pTrans.rotation - Math.PI / 2);
                                const sin = Math.sin(pTrans.rotation - Math.PI / 2);
                                const rotX = childComp.offsetX * cos - childComp.offsetY * sin;
                                const rotY = childComp.offsetX * sin + childComp.offsetY * cos;
                                transform.x = pTrans.x + rotX;
                                transform.y = pTrans.y + rotY;
                                transform.rotation = pTrans.rotation;
                            }
                        }
                    } else {
                        // Parent dead, destroy child
                        this.entityManager.removeEntity(enemy.id);
                        if (enemy.hasComponent('sprite')) {
                            const spriteComp = enemy.getComponent<SpriteComponent>('sprite');
                            if (spriteComp) {
                                const sprite = spriteComp.sprite;
                                if (sprite.parent) sprite.parent.removeChild(sprite);
                            }
                        }
                        continue;
                    }
                } else if (motion) {
                    // Normal Movement Logic
                    // Move towards player
                    const dx = playerTransform.x - transform.x;
                    const dy = playerTransform.y - transform.y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance > 0) {
                        let shouldMove = true;
                        // Stop range logic (Hydra handles its own distance in movement block)
                        if (enemyComp.type === 'grunt' && distance < 300) shouldMove = false;
                        if (enemyComp.type === 'sniper' && distance < 700) shouldMove = false;
                        if (enemyComp.type === 'spitter' && distance < 400) shouldMove = false;
                        // Hydra always moves - it handles retreat/approach in its own movement block

                        if (shouldMove) {
                            if (enemyComp.type === 'scout') {
                                // Erratic movement
                                const time = Date.now() / 200; // Time factor
                                const perpX = -dy / distance;
                                const perpY = dx / distance;
                                const wave = Math.sin(time) * 2; // Amplitude

                                motion.velocityX = (dx / distance) * enemyComp.speed + perpX * wave;
                                motion.velocityY = (dy / distance) * enemyComp.speed + perpY * wave;
                            } else if (enemyComp.type === 'swarmer') {
                                // Swarmer Logic: Erratic + Separation
                                const time = Date.now() / 150; // Faster jitter
                                const perpX = -dy / distance;
                                const perpY = dx / distance;
                                const wave = Math.sin(time + enemy.id.charCodeAt(0)) * 3; // Unique phase per enemy

                                // Separation Force
                                let sepX = 0;
                                let sepY = 0;
                                for (const other of enemies) {
                                    if (other === enemy) continue;
                                    const otherTransform = other.getComponent<TransformComponent>('transform');
                                    if (!otherTransform) continue;

                                    const odx = transform.x - otherTransform.x;
                                    const ody = transform.y - otherTransform.y;
                                    const odist = Math.sqrt(odx * odx + ody * ody);

                                    if (odist < 40 && odist > 0) { // Separation radius
                                        const force = (40 - odist) / 40; // Stronger when closer
                                        sepX += (odx / odist) * force * 2;
                                        sepY += (ody / odist) * force * 2;
                                    }
                                }

                                motion.velocityX = (dx / distance) * enemyComp.speed + perpX * wave + sepX;
                                motion.velocityY = (dy / distance) * enemyComp.speed + perpY * wave + sepY;
                            } else if (enemyComp.type === 'dasher') {
                                // Dasher: Move fast, then pause? Or just fast charge?
                                // Let's make it charge periodically
                                const time = Date.now();
                                if (Math.floor(time / 2000) % 2 === 0) {
                                    // Charge!
                                    motion.velocityX = (dx / distance) * enemyComp.speed * 3;
                                    motion.velocityY = (dy / distance) * enemyComp.speed * 3;
                                } else {
                                    // Rest
                                    motion.velocityX = (dx / distance) * enemyComp.speed * 0.2;
                                    motion.velocityY = (dy / distance) * enemyComp.speed * 0.2;
                                }
                            } else if (enemyComp.type === 'hydra') {
                                // Hydra: Maintains distance, retreats if player gets too close
                                const desiredDist = 230; // Preferred distance from player
                                const retreatThreshold = 170; // Start retreating below this

                                const time = Date.now();
                                const perpX = -dy / distance;
                                const perpY = dx / distance;

                                // Complex swaying: Fast primary sway + slow secondary drift
                                const sway1 = Math.sin(time / 800) * 4.0;  // Fast, wide sway
                                const sway2 = Math.sin(time / 2300) * 2.0; // Slow, varying offset
                                const totalSway = (sway1 + sway2) * enemyComp.speed; // Scale with speed

                                let moveX = 0;
                                let moveY = 0;

                                if (distance < retreatThreshold) {
                                    // Smooth retreat: Faster as you get closer to avoid sputtering
                                    // Scale from 0.5x (at threshold) to 4.0x (at 0 distance)
                                    const urgency = 1.0 - (distance / retreatThreshold);
                                    const speedMult = 0.5 + (urgency * 3.5);

                                    moveX = -(dx / distance) * enemyComp.speed * speedMult;
                                    moveY = -(dy / distance) * enemyComp.speed * speedMult;
                                } else if (distance > desiredDist + 50) {
                                    // Too far - approach quickly
                                    moveX = (dx / distance) * enemyComp.speed * 5;
                                    moveY = (dy / distance) * enemyComp.speed * 5;
                                }

                                // Apply movement + significant strafing
                                motion.velocityX = moveX + perpX * totalSway;
                                motion.velocityY = moveY + perpY * totalSway;
                            } else if (enemyComp.type === 'boss') {
                                // Boss Encircling Logic
                                const desiredDist = 300;
                                const diff = distance - desiredDist;

                                // Rubber-banding / Catch-up
                                let speed = enemyComp.speed;
                                if (distance > 800) {
                                    speed = 15; // Faster than player (10) to catch up
                                } else if (distance > 500) {
                                    speed = 5; // Moderate catch up
                                }

                                // Approach/Retreat speed (P-controller)
                                const approachFactor = 0.1; // Tighter control
                                let approachSpeed = diff * approachFactor;
                                // Clamp approach speed
                                approachSpeed = Math.max(-speed, Math.min(speed, approachSpeed));

                                // Orbit speed
                                // Reduce orbit speed when far away to prioritize approach
                                const distFactor = Math.max(0, 1 - Math.abs(diff) / 200);
                                const orbitSpeed = speed * 0.5 * distFactor;
                                const orbitX = -dy / distance;
                                const orbitY = dx / distance;

                                motion.velocityX = (dx / distance) * approachSpeed + orbitX * orbitSpeed;
                                motion.velocityY = (dy / distance) * approachSpeed + orbitY * orbitSpeed;
                            } else {
                                motion.velocityX = (dx / distance) * enemyComp.speed;
                                motion.velocityY = (dy / distance) * enemyComp.speed;
                            }
                        } else {
                            motion.velocityX = 0;
                            motion.velocityY = 0;
                        }

                        // Rotate to face player
                        transform.rotation = Math.atan2(dy, dx) + Math.PI / 2;
                    }
                }

                // Shooting Logic
                let dx = playerTransform.x - transform.x;
                let dy = playerTransform.y - transform.y;
                let distance = Math.sqrt(dx * dx + dy * dy);

                if (weapon && distance > 0) {
                    weapon.lastFired += delta * 16.66; // Approx ms per frame at 60fps

                    let range = 500;
                    if (enemyComp.type === 'tank') range = 1600;
                    if (enemyComp.type === 'boss') range = 800;
                    if (enemyComp.type === 'boss_gun') range = 1000;
                    if (enemyComp.type === 'sniper') range = 1200;
                    if (enemyComp.type === 'spitter') range = 600;
                    if (enemyComp.type === 'hydra_head') range = 800;

                    // Burst Logic
                    if (weapon.isBursting) {
                        weapon.burstTimer += delta * 16.66;
                        if (weapon.burstTimer >= weapon.burstInterval) {
                            // Determine projectile radius based on enemy type
                            let radius = 5;
                            if (enemyComp.type === 'boss_gun') radius = 8;
                            if (enemyComp.type === 'hydra_head') radius = 6;

                            // Resolve sourceId (use parent if child)
                            let sourceId = enemy.id;
                            if (childComp) sourceId = childComp.parentId;

                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, 0, sourceId);
                            weapon.shotsInBurst++;
                            weapon.burstTimer = 0;

                            if (weapon.shotsInBurst >= weapon.burstCount) {
                                weapon.isBursting = false;
                                weapon.shotsInBurst = 0;
                                weapon.lastFired = 0;
                            }
                        }
                    } else if (weapon.lastFired >= weapon.cooldown && distance < range) { // Shoot if in range
                        // Determine projectile radius based on enemy type
                        let radius = 5;
                        if (enemyComp.type === 'tank') radius = 15;
                        if (enemyComp.type === 'boss') radius = 10;
                        if (enemyComp.type === 'boss_gun') radius = 8;
                        if (enemyComp.type === 'sniper') radius = 4;
                        if (enemyComp.type === 'spitter') radius = 6;
                        if (enemyComp.type === 'hydra_head') radius = 6;

                        // Resolve sourceId (use parent if child)
                        let sourceId = enemy.id;
                        if (childComp) sourceId = childComp.parentId;

                        if (enemyComp.type === 'spitter') {
                            // Spitter shoots 3 bullets in a spread
                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, -0.2, sourceId);
                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, 0, sourceId);
                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, 0.2, sourceId);
                            weapon.lastFired = 0;
                        } else if (weapon.burstCount > 1) {
                            // Start Burst
                            weapon.isBursting = true;
                            weapon.shotsInBurst = 0;
                            // Fire first shot immediately
                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, 0, sourceId);
                            weapon.shotsInBurst++;
                            weapon.burstTimer = 0;
                        } else {
                            this.entityFactory.createBullet(transform, weapon, dx, dy, radius, 0, sourceId);
                            weapon.lastFired = 0;
                        }
                    }
                }
            }
        }
    }
}
