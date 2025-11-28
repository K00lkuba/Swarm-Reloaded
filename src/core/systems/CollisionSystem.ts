import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { ColliderComponent } from '../components/ColliderComponent';
import { SpriteComponent } from '../systems/RenderSystem';
import { HealthComponent } from '../components/HealthComponent';
import { BulletComponent } from '../components/BulletComponent';
import { EnemyComponent } from '../components/EnemyComponent';
import { PlayerControlComponent } from '../components/PlayerControlComponent';
import * as PIXI from 'pixi.js';

export class CollisionSystem extends System {
    public update(delta: number): void {
        const entities = this.entityManager.getAllEntities();

        const bullets = entities.filter(e => e.hasComponent('bullet'));
        const enemies = entities.filter(e => e.hasComponent('enemy'));
        const players = entities.filter(e => e.hasComponent('playerControl'));

        // Bullet vs Enemy
        for (const bullet of bullets) {
            const bTransform = bullet.getComponent<TransformComponent>('transform');
            const bCollider = bullet.getComponent<ColliderComponent>('collider');
            const bComp = bullet.getComponent<BulletComponent>('bullet');

            if (!bTransform || !bCollider || !bComp) continue;

            // Assuming player bullets have ownerId that is NOT 'enemy'
            // If we have enemy bullets later, we need to check ownerId
            if (bComp.ownerId !== 'enemy') {
                for (const enemy of enemies) {
                    const eTransform = enemy.getComponent<TransformComponent>('transform');
                    const eCollider = enemy.getComponent<ColliderComponent>('collider');
                    const eHealth = enemy.getComponent<HealthComponent>('health');

                    if (!eTransform || !eCollider || !eHealth) continue;

                    if (this.checkCollision(bTransform, bCollider, eTransform, eCollider)) {
                        eHealth.current -= bComp.damage;
                        this.destroyEntity(bullet.id);

                        if (eHealth.current <= 0) {
                            this.destroyEntity(enemy.id);
                        }
                        break;
                    }
                }
            }
        }

        // Enemy vs Player
        for (const player of players) {
            const pTransform = player.getComponent<TransformComponent>('transform');
            const pCollider = player.getComponent<ColliderComponent>('collider');
            const pHealth = player.getComponent<HealthComponent>('health');

            if (!pTransform || !pCollider || !pHealth) continue;

            for (const enemy of enemies) {
                const eTransform = enemy.getComponent<TransformComponent>('transform');
                const eCollider = enemy.getComponent<ColliderComponent>('collider');
                const eComp = enemy.getComponent<EnemyComponent>('enemy');

                if (!eTransform || !eCollider || !eComp) continue;

                if (this.checkCollision(pTransform, pCollider, eTransform, eCollider)) {
                    pHealth.current -= eComp.damage;
                    this.destroyEntity(enemy.id); // Destroy enemy on impact

                    if (pHealth.current <= 0) {
                        console.log("Game Over");
                        // TODO: Handle Game Over properly
                    }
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
            const spriteComp = entity.getComponent<SpriteComponent>('sprite');
            if (spriteComp && spriteComp.sprite.parent) {
                spriteComp.sprite.parent.removeChild(spriteComp.sprite);
            }
            this.entityManager.removeEntity(entityId);
        }
    }
}
