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
                // Child Entity Logic (Guns)
                if (childComp) {
                    const parent = this.entityManager.getEntity(childComp.parentId);
                    if (parent) {
                        const pTrans = parent.getComponent<TransformComponent>('transform');
                        if (pTrans) {
                            // Rotate offset based on parent rotation
                            const cos = Math.cos(pTrans.rotation - Math.PI / 2); // Adjust for sprite orientation
                            const sin = Math.sin(pTrans.rotation - Math.PI / 2);

                            // Apply rotation to offset
                            const rotX = childComp.offsetX * cos - childComp.offsetY * sin;
                            const rotY = childComp.offsetX * sin + childComp.offsetY * cos;

                            transform.x = pTrans.x + rotX;
                            transform.y = pTrans.y + rotY;
                            transform.rotation = pTrans.rotation;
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
                        // Stop range logic
                        if (enemyComp.type === 'grunt' && distance < 300) shouldMove = false;
                        if (enemyComp.type === 'sniper' && distance < 700) shouldMove = false;
                        if (enemyComp.type === 'spitter' && distance < 400) shouldMove = false;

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
