import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { ColliderComponent } from '../components/ColliderComponent';
import { HealthComponent } from '../components/HealthComponent';
import * as PIXI from 'pixi.js';

export class EnemySystem extends System {
    private app: PIXI.Application;
    private worldContainer: PIXI.Container;
    private spawnTimer: number = 0;

    constructor(entityManager: IEntityManager, app: PIXI.Application, worldContainer: PIXI.Container) {
        super(entityManager);
        this.app = app;
        this.worldContainer = worldContainer;
    }

    public update(delta: number): void {
        // --- Spawning Logic ---
        this.spawnTimer += delta * 1000; // delta is in frames (approx 16ms if 60fps? No, delta is 1.0 at 60fps usually in Pixi ticker)
        // Actually, Ticker.deltaTime is 1.0 at 60fps.
        // So 120 frames is approx 2 seconds.

        if (this.spawnTimer >= 120) {
            this.spawnEnemy();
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

            if (transform && motion && enemyComp) {
                // Move towards player
                const dx = playerTransform.x - transform.x;
                const dy = playerTransform.y - transform.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance > 0) {
                    motion.velocityX = (dx / distance) * enemyComp.speed;
                    motion.velocityY = (dy / distance) * enemyComp.speed;

                    // Rotate to face player
                    transform.rotation = Math.atan2(dy, dx) + Math.PI / 2;
                }
            }
        }
    }

    private spawnEnemy(): void {
        const enemy = this.entityManager.createEntity();

        // Random position around the player (or just random on screen for now)
        const x = (Math.random() - 0.5) * 2000;
        const y = (Math.random() - 0.5) * 2000;

        // Random Type
        const rand = Math.random();
        let type: 'swarmer' | 'tank' | 'grunt' = 'grunt';
        let speed = 100;
        let health = 20;
        let damage = 10;
        let radius = 10;
        let color = 0xff00ff; // Purple (Grunt)

        if (rand < 0.2) {
            // Tank (20% chance)
            type = 'tank';
            speed = 50;
            health = 100;
            damage = 20;
            radius = 20;
            color = 0x0000ff; // Blue
        } else if (rand < 0.6) {
            // Swarmer (40% chance)
            type = 'swarmer';
            speed = 200;
            health = 10;
            damage = 5;
            radius = 8;
            color = 0xffa500; // Orange
        } else {
            // Grunt (40% chance)
            type = 'grunt';
            speed = 100;
            health = 30;
            damage = 10;
            radius = 12;
            color = 0xff00ff; // Purple
        }

        enemy.addComponent(new TransformComponent(x, y));
        enemy.addComponent(new MotionComponent(0, 0, 200));
        enemy.addComponent(new EnemyComponent(type, health, damage, speed));
        enemy.addComponent(new ColliderComponent(radius, 'enemy'));
        enemy.addComponent(new HealthComponent(health));

        // Graphics
        const graphics = new PIXI.Graphics();

        if (type === 'tank') {
            graphics.rect(-radius, -radius, radius * 2, radius * 2);
        } else if (type === 'swarmer') {
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, radius);
            graphics.lineTo(-radius, radius);
            graphics.lineTo(0, -radius);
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
