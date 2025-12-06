import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { SpriteComponent } from './RenderSystem';

export class SpriteSystem extends System {
    public update(_delta: number): void {
        const entities = this.entityManager.getAllEntities();

        for (const entity of entities) {
            const transform = entity.getComponent<TransformComponent>('transform');
            const spriteComp = entity.getComponent<SpriteComponent>('sprite');

            if (transform && spriteComp) {
                spriteComp.sprite.x = transform.x;
                spriteComp.sprite.y = transform.y;
                spriteComp.sprite.rotation = transform.rotation;

                // Depth sorting - higher Y (closer to bottom/front) renders on top
                spriteComp.sprite.zIndex = transform.y;
            }
        }
    }
}
