import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { TransformComponent } from '../components/TransformComponent';
import { ColliderComponent } from '../components/ColliderComponent';
import { MotionComponent } from '../components/MotionComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { HealthComponent } from '../components/HealthComponent';
import { BulletComponent } from '../components/BulletComponent';

import { EnemyComponent } from '../components/EnemyComponent';
import { AmmoDropComponent } from '../components/AmmoDropComponent';
import { WeaponComponent } from '../components/WeaponComponent';
import { ExperienceComponent } from '../components/ExperienceComponent';
import { XPDropComponent } from '../components/XPDropComponent';
import { ShieldComponent } from '../components/ShieldComponent';
import { HydraHeadComponent } from '../components/HydraHeadComponent';
import { ChildComponent } from '../components/ChildComponent';
import * as PIXI from 'pixi.js';

export class CollisionSystem extends System {
    private worldContainer: PIXI.Container;

    constructor(entityManager: IEntityManager, worldContainer: PIXI.Container) {
        super(entityManager);
        this.worldContainer = worldContainer;
    }

    public update(_delta: number): void {
        const entities = this.entityManager.getAllEntities();

        const bullets = entities.filter(e => e.hasComponent('bullet'));
        const enemies = entities.filter(e => e.hasComponent('enemy'));
        const players = entities.filter(e => e.hasComponent('playerControl'));
        const ammoDrops = entities.filter(e => e.hasComponent('ammoDrop'));
        const xpDrops = entities.filter(e => e.hasComponent('xpDrop'));

        // Bullet vs Enemy
        for (const bullet of bullets) {
            const bTransform = bullet.getComponent<TransformComponent>('transform');
            const bCollider = bullet.getComponent<ColliderComponent>('collider');
            const bComp = bullet.getComponent<BulletComponent>('bullet');

            if (!bTransform || !bCollider || !bComp) continue;

            // Allow friendly fire
            for (const enemy of enemies) {
                const eTransform = enemy.getComponent<TransformComponent>('transform');
                const eCollider = enemy.getComponent<ColliderComponent>('collider');
                const eHealth = enemy.getComponent<HealthComponent>('health');
                const eComp = enemy.getComponent<EnemyComponent>('enemy');

                if (!eTransform || !eCollider || !eHealth) continue;

                const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
                if (hydraHead && hydraHead.state === 'DORMANT') continue;

                // Prevent self-damage / friendly fire (same entity or parent/child)
                if (bComp.sourceId) {
                    if (bComp.sourceId === enemy.id) continue;

                    const eChild = enemy.getComponent<any>('child'); // Use any to avoid import if not imported, or import ChildComponent
                    if (eChild && eChild.parentId === bComp.sourceId) continue;
                }

                if (this.checkCollision(bTransform, bCollider, eTransform, eCollider)) {
                    eHealth.current -= bComp.damage;
                    this.destroyEntity(bullet.id);

                    if (eHealth.current <= 0) {
                        const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
                        if (hydraHead) {
                            if (hydraHead.state === 'ACTIVE') {
                                hydraHead.state = 'DORMANT';
                                hydraHead.respawnTimer = 0;

                                // Visual feedback
                                const sprite = enemy.getComponent<SpriteComponent>('sprite');
                                if (sprite) sprite.sprite.alpha = 0.2;

                                // Synchronize Respawn: Reset timer for ALL dormant heads of this Hydra
                                const childComp = enemy.getComponent<ChildComponent>('child');
                                if (childComp) {
                                    const parentId = childComp.parentId;
                                    const allEntities = this.entityManager.getAllEntities();
                                    for (const e of allEntities) {
                                        const c = e.getComponent<ChildComponent>('child');
                                        if (c && c.parentId === parentId) {
                                            const h = e.getComponent<HydraHeadComponent>('hydraHead');
                                            if (h && h.state === 'DORMANT') {
                                                h.respawnTimer = 0; // Reset timer
                                            }
                                        }
                                    }
                                }
                            }
                        } else {
                            this.spawnAmmoDrop(eTransform.x, eTransform.y);
                            // Spawn XP based on enemy type
                            let xpAmount = 10; // Default (Grunt)
                            if (eComp) {
                                if (eComp.type === 'swarmer') xpAmount = 5;
                                if (eComp.type === 'tank') xpAmount = 50;
                                if (eComp.type === 'boss') xpAmount = 500;
                                if (eComp.type === 'hydra_head') xpAmount = 100;
                            }
                            this.spawnXPDrop(eTransform.x, eTransform.y, xpAmount);
                            this.destroyEntity(enemy.id);
                        }
                    }
                    break;
                }
            }
        }

        // Enemy vs Player
        for (const player of players) {
            const pTransform = player.getComponent<TransformComponent>('transform');
            const pCollider = player.getComponent<ColliderComponent>('collider');
            const pHealth = player.getComponent<HealthComponent>('health');
            const pShield = player.getComponent<ShieldComponent>('shield');

            if (!pTransform || !pCollider || !pHealth) continue;

            for (const enemy of enemies) {
                const eTransform = enemy.getComponent<TransformComponent>('transform');
                const eCollider = enemy.getComponent<ColliderComponent>('collider');
                const eComp = enemy.getComponent<EnemyComponent>('enemy');

                if (!eTransform || !eCollider || !eComp) continue;

                if (this.checkCollision(pTransform, pCollider, eTransform, eCollider)) {
                    this.applyDamage(player, eComp.damage, pHealth, pShield);
                    this.destroyEntity(enemy.id); // Destroy enemy on impact

                    if (pHealth.current <= 0) {
                        this.triggerGameOver();
                    }
                }
            }

            // Bullet vs Player (Enemy Bullets)
            for (const bullet of bullets) {
                const bComp = bullet.getComponent<BulletComponent>('bullet');
                if (bComp && bComp.ownerId === 'enemy') {
                    const bTransform = bullet.getComponent<TransformComponent>('transform');
                    const bCollider = bullet.getComponent<ColliderComponent>('collider');

                    if (!bTransform || !bCollider) continue;

                    if (this.checkCollision(pTransform, pCollider, bTransform, bCollider)) {
                        this.applyDamage(player, bComp.damage, pHealth, pShield);
                        this.destroyEntity(bullet.id);

                        if (pHealth.current <= 0) {
                            this.triggerGameOver();
                        }
                    }
                }
            }

            // Player vs Ammo Drop
            for (const ammo of ammoDrops) {
                const aTransform = ammo.getComponent<TransformComponent>('transform');
                const aCollider = ammo.getComponent<ColliderComponent>('collider');
                const aComp = ammo.getComponent<AmmoDropComponent>('ammoDrop');

                if (!aTransform || !aCollider || !aComp) continue;

                // Use player's physical collider for actual pickup (so it looks like it hits the ship)
                if (this.checkCollision(pTransform, pCollider, aTransform, aCollider)) {
                    const weapon = player.getComponent<WeaponComponent>('weapon');
                    if (weapon) {
                        weapon.reserveAmmo = Math.min(weapon.reserveAmmo + aComp.amount, weapon.maxReserveAmmo);
                        this.destroyEntity(ammo.id);
                    }
                }
            }

            // Player vs XP Drop
            for (const xp of xpDrops) {
                const xTransform = xp.getComponent<TransformComponent>('transform');
                const xCollider = xp.getComponent<ColliderComponent>('collider');
                const xComp = xp.getComponent<XPDropComponent>('xpDrop');

                if (!xTransform || !xCollider || !xComp) continue;

                // Use player's physical collider for actual pickup (so it looks like it hits the ship)
                if (this.checkCollision(pTransform, pCollider, xTransform, xCollider)) {
                    const xpComp = player.getComponent<ExperienceComponent>('experience');
                    if (xpComp) {
                        const leveledUp = xpComp.addXP(xComp.amount);
                        this.destroyEntity(xp.id);
                        if (leveledUp) {
                            console.log("Level Up! New Level:", xpComp.level);
                            const event = new CustomEvent('levelup', { detail: { level: xpComp.level } });
                            window.dispatchEvent(event);
                        }
                    }
                }
            }
        }

        // Enemy vs Enemy (Separation)
        for (let i = 0; i < enemies.length; i++) {
            for (let j = i + 1; j < enemies.length; j++) {
                const e1 = enemies[i];
                const e2 = enemies[j];

                const t1 = e1.getComponent<TransformComponent>('transform');
                const c1 = e1.getComponent<ColliderComponent>('collider');
                const t2 = e2.getComponent<TransformComponent>('transform');
                const c2 = e2.getComponent<ColliderComponent>('collider');

                if (!t1 || !c1 || !t2 || !c2) continue;

                const dx = t1.x - t2.x;
                const dy = t1.y - t2.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const minDistance = c1.radius + c2.radius;

                if (distance < minDistance && distance > 0) {
                    const overlap = minDistance - distance;
                    const nx = dx / distance;
                    const ny = dy / distance;

                    // Push apart
                    const separationForce = 0.5; // Adjust for stiffness
                    t1.x += nx * overlap * separationForce;
                    t1.y += ny * overlap * separationForce;
                    t2.x -= nx * overlap * separationForce;
                    t2.y -= ny * overlap * separationForce;
                }
            }
        }
    }

    private applyDamage(_entity: any, damage: number, health: HealthComponent, shield?: ShieldComponent): void {
        // Invulnerability check
        if (health.invulnerable) return;

        if (shield && shield.current > 0) {
            shield.lastHitTime = Date.now() / 1000;
            if (shield.current >= damage) {
                shield.current -= damage;
                damage = 0;
            } else {
                damage -= shield.current;
                shield.current = 0;
            }
        }

        if (damage > 0) {
            health.current -= damage;
        }
    }

    private spawnAmmoDrop(x: number, y: number): void {
        if (Math.random() > 0.05) return; // 5% chance

        const drop = this.entityManager.createEntity();
        drop.addComponent(new TransformComponent(x, y));
        drop.addComponent(new MotionComponent(0, 0.9, 500)); // Friction 0.9, MaxSpeed 500
        drop.addComponent(new AmmoDropComponent(10)); // Give 10 ammo
        drop.addComponent(new ColliderComponent(10, 'player')); // Tag doesn't matter much here, but consistent

        // Graphics
        const graphics = new PIXI.Graphics();
        graphics.rect(-5, -5, 10, 10);
        graphics.fill(0x00ff00); // Green
        this.worldContainer.addChild(graphics);
        drop.addComponent(new SpriteComponent(graphics));
    }

    private spawnXPDrop(x: number, y: number, amount: number): void {
        const drop = this.entityManager.createEntity();
        drop.addComponent(new TransformComponent(x, y));
        drop.addComponent(new MotionComponent(0, 0.9, 500)); // Friction 0.9, MaxSpeed 500
        drop.addComponent(new XPDropComponent(amount));
        drop.addComponent(new ColliderComponent(8, 'player')); // Small radius

        // Graphics
        const graphics = new PIXI.Graphics();
        graphics.circle(0, 0, 5);
        graphics.fill(0x0000ff); // Blue XP Orb
        this.worldContainer.addChild(graphics);
        drop.addComponent(new SpriteComponent(graphics));
    }

    private triggerGameOver(): void {
        const gameOverScreen = document.getElementById('game-over-screen');
        if (gameOverScreen) {
            gameOverScreen.style.display = 'flex';
        }
    }

    private checkCollision(t1: TransformComponent, c1: ColliderComponent, t2: TransformComponent, c2: ColliderComponent): boolean {
        const dx = t1.x - t2.x;
        const dy = t1.y - t2.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance < (c1.radius + c2.radius);
    }

    private destroyEntity(entityId: string): void {
        const entity = this.entityManager.getEntity(entityId);
        if (entity) {
            const spriteComp = entity.getComponent<SpriteComponent>('sprite');
            if (spriteComp && spriteComp.sprite.parent) {
                spriteComp.sprite.parent.removeChild(spriteComp.sprite);
            }
            this.entityManager.removeEntity(entityId);
        }
    }
}
