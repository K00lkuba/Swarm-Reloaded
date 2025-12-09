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
import { BehaviorContext } from '../behaviors/BehaviorContext';
import { getEnemyBehavior } from '../behaviors/EnemyBehaviorRegistry';

export class EnemySystem extends System {
    private entityFactory: EntityFactory;

    constructor(entityManager: IEntityManager, entityFactory: EntityFactory) {
        super(entityManager);
        this.entityFactory = entityFactory;
    }

    public update(delta: number): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;

        const playerTransform = player.getComponent<TransformComponent>('transform');
        const playerMotion = player.getComponent<MotionComponent>('motion');
        if (!playerTransform || !playerMotion) return;

        const enemies = this.entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));

        for (const enemy of enemies) {
            const transform = enemy.getComponent<TransformComponent>('transform');
            const motion = enemy.getComponent<MotionComponent>('motion');
            const enemyComp = enemy.getComponent<EnemyComponent>('enemy');
            const weapon = enemy.getComponent<WeaponComponent>('weapon');
            const childComp = enemy.getComponent<ChildComponent>('child');

            if (!transform || !enemyComp) continue;

            // --- Stun Logic ---
            const stun = enemy.getComponent<StunComponent>('stun');
            if (stun) {
                stun.elapsed += delta / 60;
                if (stun.elapsed >= stun.duration) {
                    enemy.removeComponent('stun');
                } else {
                    if (motion) {
                        motion.velocityX = 0;
                        motion.velocityY = 0;
                    }
                    continue;
                }
            }

            // --- Hydra Head Dormant/Regen Logic ---
            const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
            if (hydraHead) {
                if (hydraHead.state === 'DORMANT') {
                    hydraHead.respawnTimer += delta / 60;
                    if (hydraHead.respawnTimer >= GameConfig.Enemies.Hydra.RespawnTime) {
                        hydraHead.state = 'ACTIVE';
                        hydraHead.respawnTimer = 0;
                        const health = enemy.getComponent<HealthComponent>('health');
                        if (health) health.current = health.max;
                        const sprite = enemy.getComponent<SpriteComponent>('sprite');
                        if (sprite) sprite.sprite.alpha = 1.0;
                    }
                    continue;
                } else {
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
            if (enemyComp.type === 'hydra') {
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
                    this.entityManager.removeEntity(enemy.id);
                    for (const e of allEntities) {
                        const child = e.getComponent<ChildComponent>('child');
                        if (child && child.parentId === enemy.id) {
                            this.entityManager.removeEntity(e.id);
                        }
                    }
                    continue;
                }
            }

            // --- Child Entity Position Update (Boss guns, Hydra heads) ---
            if (childComp) {
                const parent = this.entityManager.getEntity(childComp.parentId);
                if (parent) {
                    const pTrans = parent.getComponent<TransformComponent>('transform');
                    if (pTrans) {
                        if (hydraHead) {
                            // Hydra heads: line perpendicular to facing
                            const angle = pTrans.rotation;
                            const forwardX = Math.cos(angle - Math.PI / 2);
                            const forwardY = Math.sin(angle - Math.PI / 2);
                            const rightX = Math.cos(angle);
                            const rightY = Math.sin(angle);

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
            }

            // --- Get Behavior Config ---
            const behaviorConfig = getEnemyBehavior(enemyComp.type);

            // Compute common values
            const dx = playerTransform.x - transform.x;
            const dy = playerTransform.y - transform.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const dirX = distance > 0 ? dx / distance : 0;
            const dirY = distance > 0 ? dy / distance : 0;

            // --- Movement ---
            if (motion && !childComp && behaviorConfig) {
                const stopRange = behaviorConfig.stopRange || 0;

                if (distance > stopRange || stopRange === 0) {
                    // Build context for behavior
                    const ctx: BehaviorContext = {
                        enemy,
                        player,
                        playerTransform,
                        playerMotion,
                        transform,
                        motion,
                        enemyComp,
                        weapon,
                        delta,
                        enemies,
                        entityFactory: this.entityFactory,
                        entityManager: this.entityManager,
                        distanceToPlayer: distance,
                        directionToPlayer: { x: dirX, y: dirY },
                    };

                    behaviorConfig.movement.update(ctx);
                } else {
                    motion.velocityX = 0;
                    motion.velocityY = 0;
                }

                // Rotate to face player
                if (distance > 0) {
                    transform.rotation = Math.atan2(dy, dx) + Math.PI / 2;
                }
            }

            // --- Shooting ---
            if (weapon && behaviorConfig?.shooting) {
                const ctx: BehaviorContext = {
                    enemy,
                    player,
                    playerTransform,
                    playerMotion,
                    transform,
                    motion: motion || new MotionComponent(),
                    enemyComp,
                    weapon,
                    delta,
                    enemies,
                    entityFactory: this.entityFactory,
                    entityManager: this.entityManager,
                    distanceToPlayer: distance,
                    directionToPlayer: { x: dirX, y: dirY },
                };

                // Attach range/radius config to context for behaviors to use
                (ctx as any).fireRange = behaviorConfig.fireRange;
                (ctx as any).projectileRadius = behaviorConfig.projectileRadius;

                behaviorConfig.shooting.update(ctx);
            }
        }
    }
}
