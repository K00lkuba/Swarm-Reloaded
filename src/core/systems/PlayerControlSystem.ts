import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { InputManager } from '../InputManager';
import { MotionComponent } from '../components/MotionComponent';
import { WeaponComponent } from '../components/WeaponComponent';
import { BulletComponent } from '../components/BulletComponent';
import { TransformComponent } from '../components/TransformComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { ColliderComponent } from '../components/ColliderComponent';
import { SoundManager } from '../SoundManager';
import * as PIXI from 'pixi.js';

export class PlayerControlSystem extends System {
    private inputManager: InputManager;
    private worldContainer: PIXI.Container;
    private soundManager: SoundManager;

    constructor(entityManager: IEntityManager, inputManager: InputManager, worldContainer: PIXI.Container, soundManager: SoundManager) {
        super(entityManager);
        this.inputManager = inputManager;
        this.worldContainer = worldContainer;
        this.soundManager = soundManager;
    }

    public update(_delta: number): void {
        const entities = this.entityManager.getAllEntities();

        for (const entity of entities) {
            if (entity.hasComponent('playerControl')) {
                const motion = entity.getComponent<MotionComponent>('motion');
                const weapon = entity.getComponent<WeaponComponent>('weapon');
                const transform = entity.getComponent<TransformComponent>('transform');
                const spriteComp = entity.getComponent<SpriteComponent>('sprite');

                if (motion) {
                    // ... Movement Logic ...
                    let ax = 0;
                    let ay = 0;

                    if (this.inputManager.isKeyDown('w') || this.inputManager.isKeyDown('ArrowUp')) ay = -1;
                    if (this.inputManager.isKeyDown('s') || this.inputManager.isKeyDown('ArrowDown')) ay = 1;
                    if (this.inputManager.isKeyDown('a') || this.inputManager.isKeyDown('ArrowLeft')) ax = -1;
                    if (this.inputManager.isKeyDown('d') || this.inputManager.isKeyDown('ArrowRight')) ax = 1;

                    if (ax !== 0 && ay !== 0) {
                        const length = Math.sqrt(ax * ax + ay * ay);
                        ax /= length;
                        ay /= length;
                    }

                    // Use motion.acceleration instead of Constants
                    motion.velocityX += ax * motion.acceleration;
                    motion.velocityY += ay * motion.acceleration;

                    // Clamp to maxSpeed
                    const speed = Math.sqrt(motion.velocityX * motion.velocityX + motion.velocityY * motion.velocityY);
                    if (speed > motion.maxSpeed) {
                        const scale = motion.maxSpeed / speed;
                        motion.velocityX *= scale;
                        motion.velocityY *= scale;
                    }

                    // ... Rotation Logic ...
                    if (transform && spriteComp) {
                        // 1. Body Rotation
                        if (Math.abs(motion.velocityX) > 0.1 || Math.abs(motion.velocityY) > 0.1) {
                            const movementAngle = Math.atan2(motion.velocityY, motion.velocityX);
                            transform.rotation = movementAngle + Math.PI / 2;
                        }

                        // 2. Gun Rotation
                        const mousePos = this.inputManager.getMousePosition();
                        const screenCenterX = window.innerWidth / 2;
                        const screenCenterY = window.innerHeight / 2;
                        const dx = mousePos.x - screenCenterX;
                        const dy = mousePos.y - screenCenterY;
                        const mouseAngle = Math.atan2(dy, dx);

                        const container = spriteComp.sprite as PIXI.Container;
                        const gun = container.children.find((c: any) => c.label === 'gun');

                        if (gun) {
                            const targetGlobalAngle = mouseAngle + Math.PI / 2;
                            gun.rotation = targetGlobalAngle - transform.rotation;
                        }

                        // ... Shooting Logic ...
                        if (weapon) {
                            // Handle Reloading State
                            if (weapon.isReloading) {
                                weapon.reloadTimer += _delta * 16.66; // ms
                                if (weapon.reloadTimer >= weapon.reloadDuration) {
                                    // Finish Reload
                                    const needed = weapon.maxAmmo - weapon.ammo;
                                    const available = Math.min(needed, weapon.reserveAmmo);
                                    weapon.ammo += available;
                                    weapon.reserveAmmo -= available;
                                    weapon.isReloading = false;
                                    weapon.reloadTimer = 0;
                                    console.log('Reload Complete');
                                }
                            } else {
                                // Check for Manual Reload or Auto Reload
                                const isManualReload = this.inputManager.isKeyDown('r');
                                const isAutoReload = weapon.ammo === 0 && weapon.reserveAmmo > 0;

                                // DISABLE RELOAD for Boomerang
                                if (!weapon.isBoomerang && (isManualReload || isAutoReload) && weapon.reserveAmmo > 0 && weapon.ammo < weapon.maxAmmo) {
                                    weapon.isReloading = true;
                                    weapon.reloadTimer = 0;
                                    console.log('Reloading...');
                                    this.soundManager.playReloadSound();
                                }

                                // Shoot or Interact with Saw
                                if (this.inputManager.isMouseButtonDown(0)) { // Left Click
                                    const now = Date.now();

                                    // Saw Logic
                                    if (weapon.isSaw) {
                                        if (now - weapon.lastFired >= weapon.cooldown) {
                                            if (weapon.sawState === 'READY' && weapon.ammo > 0) {
                                                // Fire Saw
                                                this.fireBullet(entity.id, transform, mouseAngle, weapon);
                                                this.soundManager.playShootSound();
                                                weapon.lastFired = now;
                                                weapon.ammo--;
                                                weapon.sawState = 'OUT';
                                            } else if (weapon.sawState === 'OUT') {
                                                // Recall Saw
                                                weapon.sawState = 'RETURNING';
                                                weapon.lastFired = now; // Add cooldown to prevent spam
                                                console.log("Recalling Saw!");
                                            }
                                        }
                                    } else {
                                        // Standard Shooting (Includes Boomerang)
                                        if (!weapon.isReloading) {
                                            if (now - weapon.lastFired >= weapon.cooldown) {
                                                if (weapon.ammo > 0) {
                                                    this.fireBullet(entity.id, transform, mouseAngle, weapon);
                                                    this.soundManager.playShootSound();
                                                    weapon.lastFired = now;

                                                    // Boomerang ammo handled in fireBullet per projectile
                                                    if (!weapon.isBoomerang) weapon.ammo--;
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fireBullet(ownerId: string, playerTransform: TransformComponent, angle: number, weapon: WeaponComponent): void {
        const count = weapon.parallelShots;
        const spacing = 10; // Distance between parallel shots

        // Calculate perpendicular vector for offset
        const perpX = Math.cos(angle + Math.PI / 2);
        const perpY = Math.sin(angle + Math.PI / 2);

        if (weapon.isBoomerang) {
            let patterns: ('STRAIGHT' | 'CURVE_LEFT' | 'CURVE_RIGHT')[] = [];

            if (weapon.boomerangLevel === 3) {
                patterns = ['STRAIGHT', 'CURVE_LEFT', 'CURVE_RIGHT'];
            } else if (weapon.boomerangLevel === 2) {
                patterns = ['CURVE_LEFT', 'CURVE_RIGHT'];
            } else {
                patterns = ['STRAIGHT'];
            }

            // Calculate Target and Pivot Logic for Shallow 30-degree Arch
            const mousePos = this.inputManager.getMousePosition();
            const screenCenterX = window.innerWidth / 2;
            const screenCenterY = window.innerHeight / 2;
            const dx = mousePos.x - screenCenterX;
            const dy = mousePos.y - screenCenterY;
            const zoom = this.worldContainer.scale.x;
            const dist = Math.sqrt(dx * dx + dy * dy) / zoom;

            // Target point
            const targetX = playerTransform.x + Math.cos(angle) * dist;
            const targetY = playerTransform.y + Math.sin(angle) * dist;

            // Pivot Logic for Equilateral Triangle (60 deg vertex, 30 deg sides)
            // Midpoint
            const midX = (playerTransform.x + targetX) / 2;
            const midY = (playerTransform.y + targetY) / 2;

            // Height of equilateral triangle with side 'dist' is sqrt(3)/2 * dist
            // But 'dist' is the chord.
            // Vertices are Start, Target, Pivot.
            // If it's equilateral, sides are all length 'dist'.
            // Center is Offset from Midpoint by Height.
            const triangleHeight = (Math.sqrt(3) / 2) * dist;

            // Perpendicular unit vector (rotated 90 deg from angle)
            const pX = Math.cos(angle + Math.PI / 2);
            const pY = Math.sin(angle + Math.PI / 2);

            // 1 Ammo per shot (not per projectile)
            // Check Limits: Ammo AND Max Active Volleys (Scalable Limit)
            if (weapon.ammo <= 0 || weapon.activeVolleys >= weapon.maxActiveVolleys) return;

            // Track start of volley
            weapon.activeVolleys++;

            weapon.ammo--;
            let refundableAssigned = false;

            for (const pattern of patterns) {

                const bullet = this.entityManager.createEntity();
                bullet.addComponent(new TransformComponent(playerTransform.x, playerTransform.y, angle + Math.PI / 2));

                const motion = new MotionComponent(0, 0, weapon.bulletSpeed); // Velocity driven by system manually
                motion.friction = 1;
                bullet.addComponent(motion);

                const bComp = new BulletComponent(
                    weapon.damage,
                    ownerId,
                    ownerId
                );
                bComp.isBoomerang = true;
                bComp.boomerangState = 'OUT';
                bComp.boomerangPath = pattern;
                bComp.initialX = playerTransform.x;
                bComp.initialY = playerTransform.y;
                bComp.maxDist = dist;
                bComp.returnToPlayer = true;

                // Only the first boomerang in the burst is refundable (Net Zero Economy)
                if (!refundableAssigned) {
                    bComp.isRefundable = true;
                    refundableAssigned = true;
                }

                // Circular Path Setup
                if (pattern !== 'STRAIGHT') {
                    // Left pivot vs Right pivot
                    // CURVE_LEFT: Pivot on Left side (Positive perp?)
                    // If we launch Left, pivot is on Left?
                    // Actually for "Start -> End" arc curving Left, the center is "Left".
                    let side = 1;
                    if (pattern === 'CURVE_RIGHT') side = -1;

                    bComp.pivotX = midX + pX * triangleHeight * side;
                    bComp.pivotY = midY + pY * triangleHeight * side;

                    // Radius = Distance (Equilateral property)
                    const radius = dist;

                    bComp.currentAngle = Math.atan2(playerTransform.y - bComp.pivotY, playerTransform.x - bComp.pivotX);

                    // Angular Speed
                    // Left Curve (Side 1) = ?
                    // Start is roughly -30 deg from Center-Perp.
                    // Target is +30 deg.
                    // Rotation is CCW?
                    // Visual: Pivot Left. Start Bottom-Right relative to Pivot. Target Top-Right relative.
                    // Rotation is CCW.
                    // So Side 1 = Positive Omega.
                    bComp.angularVelocity = (weapon.bulletSpeed / (radius || 1));
                    if (side === -1) bComp.angularVelocity *= -1;

                } else {
                    // Straight logic uses standard velocity
                    motion.velocityX = Math.cos(angle) * weapon.bulletSpeed;
                    motion.velocityY = Math.sin(angle) * weapon.bulletSpeed;
                }

                bullet.addComponent(bComp);
                bullet.addComponent(new ColliderComponent(12, 'player_bullet'));

                // Visuals
                const graphics = new PIXI.Graphics();
                graphics.poly([
                    -10, -5,
                    0, 5,
                    10, -5,
                    0, 0
                ]);
                graphics.fill(0x00FFFF);
                this.worldContainer.addChild(graphics);
                bullet.addComponent(new SpriteComponent(graphics));

                bullet.addComponent(new SpriteComponent(graphics));
            }
            return;
        }

        for (let i = 0; i < count; i++) {
            const bullet = this.entityManager.createEntity();

            // Calculate offset: centers the shots around the player
            // i=0, count=1 -> offset = 0
            // i=0, count=2 -> offset = -0.5 * spacing
            // i=1, count=2 -> offset = 0.5 * spacing
            const offsetMultiplier = i - (count - 1) / 2;
            const offsetX = perpX * offsetMultiplier * spacing;
            const offsetY = perpY * offsetMultiplier * spacing;

            // Velocity
            let vx = Math.cos(angle) * weapon.bulletSpeed;
            let vy = Math.sin(angle) * weapon.bulletSpeed;

            // Saw Target Logic
            let sawTargetX = 0;
            let sawTargetY = 0;
            if (weapon.isSaw) {
                // Calculate target based on mouse position (max range 500)
                const mousePos = this.inputManager.getMousePosition();

                const screenCenterX = window.innerWidth / 2;
                const screenCenterY = window.innerHeight / 2;
                const dx = mousePos.x - screenCenterX;
                const dy = mousePos.y - screenCenterY;

                // Get zoom from world container scale
                const zoom = this.worldContainer.scale.x;

                // Convert screen distance to world distance
                let dist = Math.sqrt(dx * dx + dy * dy) / zoom;

                // Clamp to max range
                if (dist > weapon.sawMaxRange) dist = weapon.sawMaxRange;

                sawTargetX = playerTransform.x + Math.cos(angle) * dist;
                sawTargetY = playerTransform.y + Math.sin(angle) * dist;
            }

            bullet.addComponent(new TransformComponent(playerTransform.x + offsetX, playerTransform.y + offsetY, angle + Math.PI / 2));
            const motion = new MotionComponent(0, 1, weapon.bulletSpeed);
            motion.friction = 1;
            motion.velocityX = vx;
            motion.velocityY = vy;
            bullet.addComponent(motion);

            const bComp = new BulletComponent(
                weapon.damage,
                ownerId,
                ownerId,
                weapon.fireChance,
                weapon.slowChance,
                weapon.slowAmount,
                weapon.isGrenade,
                weapon.explosionRadius,
                weapon.fuseTime,
                weapon.isSaw,
                sawTargetX,
                sawTargetY
            );
            bullet.addComponent(bComp);
            bullet.addComponent(new ColliderComponent(weapon.isGrenade ? 6 : (weapon.isSaw ? 30 : 3), 'player_bullet'));

            if (weapon.isSaw) {
                weapon.activeSawId = bullet.id;
            }

            // Graphics
            const graphics = new PIXI.Graphics();
            if (weapon.isGrenade) {
                graphics.circle(0, 0, 6);
                graphics.fill(0xffa500); // Orange grenade
                graphics.stroke({ width: 2, color: 0xff0000 });
            } else if (weapon.isSaw) {
                graphics.circle(0, 0, 30);
                graphics.fill(0xcccccc); // Silver Saw
                graphics.stroke({ width: 3, color: 0xff0000 }); // Red warning edge
                // Add some teeth detail
                for (let j = 0; j < 8; j++) {
                    const a = (j / 8) * Math.PI * 2;
                    graphics.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
                    graphics.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
                }
                graphics.stroke({ width: 2, color: 0xaaaaaa });
            } else {
                graphics.circle(0, 0, 3);
                graphics.fill(0xffff00); // Yellow bullet
            }
            this.worldContainer.addChild(graphics);
            bullet.addComponent(new SpriteComponent(graphics));
        }
    }
}
