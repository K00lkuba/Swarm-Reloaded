import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { InputManager } from '../InputManager';
import { MotionComponent } from '../components/MotionComponent';
import { Constants } from '../Constants';

export class PlayerControlSystem extends System {
    private inputManager: InputManager;

    constructor(entityManager: IEntityManager, inputManager: InputManager) {
        super(entityManager);
        this.inputManager = inputManager;
    }

    public update(_delta: number): void {
        const entities = this.entityManager.getAllEntities();

        for (const entity of entities) {
            if (entity.hasComponent('playerControl')) {
                const motion = entity.getComponent<MotionComponent>('motion');

                if (motion) {
                    let ax = 0;
                    let ay = 0;

                    if (this.inputManager.isKeyDown('w') || this.inputManager.isKeyDown('ArrowUp')) ay = -1;
                    if (this.inputManager.isKeyDown('s') || this.inputManager.isKeyDown('ArrowDown')) ay = 1;
                    if (this.inputManager.isKeyDown('a') || this.inputManager.isKeyDown('ArrowLeft')) ax = -1;
                    if (this.inputManager.isKeyDown('d') || this.inputManager.isKeyDown('ArrowRight')) ax = 1;

                    // Normalize diagonal movement
                    if (ax !== 0 && ay !== 0) {
                        const length = Math.sqrt(ax * ax + ay * ay);
                        ax /= length;
                        ay /= length;
                    }

                    motion.velocityX += ax * Constants.ACCELERATION;
                    motion.velocityY += ay * Constants.ACCELERATION;

                    // --- Rotation Logic ---
                    const transform = entity.getComponent<any>('transform');
                    const spriteComp = entity.getComponent<any>('sprite');

                    if (transform && spriteComp) {
                        // 1. Body Rotation (Face Movement)
                        // Only update if moving significantly
                        if (Math.abs(motion.velocityX) > 0.1 || Math.abs(motion.velocityY) > 0.1) {
                            const movementAngle = Math.atan2(motion.velocityY, motion.velocityX);
                            // Add PI/2 because sprite points UP (-Y), but 0 rad is RIGHT (+X)
                            transform.rotation = movementAngle + Math.PI / 2;
                        }

                        // 2. Gun Rotation (Face Mouse)
                        // Gun is a child of the container (which is rotated by transform.rotation).
                        // We need Gun Global Angle = Mouse Angle.
                        // Container Angle = transform.rotation.
                        // Gun Local Angle = Mouse Angle - Container Angle.

                        const mousePos = this.inputManager.getMousePosition();
                        const screenCenterX = window.innerWidth / 2;
                        const screenCenterY = window.innerHeight / 2;
                        const dx = mousePos.x - screenCenterX;
                        const dy = mousePos.y - screenCenterY;
                        const mouseAngle = Math.atan2(dy, dx);

                        // Find the gun child
                        const container = spriteComp.sprite;
                        const gun = container.children.find((c: any) => c.label === 'gun');

                        if (gun) {
                            // Target Global Angle for Gun: Mouse Angle + PI/2 (since gun drawn pointing UP)
                            const targetGlobalAngle = mouseAngle + Math.PI / 2;
                            gun.rotation = targetGlobalAngle - transform.rotation;
                        }
                    }
                }
            }
        }
    }
}
