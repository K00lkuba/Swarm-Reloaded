import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { InputManager } from '../InputManager';
import { AbilityComponent } from '../components/AbilityComponent';
import { HealZoneComponent } from '../components/HealZoneComponent';
import { TransformComponent } from '../components/TransformComponent';
import { HealthComponent } from '../components/HealthComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import * as PIXI from 'pixi.js';

export class AbilitySystem extends System {
    private inputManager: InputManager;
    private worldContainer: PIXI.Container;

    constructor(entityManager: IEntityManager, inputManager: InputManager, worldContainer: PIXI.Container) {
        super(entityManager);
        this.inputManager = inputManager;
        this.worldContainer = worldContainer;
    }

    public update(delta: number): void {
        const players = this.entityManager.getAllEntities().filter(e => e.hasComponent('playerControl'));

        for (const player of players) {
            const ability = player.getComponent<AbilityComponent>('ability');
            const transform = player.getComponent<TransformComponent>('transform');

            if (ability && transform) {
                // Cooldown (delta is frames, approx 16.66ms per frame)
                if (ability.healStationCooldown > 0) {
                    ability.healStationCooldown -= delta * 16.66;
                }

                // Check Input 'E'
                if (this.inputManager.isKeyDown('e')) {
                    if (ability.hasHealStation && ability.healStationCooldown <= 0) {
                        this.spawnHealStation(player.id, transform.x, transform.y, ability.healStationDuration);
                        ability.healStationCooldown = ability.healStationMaxCooldown;
                        console.log("Deployed Heal Station!");
                    }
                }
            }
        }

        // Update Heal Zones
        const zones = this.entityManager.getAllEntities().filter(e => e.hasComponent('healZone'));
        for (const zone of zones) {
            const zoneComp = zone.getComponent<HealZoneComponent>('healZone');
            const zTrans = zone.getComponent<TransformComponent>('transform');
            if (!zoneComp || !zTrans) continue;

            zoneComp.lifetime -= delta * 16.66;
            if (zoneComp.lifetime <= 0) {
                this.destroyEntity(zone.id);
                continue;
            }

            // Heal Players in range
            for (const player of players) {
                const pTrans = player.getComponent<TransformComponent>('transform');
                const pHealth = player.getComponent<HealthComponent>('health');

                if (pTrans && pHealth) {
                    const dist = Math.sqrt((zTrans.x - pTrans.x) ** 2 + (zTrans.y - pTrans.y) ** 2);
                    if (dist < zoneComp.radius) {
                        const healAmount = zoneComp.healRate * (delta / 60); // rate per second * seconds
                        pHealth.current = Math.min(pHealth.current + healAmount, pHealth.max);
                    }
                }
            }

            // Animate Zone (pulse alpha)
            const sprite = zone.getComponent<SpriteComponent>('sprite');
            if (sprite) {
                sprite.sprite.alpha = 0.3 + Math.sin(Date.now() / 200) * 0.1;
            }
        }
    }

    private spawnHealStation(ownerId: string, x: number, y: number, duration: number) {
        const zone = this.entityManager.createEntity();
        zone.addComponent(new TransformComponent(x, y));
        zone.addComponent(new HealZoneComponent(ownerId, duration));

        const g = new PIXI.Graphics();
        g.circle(0, 0, 150); // Radius
        g.fill({ color: 0x00FF00, alpha: 0.3 });
        g.stroke({ width: 2, color: 0x00FF00 });

        // Add a cross logic
        g.rect(-10, -40, 20, 80);
        g.rect(-40, -10, 80, 20);
        g.fill(0xFFFFFF);

        this.worldContainer.addChildAt(g, 0); // Add to bottom
        zone.addComponent(new SpriteComponent(g));
    }

    private destroyEntity(id: string) {
        const entity = this.entityManager.getEntity(id);
        if (entity) {
            const spriteComp = entity.getComponent<SpriteComponent>('sprite');
            if (spriteComp && spriteComp.sprite && spriteComp.sprite.parent) {
                spriteComp.sprite.parent.removeChild(spriteComp.sprite);
            }
            this.entityManager.removeEntity(id);
        }
    }
}
