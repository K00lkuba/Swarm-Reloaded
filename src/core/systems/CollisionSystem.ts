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
import { BurningComponent } from '../components/BurningComponent';
import { SlowComponent } from '../components/SlowComponent';
import { StunComponent } from '../components/StunComponent';
import * as PIXI from 'pixi.js';
import { SoundManager } from '../SoundManager';
import { Entity } from '../ecs/Entity';

export class CollisionSystem extends System {
    private worldContainer: PIXI.Container;
    private soundManager: SoundManager;
    private contactDamageTimer: number = 0;
    private readonly CONTACT_DAMAGE_INTERVAL = 0.1; // Damage every 0.1 seconds
    private readonly CONTACT_DAMAGE = 1;

    constructor(entityManager: IEntityManager, worldContainer: PIXI.Container, soundManager: SoundManager) {
        super(entityManager);
        this.worldContainer = worldContainer;
        this.soundManager = soundManager;
    }

    public update(delta: number): void {
        // Update contact damage timer
        this.contactDamageTimer += delta / 60; // Convert to seconds
        const canDealContactDamage = this.contactDamageTimer >= this.CONTACT_DAMAGE_INTERVAL;
        if (canDealContactDamage) {
            this.contactDamageTimer = 0;
        }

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

            // Fuse Logic for Grenades
            if (bComp.isGrenade) {
                bComp.fuseTimer -= delta / 60;
                if (bComp.fuseTimer <= 0) {
                    this.explode(bullet, bTransform, bComp);
                    continue; // Bullet destroyed
                }
            }

            // Allow friendly fire
            for (const enemy of enemies) {
                const eTransform = enemy.getComponent<TransformComponent>('transform');
                const eCollider = enemy.getComponent<ColliderComponent>('collider');
                const eHealth = enemy.getComponent<HealthComponent>('health');
                const eComp = enemy.getComponent<EnemyComponent>('enemy');

                if (!eTransform || !eCollider || !eHealth) continue;

                // Check Collision
                if (this.checkCollision(bTransform, bCollider, eTransform, eCollider)) {

                    const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
                    if (hydraHead && hydraHead.state === 'DORMANT') continue;

                    // Prevent self-damage / friendly fire (same entity or parent/child)
                    if (bComp.sourceId) {
                        if (bComp.sourceId === enemy.id) continue;

                        const eChild = enemy.getComponent<any>('child'); // Use any to avoid import if not imported, or import ChildComponent
                        if (eChild && eChild.parentId === bComp.sourceId) continue;
                    }

                    // Saw Logic
                    if (bComp.isSaw) {
                        const now = Date.now();
                        const lastHit = bComp.sawHitTimes.get(enemy.id) || 0;
                        const SAW_HIT_COOLDOWN = 100; // 100ms

                        if (now - lastHit >= SAW_HIT_COOLDOWN) {
                            eHealth.current -= bComp.damage;
                            bComp.sawHitTimes.set(enemy.id, now);

                            // Visual feedback
                            const sprite = enemy.getComponent<SpriteComponent>('sprite');
                            if (sprite) {
                                sprite.sprite.tint = 0xff0000;
                                setTimeout(() => {
                                    if (sprite && sprite.sprite) sprite.sprite.tint = 0xffffff;
                                }, 50);
                            }
                        }
                        // Saw does NOT destroy on impact
                    }
                    // Boomerang Logic (Pass-through + Damage)
                    else if (bComp.isBoomerang) {
                        const now = Date.now();
                        const lastHit = bComp.sawHitTimes.get(enemy.id) || 0;
                        const BOOMERANG_HIT_COOLDOWN = 200; // Avoid shotgunning same enemy instantly

                        if (now - lastHit >= BOOMERANG_HIT_COOLDOWN) {
                            eHealth.current -= bComp.damage;
                            bComp.sawHitTimes.set(enemy.id, now);

                            // Visual feedback
                            const sprite = enemy.getComponent<SpriteComponent>('sprite');
                            if (sprite) {
                                sprite.sprite.tint = 0x00FFFF; // Cyan hit
                                setTimeout(() => {
                                    if (sprite && sprite.sprite) sprite.sprite.tint = 0xffffff;
                                }, 50);
                            }
                        }
                        // Boomerang does NOT destroy on impact
                    }

                    // Grenade Logic (Impact)
                    else if (bComp.isGrenade) {
                        this.explode(bullet, bTransform, bComp);
                        // explode destroys bullet
                    }
                    // Standard Bullet Logic
                    else {
                        // Apply special effects
                        if (bComp.fireChance && Math.random() < bComp.fireChance) {
                            if (!enemy.hasComponent('burning')) {
                                enemy.addComponent(new BurningComponent(3, 4)); // 3 DPS for 4 seconds
                            }
                        }
                        if (bComp.slowChance && Math.random() < bComp.slowChance) {
                            if (!enemy.hasComponent('slow')) {
                                enemy.addComponent(new SlowComponent(bComp.slowAmount || 0.5, 3)); // 50% slow for 3 seconds
                            }
                        }

                        // Deal Damage
                        eHealth.current -= bComp.damage;

                        this.destroyEntity(bullet.id);
                    }

                    // Check Death
                    if (eHealth.current <= 0) {
                        const hydraHead = enemy.getComponent<HydraHeadComponent>('hydraHead');
                        if (hydraHead) {
                            if (hydraHead.state === 'ACTIVE') {
                                hydraHead.state = 'DORMANT';
                                hydraHead.respawnTimer = 0;

                                // Visual feedback
                                const sprite = enemy.getComponent<SpriteComponent>('sprite');
                                if (sprite) sprite.sprite.alpha = 0.2;

                                // Get all sibling heads
                                const childComp = enemy.getComponent<ChildComponent>('child');
                                if (childComp) {
                                    const parentId = childComp.parentId;
                                    const allEntities = this.entityManager.getAllEntities();

                                    // Count heads and reset ALL dormant timers
                                    let headCount = 0;
                                    let dormantCount = 0;
                                    const headEntities: Entity[] = [];

                                    for (const e of allEntities) {
                                        const c = e.getComponent<ChildComponent>('child');
                                        if (c && c.parentId === parentId) {
                                            const h = e.getComponent<HydraHeadComponent>('hydraHead');
                                            if (h) {
                                                headCount++;
                                                headEntities.push(e);
                                                if (h.state === 'DORMANT') {
                                                    dormantCount++;
                                                    // Reset timer for ALL dormant heads (sync respawn)
                                                    h.respawnTimer = 0;
                                                }
                                            }
                                        }
                                    }

                                    // If all heads are dormant, destroy entire Hydra
                                    if (headCount > 0 && dormantCount === headCount) {
                                        // Destroy all heads
                                        for (const headEntity of headEntities) {
                                            const headSprite = headEntity.getComponent<SpriteComponent>('sprite');
                                            if (headSprite && headSprite.sprite.parent) {
                                                headSprite.sprite.parent.removeChild(headSprite.sprite);
                                            }
                                            this.entityManager.removeEntity(headEntity.id);
                                        }

                                        // Destroy anchor
                                        const anchor = this.entityManager.getEntity(parentId);
                                        if (anchor) {
                                            this.entityManager.removeEntity(anchor.id);
                                        }

                                        // Spawn big XP reward
                                        this.spawnXPDrop(eTransform.x, eTransform.y, 500);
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
                    if (!bComp.isSaw) break; // Bullet destroyed, stop checking enemies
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
                const eHealth = enemy.getComponent<HealthComponent>('health');
                const eMotion = enemy.getComponent<MotionComponent>('motion');

                if (!eTransform || !eCollider || !eComp) continue;

                if (this.checkCollision(pTransform, pCollider, eTransform, eCollider)) {
                    // Smooth separation push - push both apart
                    const dx = pTransform.x - eTransform.x;
                    const dy = pTransform.y - eTransform.y;
                    const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                    const overlap = (pCollider.radius + eCollider.radius) - dist;

                    if (overlap > 0) {
                        const pushX = (dx / dist) * overlap * 0.5;
                        const pushY = (dy / dist) * overlap * 0.5;

                        // Push player away
                        pTransform.x += pushX;
                        pTransform.y += pushY;

                        // Push enemy away (if it can move)
                        if (eMotion) {
                            eTransform.x -= pushX;
                            eTransform.y -= pushY;
                        }
                    }

                    // Contact damage: both take damage every 0.1 seconds
                    if (canDealContactDamage) {
                        this.applyDamage(player, this.CONTACT_DAMAGE, pHealth, pShield, true); // isCollisionDamage = true

                        // Damage enemy if it has health
                        if (eHealth) {
                            eHealth.current -= this.CONTACT_DAMAGE;
                            if (eHealth.current <= 0) {
                                this.destroyEntity(enemy.id);
                            }
                        }
                    }

                    if (pHealth.current <= 0) {
                        this.triggerGameOver();
                    }
                }
            }

            // Bullet vs Player (Enemy Bullets OR Returning Saw)
            for (const bullet of bullets) {
                const bComp = bullet.getComponent<BulletComponent>('bullet');
                if (!bComp) continue;

                const bTransform = bullet.getComponent<TransformComponent>('transform');
                const bCollider = bullet.getComponent<ColliderComponent>('collider');
                if (!bTransform || !bCollider) continue;

                // Handle Returning Saw (Player Bullet)
                if ((bComp.isSaw || bComp.isBoomerang) && bComp.ownerId === player.id) {

                    const weapon = player.getComponent<WeaponComponent>('weapon');

                    // Saw Return Logic
                    if (bComp.isSaw && weapon && weapon.sawState === 'RETURNING') {
                        if (this.checkCollision(pTransform, pCollider, bTransform, bCollider)) {
                            // Catch the Saw!
                            this.destroyEntity(bullet.id);
                            weapon.sawState = 'READY';
                            weapon.ammo = weapon.maxAmmo; // Refund ammo
                            weapon.activeSawId = null;
                            this.soundManager.playReloadSound();
                            console.log("Saw Caught!");
                        }
                    }

                    // Boomerang Return Logic
                    if (bComp.isBoomerang && (bComp.boomerangState === 'RETURNING' || bComp.boomerangState === 'HOMING')) {
                        if (this.checkCollision(pTransform, pCollider, bTransform, bCollider)) {
                            // Catch the Boomerang!
                            this.destroyEntity(bullet.id);

                            if (weapon) {
                                // Only the refundable (primary) boomerang closes the volley transaction
                                if (bComp.isRefundable) {
                                    // Decrement active volley count
                                    weapon.activeVolleys = Math.max(0, weapon.activeVolleys - 1);

                                    // Refund ammo
                                    weapon.ammo = Math.min(weapon.ammo + 1, weapon.maxAmmo);
                                    this.soundManager.playReloadSound();
                                    console.log("Boomerang Caught! Ammo Refunded. Volley Closed.");
                                } else {
                                    console.log("Bonus Boomerang Caught.");
                                }
                            }
                        }
                        // Skip damage check for own saw/boomerang
                        continue;
                    }
                }

                // Enemy Bullet vs Player - THIS WAS INCORRECTLY NESTED BEFORE!
                if (bComp.ownerId === 'enemy') {
                    if (this.checkCollision(pTransform, pCollider, bTransform, bCollider)) {
                        this.applyDamage(player, bComp.damage, pHealth, pShield, false); // Projectile damage

                        // Apply special effects from enemy projectiles
                        if (bComp.fireChance && Math.random() < bComp.fireChance) {
                            if (!player.hasComponent('burning')) {
                                player.addComponent(new BurningComponent(5, 4)); // 5 dps for 4 seconds
                            }
                        }
                        if (bComp.slowChance && Math.random() < bComp.slowChance) {
                            if (!player.hasComponent('slow')) {
                                player.addComponent(new SlowComponent(bComp.slowAmount || 0.5, 3)); // 50% slow for 3 seconds
                            }
                        }

                        this.destroyEntity(bullet.id);

                        if (pHealth.current <= 0) {
                            this.triggerGameOver();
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
    }

    private applyDamage(entity: Entity, damage: number, health: HealthComponent, shield?: ShieldComponent, isCollisionDamage: boolean = false): void {
        // Invulnerability check
        if (health.invulnerable) return;

        // Hull Plating Branch A: Reinforced - Collision damage reduction
        if (isCollisionDamage && health.collisionDamageReduction > 0) {
            damage = damage * (1 - health.collisionDamageReduction);
        }

        // Play damage sound
        this.soundManager.playDamageSound();

        // Track if shield broke this hit (for EMP)
        let shieldBrokeThisHit = false;

        if (shield && shield.current > 0) {
            shield.lastHitTime = Date.now() / 1000;

            // Shield Gen Branch B: Protection - Shield damage reduction
            if (shield.damageReduction > 0) {
                damage = damage * (1 - shield.damageReduction);
            }

            if (shield.current >= damage) {
                shield.current -= damage;
                damage = 0;
            } else {
                damage -= shield.current;
                shield.current = 0;
                shieldBrokeThisHit = true;
            }
        }

        // Shield Gen Branch C: EMP - Stun wave on shield break
        if (shieldBrokeThisHit && shield && shield.empOnBreak) {
            this.triggerEMPWave(entity, shield.empRadius, shield.empStunDuration);
        }

        if (damage > 0) {
            health.current -= damage;

            // Hull Plating Branch C: Reactive Armor - Explode when taking damage
            if (health.reactiveArmor && health.reactiveArmorDamage > 0) {
                this.triggerReactiveArmor(entity, health.reactiveArmorDamage);
            }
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

    private explode(bullet: Entity, transform: TransformComponent, comp: BulletComponent): void {
        // 1. Play Sound
        this.soundManager.playExplosionSound();

        // 2. Visual Effect
        const graphics = new PIXI.Graphics();
        graphics.circle(0, 0, comp.explosionRadius);
        graphics.fill({ color: 0xffa500, alpha: 0.5 }); // Orange semi-transparent
        graphics.stroke({ width: 2, color: 0xff0000 });
        graphics.x = transform.x;
        graphics.y = transform.y;
        this.worldContainer.addChild(graphics);

        // Animate explosion (fade out)
        let alpha = 0.8;
        const fadeInterval = setInterval(() => {
            alpha -= 0.1;
            graphics.alpha = alpha;
            if (alpha <= 0) {
                clearInterval(fadeInterval);
                this.worldContainer.removeChild(graphics);
                graphics.destroy();
            }
        }, 50);

        // 3. AOE Damage
        const enemies = this.entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));
        for (const enemy of enemies) {
            const eTransform = enemy.getComponent<TransformComponent>('transform');
            const eHealth = enemy.getComponent<HealthComponent>('health');

            if (!eTransform || !eHealth) continue;

            const dx = eTransform.x - transform.x;
            const dy = eTransform.y - transform.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist <= comp.explosionRadius) {
                // Apply Damage
                eHealth.current -= comp.damage;

                // Check death
                if (eHealth.current <= 0) {
                    this.spawnXPDrop(eTransform.x, eTransform.y, 10); // Default XP
                    this.destroyEntity(enemy.id);
                }
            }
        }

        // Destroy the bullet itself
        this.destroyEntity(bullet.id);
    }

    /**
     * Shield Gen Branch C: EMP Wave
     * Stuns all enemies within radius when shield breaks
     */
    private triggerEMPWave(entity: Entity, radius: number, stunDuration: number): void {
        const transform = entity.getComponent<TransformComponent>('transform');
        if (!transform) return;

        // Visual effect - electric blue pulse
        const graphics = new PIXI.Graphics();
        graphics.circle(0, 0, radius);
        graphics.fill({ color: 0x00FFFF, alpha: 0.3 });
        graphics.stroke({ width: 3, color: 0x00FFFF });
        graphics.x = transform.x;
        graphics.y = transform.y;
        this.worldContainer.addChild(graphics);

        // Animate pulse (expand and fade)
        let scale = 0.1;
        const expandInterval = setInterval(() => {
            scale += 0.15;
            graphics.scale.set(scale);
            graphics.alpha = Math.max(0, 1 - scale);
            if (scale >= 1.5) {
                clearInterval(expandInterval);
                this.worldContainer.removeChild(graphics);
                graphics.destroy();
            }
        }, 30);

        // Stun all enemies in radius
        const enemies = this.entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));
        for (const enemy of enemies) {
            const eTransform = enemy.getComponent<TransformComponent>('transform');
            if (!eTransform) continue;

            const dx = eTransform.x - transform.x;
            const dy = eTransform.y - transform.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist <= radius) {
                // Apply stun (remove existing and reapply)
                if (enemy.hasComponent('stun')) {
                    enemy.removeComponent('stun');
                }
                enemy.addComponent(new StunComponent(stunDuration));

                // Visual feedback - flash blue
                const sprite = enemy.getComponent<SpriteComponent>('sprite');
                if (sprite) {
                    sprite.sprite.tint = 0x00FFFF;
                    setTimeout(() => {
                        if (sprite && sprite.sprite) sprite.sprite.tint = 0xffffff;
                    }, 200);
                }
            }
        }
    }

    /**
     * Hull Plating Branch C: Reactive Armor
     * Deals damage to all nearby enemies when player takes damage
     */
    private triggerReactiveArmor(entity: Entity, damage: number): void {
        const transform = entity.getComponent<TransformComponent>('transform');
        if (!transform) return;

        const REACTIVE_RADIUS = 100; // Fixed explosion radius

        // Visual effect - orange explosion
        const graphics = new PIXI.Graphics();
        graphics.circle(0, 0, REACTIVE_RADIUS);
        graphics.fill({ color: 0xFF6600, alpha: 0.4 });
        graphics.stroke({ width: 2, color: 0xFF0000 });
        graphics.x = transform.x;
        graphics.y = transform.y;
        this.worldContainer.addChild(graphics);

        // Animate explosion (quick fade)
        let alpha = 0.6;
        const fadeInterval = setInterval(() => {
            alpha -= 0.15;
            graphics.alpha = alpha;
            if (alpha <= 0) {
                clearInterval(fadeInterval);
                this.worldContainer.removeChild(graphics);
                graphics.destroy();
            }
        }, 40);

        // Damage all enemies in radius
        const enemies = this.entityManager.getAllEntities().filter(e => e.hasComponent('enemy'));
        for (const enemy of enemies) {
            const eTransform = enemy.getComponent<TransformComponent>('transform');
            const eHealth = enemy.getComponent<HealthComponent>('health');
            if (!eTransform || !eHealth) continue;

            const dx = eTransform.x - transform.x;
            const dy = eTransform.y - transform.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist <= REACTIVE_RADIUS) {
                eHealth.current -= damage;

                // Visual feedback - flash red
                const sprite = enemy.getComponent<SpriteComponent>('sprite');
                if (sprite) {
                    sprite.sprite.tint = 0xFF0000;
                    setTimeout(() => {
                        if (sprite && sprite.sprite) sprite.sprite.tint = 0xffffff;
                    }, 100);
                }

                // Check death
                if (eHealth.current <= 0) {
                    this.spawnXPDrop(eTransform.x, eTransform.y, 10);
                    this.destroyEntity(enemy.id);
                }
            }
        }
    }
}
