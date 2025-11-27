import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { ColliderComponent } from '../components/ColliderComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { HealthComponent } from '../components/HealthComponent';
import { BulletComponent } from '../components/BulletComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import * as PIXI from 'pixi.js';

export class CollisionSystem extends System {
    public update(_delta: number): void {
        const entities = this.entityManager.getAllEntities();

        // Filter entities with colliders
        const colliders = entities.filter(e => e.hasComponent('collider') && e.hasComponent('transform'));

        const bullets = colliders.filter(e => e.getComponent<ColliderComponent>('collider')!.tag === 'bullet');
        const enemies = colliders.filter(e => e.getComponent<ColliderComponent>('collider')!.tag === 'enemy');
        const players = colliders.filter(e => e.getComponent<ColliderComponent>('collider')!.tag === 'player');

        // Bullet vs Enemy
        for (const bullet of bullets) {
            const bTransform = bullet.getComponent<TransformComponent>('transform')!;
            const bCollider = bullet.getComponent<ColliderComponent>('collider')!;
            const bComp = bullet.getComponent<BulletComponent>('bullet');

            for (const enemy of enemies) {
                const eTransform = enemy.getComponent<TransformComponent>('transform')!;
                const eCollider = enemy.getComponent<ColliderComponent>('collider')!;
                const eHealth = enemy.getComponent<HealthComponent>('health');

                if (this.checkCollision(bTransform, bCollider, eTransform, eCollider)) {
                    // Destroy Bullet
                    this.destroyEntity(bullet.id);

                    if (eHealth && bComp) {
                        eHealth.current -= bComp.damage;
                        if (eHealth.current <= 0) {
                            this.destroyEntity(enemy.id);
                        }
                    } else {
                        // Fallback if no health component (instant kill)
                        this.destroyEntity(enemy.id);
                    }

                    break;
                }
            }
        }

        // Enemy vs Player
        for (const player of players) {
            const pTransform = player.getComponent<TransformComponent>('transform')!;
            const pCollider = player.getComponent<ColliderComponent>('collider')!;
            const pHealth = player.getComponent<HealthComponent>('health');

            for (const enemy of enemies) {
                if (!this.entityManager.getEntity(enemy.id)) continue;

                const eTransform = enemy.getComponent<TransformComponent>('transform')!;
                const eCollider = enemy.getComponent<ColliderComponent>('collider')!;
                const eComp = enemy.getComponent<EnemyComponent>('enemy');

                if (this.checkCollision(pTransform, pCollider, eTransform, eCollider)) {
                    console.log('Enemy hit Player!');

                    if (pHealth && eComp) {
                        pHealth.current -= eComp.damage;
                        console.log(`Player Health: ${pHealth.current}`);

                        // Update UI (Quick and dirty direct DOM manipulation for now)
                        const healthEl = document.getElementById('health-counter');
                        if (healthEl) {
                            healthEl.innerText = `Health: ${pHealth.current}`;
                        }
                    }

                    // Destroy Enemy (kamikaze style for now)
                    this.destroyEntity(enemy.id);
                }
            }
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
            // Remove sprite from world if it exists
            const spriteComp = entity.getComponent<SpriteComponent>('sprite');
            if (spriteComp && spriteComp.sprite.parent) {
                spriteComp.sprite.parent.removeChild(spriteComp.sprite);
            }
            this.entityManager.removeEntity(entityId);
        }
    }
}
