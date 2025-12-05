import { IEntityManager } from './ecs/IEntityManager';
import { GameConfig } from './GameConfig';
import * as PIXI from 'pixi.js';
import { Entity } from './ecs/Entity';

// Components
import { TransformComponent } from './components/TransformComponent';
import { MotionComponent } from './components/MotionComponent';
import { PlayerControlComponent } from './components/PlayerControlComponent';
import { WeaponComponent } from './components/WeaponComponent';
import { ColliderComponent } from './components/ColliderComponent';
import { HealthComponent } from './components/HealthComponent';
import { ExperienceComponent } from './components/ExperienceComponent';
import { BackgroundComponent } from './components/BackgroundComponent';
import { ShieldComponent } from './components/ShieldComponent';
import { SpriteComponent } from './systems/RenderSystem';
import { EnemyComponent } from './components/EnemyComponent';
import { BulletComponent } from './components/BulletComponent';
import { ChildComponent } from './components/ChildComponent';
import { HealthBarComponent } from './components/HealthBarComponent';
import { HydraHeadComponent } from './components/HydraHeadComponent';

export class EntityFactory {
    private entityManager: IEntityManager;
    private worldContainer: PIXI.Container;
    private app: PIXI.Application;

    constructor(entityManager: IEntityManager, worldContainer: PIXI.Container, app: PIXI.Application) {
        this.entityManager = entityManager;
        this.worldContainer = worldContainer;
        this.app = app;
    }

    public createPlayer(): Entity {
        const player = this.entityManager.createEntity();
        const config = GameConfig.Player;

        player.addComponent(new TransformComponent(
            this.app.screen.width / 2,
            this.app.screen.height / 2
        ));

        player.addComponent(new MotionComponent(
            config.Acceleration,
            config.Friction,
            config.Speed
        ));

        player.addComponent(new PlayerControlComponent());
        player.addComponent(new WeaponComponent(
            config.Weapon.Damage,
            config.Weapon.BulletSpeed,
            config.Weapon.MaxAmmo,
            config.Weapon.Cooldown
        ));

        player.addComponent(new ColliderComponent(config.ColliderRadius, 'player'));
        player.addComponent(new HealthComponent(config.Health));
        player.addComponent(new ExperienceComponent());
        player.addComponent(new ShieldComponent(0));

        // Graphics
        const playerContainer = new PIXI.Container();

        // Body
        const body = new PIXI.Graphics();
        body.moveTo(0, -15);
        body.lineTo(10, 10);
        body.lineTo(0, 5);
        body.lineTo(-10, 10);
        body.lineTo(0, -15);
        body.fill(0x00ff00);
        playerContainer.addChild(body);

        // Gun
        const gun = new PIXI.Graphics();
        gun.rect(-2, -25, 4, 20);
        gun.fill(0xff0000);
        playerContainer.addChild(gun);

        // Halos
        const halos = new PIXI.Graphics();
        halos.circle(0, 0, 150);
        halos.circle(0, 0, 300);
        halos.circle(0, 0, 450);
        halos.stroke({ width: 4, color: 0x00FFFF, alpha: 0.8 });
        playerContainer.addChild(halos);

        this.worldContainer.addChild(playerContainer);
        player.addComponent(new SpriteComponent(playerContainer));

        return player;
    }

    public createBackground(): Entity {
        const background = this.entityManager.createEntity();
        const config = GameConfig.World;

        const bgWidth = this.app.screen.width * config.BackgroundMultiplier;
        const bgHeight = this.app.screen.height * config.BackgroundMultiplier;
        const bgComponent = new BackgroundComponent(bgWidth, bgHeight);

        config.StarLayers.forEach(layer => {
            bgComponent.addLayer(layer.count, layer.speed, layer.color);
        });

        background.addComponent(bgComponent);
        return background;
    }

    public createEnemy(type: 'swarmer' | 'tank' | 'grunt' | 'scout' | 'sniper' | 'dasher' | 'spitter', x: number, y: number): Entity {
        const enemy = this.entityManager.createEntity();
        let config: any;

        switch (type) {
            case 'tank': config = GameConfig.Enemies.Tank; break;
            case 'swarmer': config = GameConfig.Enemies.Swarmer; break;
            case 'grunt': config = GameConfig.Enemies.Grunt; break;
            case 'scout': config = GameConfig.Enemies.Scout; break;
            case 'sniper': config = GameConfig.Enemies.Sniper; break;
            case 'dasher': config = GameConfig.Enemies.Dasher; break;
            case 'spitter': config = GameConfig.Enemies.Spitter; break;
        }

        enemy.addComponent(new TransformComponent(x, y));
        enemy.addComponent(new MotionComponent(0, 1, 200)); // Default friction for enemies
        enemy.addComponent(new EnemyComponent(type, config.Health, config.Damage, config.Speed));
        enemy.addComponent(new ColliderComponent(config.Radius, 'enemy'));
        enemy.addComponent(new HealthComponent(config.Health));

        if (config.Weapon) {
            enemy.addComponent(new WeaponComponent(100, config.Weapon.Damage, config.Weapon.Speed, config.Weapon.Cooldown));
        }

        // Graphics
        const graphics = new PIXI.Graphics();
        const radius = config.Radius;
        const color = config.Color;

        if (type === 'tank') {
            graphics.rect(-radius, -radius, radius * 2, radius * 2);
        } else if (type === 'swarmer') {
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, radius);
            graphics.lineTo(-radius, radius);
            graphics.lineTo(0, -radius);
            graphics.lineTo(0, -radius);
        } else if (type === 'scout') {
            graphics.moveTo(-radius, -radius);
            graphics.lineTo(radius, -radius);
            graphics.lineTo(0, radius);
            graphics.lineTo(-radius, -radius);
        } else if (type === 'sniper') {
            graphics.rect(-radius, -2, radius * 2, 4);
            graphics.rect(-2, -radius, 4, radius * 2);
        } else if (type === 'dasher') {
            graphics.moveTo(-radius, -radius);
            graphics.lineTo(radius, -radius / 2);
            graphics.lineTo(-radius, radius / 2);
            graphics.lineTo(radius, radius);
            graphics.lineTo(-radius, -radius);
        } else if (type === 'spitter') {
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, radius);
            graphics.lineTo(-radius, radius);
            graphics.lineTo(0, -radius);
        } else {
            // Grunt
            graphics.moveTo(0, -radius);
            graphics.lineTo(radius, 0);
            graphics.lineTo(0, radius);
            graphics.lineTo(-radius, 0);
            graphics.lineTo(0, -radius);
        }

        graphics.fill(color);
        this.worldContainer.addChild(graphics);
        enemy.addComponent(new SpriteComponent(graphics));

        return enemy;
    }

    public createBoss(x: number, y: number): Entity {
        const config = GameConfig.Enemies.Boss;
        const boss = this.entityManager.createEntity();

        boss.addComponent(new TransformComponent(x, y));
        boss.addComponent(new MotionComponent(0, 1, 200));
        boss.addComponent(new EnemyComponent('boss', config.Health, config.Damage, config.Speed));
        boss.addComponent(new ColliderComponent(config.Radius, 'enemy'));
        boss.addComponent(new HealthComponent(config.Health));
        boss.addComponent(new HealthBarComponent(80, 8, -50));

        const g = new PIXI.Graphics();
        g.circle(0, 0, config.Radius);
        g.fill(config.Color);
        this.worldContainer.addChild(g);
        boss.addComponent(new SpriteComponent(g));

        // Guns
        this.createBossGun(boss.id, -40, 10);
        this.createBossGun(boss.id, 40, 10);

        return boss;
    }

    private createBossGun(parentId: string, offsetX: number, offsetY: number): void {
        const config = GameConfig.Enemies.Boss.Gun;
        const gun = this.entityManager.createEntity();

        gun.addComponent(new TransformComponent(0, 0));
        gun.addComponent(new ChildComponent(parentId, offsetX, offsetY));
        gun.addComponent(new EnemyComponent('boss_gun', config.Health, config.Damage, 0));
        gun.addComponent(new ColliderComponent(config.Radius, 'enemy'));
        gun.addComponent(new HealthComponent(config.Health));
        gun.addComponent(new HealthBarComponent(40, 5, -25));

        const weapon = new WeaponComponent(100, config.Weapon.Damage, config.Weapon.Speed, config.Weapon.Cooldown);
        weapon.burstCount = config.Weapon.Burst;
        weapon.burstInterval = config.Weapon.Interval;
        gun.addComponent(weapon);

        const g = new PIXI.Graphics();
        g.rect(-15, -15, 30, 30);
        g.fill(config.Color);
        this.worldContainer.addChild(g);
        gun.addComponent(new SpriteComponent(g));
    }

    public createHydraBoss(x: number, y: number): Entity {
        const config = GameConfig.Enemies.Hydra;
        const body = this.entityManager.createEntity();

        // Central Body (Invisible or Core)
        body.addComponent(new TransformComponent(x, y));
        body.addComponent(new MotionComponent(0, 1, 200));
        body.addComponent(new EnemyComponent('hydra', 1000, 0, 1)); // High health, slow, dummy
        // No collider on body, only heads? Or maybe body is the anchor.
        // Let's make body invisible anchor for now.

        // Heads
        this.createHydraHead(body.id, 0, -50);  // Top
        this.createHydraHead(body.id, -40, 20); // Bottom Left
        this.createHydraHead(body.id, 40, 20);  // Bottom Right

        return body;
    }

    private createHydraHead(parentId: string, offsetX: number, offsetY: number): void {
        const config = GameConfig.Enemies.Hydra;
        const head = this.entityManager.createEntity();

        head.addComponent(new TransformComponent(0, 0));
        head.addComponent(new ChildComponent(parentId, offsetX, offsetY));
        head.addComponent(new EnemyComponent('hydra_head', config.Health, 10, 0));
        head.addComponent(new ColliderComponent(config.Radius, 'enemy'));
        head.addComponent(new HealthComponent(config.Health));
        head.addComponent(new HealthBarComponent(40, 5, -30));
        head.addComponent(new HydraHeadComponent(parentId));

        // Weapon (Accelerating Projectiles)
        const weapon = new WeaponComponent(100, config.Weapon.Damage, config.Weapon.Speed, config.Weapon.Cooldown);
        // We'll handle acceleration in EnemySystem when firing
        head.addComponent(weapon);

        const g = new PIXI.Graphics();
        g.circle(0, 0, config.Radius);
        g.fill(config.Color); // Green
        // Add eyes
        g.circle(-8, -5, 3);
        g.circle(8, -5, 3);
        g.fill(0xFF0000); // Red eyes

        this.worldContainer.addChild(g);
        head.addComponent(new SpriteComponent(g));
    }

    public createBullet(transform: TransformComponent, weapon: WeaponComponent, dx: number, dy: number, radius: number, angleOffset: number, sourceId: string): void {
        const bullet = this.entityManager.createEntity();

        // Calculate angle
        let angle = Math.atan2(dy, dx);
        angle += angleOffset;

        const vx = Math.cos(angle) * weapon.bulletSpeed;
        const vy = Math.sin(angle) * weapon.bulletSpeed;

        const offset = radius + 35;
        bullet.addComponent(new TransformComponent(transform.x + Math.cos(angle) * offset, transform.y + Math.sin(angle) * offset));

        const motion = new MotionComponent(0, 1, 1000);
        motion.velocityX = vx;
        motion.velocityY = vy;

        // Acceleration logic for Hydra bullets
        if (sourceId) {
            const source = this.entityManager.getEntity(sourceId);
            if (source) {
                // Check if source is Hydra Body or Head
                const enemyComp = source.getComponent<EnemyComponent>('enemy');
                const hydraHead = source.getComponent<HydraHeadComponent>('hydraHead');

                if ((enemyComp && enemyComp.type === 'hydra') || hydraHead) {
                    motion.acceleration = GameConfig.Enemies.Hydra.Weapon.Acceleration;
                    motion.maxSpeed = 30; // Higher max speed
                }
            }
        }

        bullet.addComponent(motion);

        bullet.addComponent(new BulletComponent(weapon.damage, 'enemy', sourceId));
        bullet.addComponent(new ColliderComponent(radius, 'enemy_bullet'));

        const graphics = new PIXI.Graphics();
        if (radius > 5) {
            graphics.circle(0, 0, radius);
        } else {
            graphics.rect(-5, -5, 10, 10);
        }
        graphics.fill(0xff00ff);
        this.worldContainer.addChild(graphics);
        bullet.addComponent(new SpriteComponent(graphics));
    }
}
