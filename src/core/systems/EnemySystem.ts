import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { ColliderComponent } from '../components/ColliderComponent';
import { HealthComponent } from '../components/HealthComponent';
import { WeaponComponent } from '../components/WeaponComponent';
import { BulletComponent } from '../components/BulletComponent';
import * as PIXI from 'pixi.js';

export class EnemySystem extends System {
    private worldContainer: PIXI.Container;
    private spawnTimer: number = 0;

    constructor(entityManager: IEntityManager, worldContainer: PIXI.Container) {
        super(entityManager);
        this.worldContainer = worldContainer;
    }

    public update(delta: number): void {
        // --- Spawning Logic ---
        this.spawnTimer += delta; // delta is frames (1.0 = 1 frame at 60fps)

        if (this.spawnTimer >= 60) { // Check every ~1 second (60 frames)
            this.checkSpawn();
            this.spawnTimer = 0;
        }

        // --- Movement Logic ---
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

            if (transform && motion && enemyComp) {
                // Move towards player
                const dx = playerTransform.x - transform.x;
                const dy = playerTransform.y - transform.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance > 0) {
                    let shouldMove = true;
                    // Grunt logic: stop if close enough
                    if (enemyComp.type === 'grunt' && distance < 300) {
                        shouldMove = false;
                    }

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

                    // Shooting Logic
                    if (weapon) {
                        weapon.lastFired += delta * 16.66; // Approx ms per frame at 60fps

                        let range = 500;
                        if (enemyComp.type === 'tank') range = 800;

                        if (weapon.lastFired >= weapon.cooldown && distance < range) { // Shoot if in range
                            // Determine projectile radius based on enemy type
                            let radius = 5;
                            if (enemyComp.type === 'tank') {
                                radius = 15;
                                console.log('Tank Firing!');
                            }

                            this.fireBullet(transform, weapon, dx, dy, distance, radius);
                            weapon.lastFired = 0;
                        }
                    }
                }
            }
        }
    }

    private checkSpawn(): void {
        const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
        if (!player) return;
        const pTransform = player.getComponent<TransformComponent>('transform');
        if (!pTransform) return;

        // Probabilities per second

        // Swarmers: Pack of 5 (50% chance for a pack)
        if (Math.random() < 0.5) {
            // Pick a center for the pack
            const angle = Math.random() * Math.PI * 2;
            const distance = 900 + Math.random() * 200;
            const centerX = pTransform.x + Math.cos(angle) * distance;
            const centerY = pTransform.y + Math.sin(angle) * distance;

            for (let i = 0; i < 5; i++) {
                // Offset each swarmer slightly
                const offsetX = (Math.random() - 0.5) * 60;
                const offsetY = (Math.random() - 0.5) * 60;
                this.spawnEnemy('swarmer', centerX + offsetX, centerY + offsetY);
            }
        }

        if (Math.random() < 0.2) this.spawnEnemy('grunt');
        if (Math.random() < 0.1) this.spawnEnemy('tank');
        if (Math.random() < 0.15) this.spawnEnemy('scout');
    }

    private fireBullet(transform: TransformComponent, weapon: WeaponComponent, dx: number, dy: number, distance: number, radius: number = 5): void {
        const bullet = this.entityManager.createEntity();

        // Normalize direction
        const dirX = dx / distance;
        const dirY = dy / distance;

        // Velocity
        const vx = dirX * weapon.bulletSpeed;
        const vy = dirY * weapon.bulletSpeed;

        // Spawn offset to prevent hitting self
        // Tank Radius (20) + Bullet Radius (15) = 35.
        // Grunt Radius (12) + Bullet Radius (5) = 17.
        // We need offset > sum of radii.
        // Let's use a dynamic offset based on bullet radius + 25 (base safety).
        const offset = radius + 25;
        bullet.addComponent(new TransformComponent(transform.x + dirX * offset, transform.y + dirY * offset));
        // Friction 1 to keep constant speed
        const motion = new MotionComponent(0, 1, 1000);
        motion.velocityX = vx;
        motion.velocityY = vy;
        bullet.addComponent(motion);

        bullet.addComponent(new BulletComponent(weapon.damage, 'enemy'));
        bullet.addComponent(new ColliderComponent(radius, 'enemy_bullet'));

        // Graphics
        const graphics = new PIXI.Graphics();
        if (radius > 5) {
            graphics.circle(0, 0, radius); // Circle for larger projectiles
        } else {
            graphics.rect(-5, -5, 10, 10); // Square for standard
        }
        graphics.fill(0xff00ff); // Pink
        this.worldContainer.addChild(graphics);
        bullet.addComponent(new SpriteComponent(graphics));
    }

    private spawnEnemy(type: 'swarmer' | 'tank' | 'grunt' | 'scout', spawnX?: number, spawnY?: number): void {
        let x = spawnX;
        let y = spawnY;

        if (x === undefined || y === undefined) {
            const player = this.entityManager.getAllEntities().find(e => e.hasComponent('playerControl'));
            if (!player) return;
            const pTransform = player.getComponent<TransformComponent>('transform');
            if (!pTransform) return;

            // Spawn off-screen
            const angle = Math.random() * Math.PI * 2;
            const distance = 900 + Math.random() * 200; // 900-1100 units away
            x = pTransform.x + Math.cos(angle) * distance;
            y = pTransform.y + Math.sin(angle) * distance;
        }

        const enemy = this.entityManager.createEntity();

        let speed = 3;
        let health = 20;
        let damage = 10;
        let radius = 10;
        let color = 0xff00ff;

        if (type === 'tank') {
            speed = 1.5;
            health = 25;
            damage = 20;
            radius = 20;
            color = 0x0000ff; // Blue
        } else if (type === 'swarmer') {
            speed = 4; // Slower (was 8)
            health = 1;
            damage = 5;
            radius = 8;
            color = 0xffa500; // Orange
        } else if (type === 'grunt') {
            // Grunt
            speed = 3;
            health = 5;
            damage = 10;
            radius = 12;
            color = 0xff00ff; // Purple
        } else if (type === 'scout') {
            speed = 6;
            health = 5;
            damage = 8;
            radius = 8;
            color = 0xffff00; // Yellow
        }

        enemy.addComponent(new TransformComponent(x, y));
        enemy.addComponent(new MotionComponent(0, 1, 200)); // Friction 1
        enemy.addComponent(new EnemyComponent(type, health, damage, speed));
        enemy.addComponent(new ColliderComponent(radius, 'enemy'));
        enemy.addComponent(new HealthComponent(health));

        if (type === 'grunt') {
            enemy.addComponent(new WeaponComponent(100, 5, 5, 2000));
        } else if (type === 'tank') {
            // Tank: Same speed as Grunt (5), High Damage (20), Slow Fire Rate
            enemy.addComponent(new WeaponComponent(100, 5, 20, 3000));
        }

        // Graphics
        const graphics = new PIXI.Graphics();

        if (type === 'tank') {
            graphics.rect(-radius, -radius, radius * 2, radius * 2);
        } else if (type === 'swarmer') {
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, radius);
            graphics.lineTo(-radius, radius);
            graphics.lineTo(0, -radius);
            graphics.lineTo(0, -radius);
        } else if (type === 'scout') {
            // Scout (Triangle pointing down)
            graphics.moveTo(-radius, -radius);
            graphics.lineTo(radius, -radius);
            graphics.lineTo(0, radius);
            graphics.lineTo(-radius, -radius);
        } else {
            // Grunt (Diamond)
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, 0);
            graphics.lineTo(0, radius);
            graphics.lineTo(-radius, 0);
            graphics.lineTo(0, -radius);
        }

        graphics.fill(color);
        this.worldContainer.addChild(graphics);

        enemy.addComponent(new SpriteComponent(graphics));
    }
}
