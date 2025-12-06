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

                                if ((isManualReload || isAutoReload) && weapon.reserveAmmo > 0 && weapon.ammo < weapon.maxAmmo) {
                                    weapon.isReloading = true;
                                    weapon.reloadTimer = 0;
                                    console.log('Reloading...');
                                    this.soundManager.playReloadSound();
                                }

                                // Shoot if not reloading
                                if (!weapon.isReloading && this.inputManager.isMouseButtonDown(0)) { // Left Click
                                    const now = Date.now();
                                    if (now - weapon.lastFired >= weapon.cooldown) {
                                        if (weapon.ammo > 0) {
                                            this.fireBullet(entity.id, transform, mouseAngle, weapon);
                                            this.soundManager.playShootSound();
                                            weapon.lastFired = now;
                                            weapon.ammo--;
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
            const vx = Math.cos(angle) * weapon.bulletSpeed;
            const vy = Math.sin(angle) * weapon.bulletSpeed;

            bullet.addComponent(new TransformComponent(playerTransform.x + offsetX, playerTransform.y + offsetY, angle + Math.PI / 2));
            const motion = new MotionComponent(0, 1, weapon.bulletSpeed);
            motion.friction = 1;
            motion.velocityX = vx;
            motion.velocityY = vy;
            bullet.addComponent(motion);

            bullet.addComponent(new BulletComponent(
                weapon.damage,
                ownerId,
                ownerId,
                weapon.fireChance,
                weapon.slowChance,
                weapon.slowAmount
            ));
            bullet.addComponent(new ColliderComponent(3, 'player_bullet'));

            // Graphics
            const graphics = new PIXI.Graphics();
            graphics.circle(0, 0, 3);
            graphics.fill(0xffff00); // Yellow bullet
            this.worldContainer.addChild(graphics);
            bullet.addComponent(new SpriteComponent(graphics));
        }
    }
}
