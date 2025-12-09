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
import { UpgradeTreeComponent } from './components/UpgradeTreeComponent';
import { DroneComponent } from './components/DroneComponent';
import { BaseStatsComponent } from './components/BaseStatsComponent';
import { StatModifiersComponent } from './components/StatModifierComponent';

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
        player.addComponent(new UpgradeTreeComponent());

        // Stats system components
        player.addComponent(new BaseStatsComponent(
            config.Weapon.Damage,           // baseDamage
            config.Weapon.Cooldown,         // baseCooldown
            config.Weapon.BulletSpeed,      // baseBulletSpeed
            config.Weapon.MaxAmmo,          // baseMaxAmmo
            config.Weapon.ReserveAmmo,      // baseMaxReserveAmmo
            1,                              // baseParallelShots
            config.Speed,                   // baseMaxSpeed
            config.Acceleration,            // baseAcceleration
            config.Health,                  // baseMaxHP
            0,                              // baseMaxShield
            100                             // basePickupRadius
        ));
        player.addComponent(new StatModifiersComponent());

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

        // Halos Container (toggleable with Q key, starts hidden)
        const halosContainer = new PIXI.Container();
        halosContainer.label = 'halos';
        halosContainer.visible = false; // Start hidden, toggle with Q

        const halos = new PIXI.Graphics();
        const ringRadii = [150, 300, 450];

        ringRadii.forEach(radius => {
            halos.circle(0, 0, radius);
        });
        halos.stroke({ width: 2, color: 0x00FFFF, alpha: 0.5 });
        halosContainer.addChild(halos);

        // Distance Labels at bottom of each ring
        ringRadii.forEach(radius => {
            const label = new PIXI.Text({
                text: `-- ${radius} --`,
                style: {
                    fontFamily: 'Courier New',
                    fontSize: 14,
                    fill: 0x00FFFF,
                    align: 'center'
                }
            });
            label.anchor.set(0.5, 0);
            label.x = 0;
            label.y = radius + 5; // Position just below the ring
            halosContainer.addChild(label);
        });

        playerContainer.addChild(halosContainer);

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
        enemy.addComponent(new HealthBarComponent(25, 3, -config.Radius - 8)); // Small health bar above enemy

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

    public createDrone(ownerId: string, x: number, y: number): Entity {
        const drone = this.entityManager.createEntity();

        drone.addComponent(new TransformComponent(x, y));
        drone.addComponent(new MotionComponent(0, 0.9, 300));
        drone.addComponent(new DroneComponent(ownerId));

        const g = new PIXI.Graphics();
        g.circle(0, 0, 8);
        g.fill(0xFFFF00);
        g.stroke({ width: 2, color: 0x000000 });
        this.worldContainer.addChild(g);
        drone.addComponent(new SpriteComponent(g));

        return drone;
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
        const anchor = this.entityManager.createEntity();

        // Invisible anchor point - heads follow this
        anchor.addComponent(new TransformComponent(x, y));
        anchor.addComponent(new MotionComponent(0, 1, 200));
        anchor.addComponent(new EnemyComponent('hydra', 1000, 0, 1)); // Anchor entity only
        // No ColliderComponent - anchor is not targetable
        // No HealthComponent - only heads have health
        // No SpriteComponent - completely invisible

        // Heads in front of anchor (negative Y = toward player)
        // All 3 heads at same distance, spread horizontally
        this.createHydraHead(anchor.id, -50, -60, 'fire');   // Left - Fire
        this.createHydraHead(anchor.id, 0, -70, 'earth');    // Center - Earth
        this.createHydraHead(anchor.id, 50, -60, 'ice');     // Right - Ice

        return anchor;
    }

    private createHydraHead(parentId: string, offsetX: number, offsetY: number, element: 'earth' | 'fire' | 'ice'): void {
        const config = GameConfig.Enemies.Hydra;
        const head = this.entityManager.createEntity();

        head.addComponent(new TransformComponent(0, 0));
        head.addComponent(new ChildComponent(parentId, offsetX, offsetY));
        head.addComponent(new EnemyComponent('hydra_head', config.Health, 10, 0));
        head.addComponent(new ColliderComponent(config.Radius, 'enemy'));
        head.addComponent(new HealthComponent(config.Health));
        head.addComponent(new HealthBarComponent(40, 5, -30));
        head.addComponent(new HydraHeadComponent(parentId, element));

        // Configure weapon based on element
        let damage = 10;
        let cooldown = 1500;
        let bulletSpeed = 5;
        let fireChance = 0;
        let slowChance = 0;
        let color = 0x00FF00;

        switch (element) {
            case 'earth':
                damage = 40;
                cooldown = 2500; // Slower fire rate
                bulletSpeed = 3; // Larger, slower projectile
                color = 0x8B4513; // Brown
                break;
            case 'fire':
                damage = 10;
                cooldown = 1200;
                bulletSpeed = 6;
                fireChance = 1.0; // 100% chance to ignite (5 dps, 4 sec)
                color = 0xFF4500; // Orange-red
                break;
            case 'ice':
                damage = 10;
                cooldown = 1200;
                bulletSpeed = 6;
                slowChance = 1.0; // 100% chance to slow player
                color = 0x00FFFF; // Cyan
                break;
        }

        const weapon = new WeaponComponent(100, bulletSpeed, damage, cooldown);
        weapon.fireChance = fireChance;
        weapon.slowChance = slowChance;
        weapon.slowAmount = 0.5; // 50% slow
        head.addComponent(weapon);

        // Dragon head shape
        const g = new PIXI.Graphics();
        const headSize = element === 'earth' ? 28 : 22;

        // Main head (elongated oval/diamond pointing forward)
        g.moveTo(0, -headSize * 1.3); // Snout tip
        g.lineTo(headSize * 0.6, -headSize * 0.3); // Right cheek
        g.lineTo(headSize * 0.5, headSize * 0.5); // Right jaw
        g.lineTo(0, headSize * 0.7); // Chin
        g.lineTo(-headSize * 0.5, headSize * 0.5); // Left jaw
        g.lineTo(-headSize * 0.6, -headSize * 0.3); // Left cheek
        g.closePath();
        g.fill(color);

        // Horns
        g.moveTo(-headSize * 0.4, -headSize * 0.2);
        g.lineTo(-headSize * 0.8, -headSize * 0.8);
        g.lineTo(-headSize * 0.3, -headSize * 0.4);
        g.fill(color);

        g.moveTo(headSize * 0.4, -headSize * 0.2);
        g.lineTo(headSize * 0.8, -headSize * 0.8);
        g.lineTo(headSize * 0.3, -headSize * 0.4);
        g.fill(color);

        // Eyes (glowing)
        g.circle(-headSize * 0.25, -headSize * 0.15, 4);
        g.circle(headSize * 0.25, -headSize * 0.15, 4);
        g.fill(0xFFFF00); // Yellow glowing eyes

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

        bullet.addComponent(new BulletComponent(
            weapon.damage,
            'enemy',
            sourceId,
            weapon.fireChance,
            weapon.slowChance,
            weapon.slowAmount
        ));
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
