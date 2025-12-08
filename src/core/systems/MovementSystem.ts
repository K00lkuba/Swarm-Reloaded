import { System } from '../ecs/System';
import { TransformComponent } from '../components/TransformComponent';
import { MotionComponent } from '../components/MotionComponent';

export class MovementSystem extends System {
    public update(delta: number): void {
        const entities = this.entityManager.getAllEntities();

        for (const entity of entities) {
            const transform = entity.getComponent<TransformComponent>('transform');
            const motion = entity.getComponent<MotionComponent>('motion');

            if (transform && motion) {
                // Check if it's a Saw Bullet
                const bullet = entity.getComponent<any>('bullet'); // Avoid import cycle for now, or assume standard bullet

                if (bullet && bullet.isSaw) {
                    // Spin Interaction
                    transform.rotation += 15 * delta;

                    // Outbound Logic
                    if (!bullet.hasReachedTarget && bullet.sawTargetX !== undefined) {
                        const dx = bullet.sawTargetX - transform.x;
                        const dy = bullet.sawTargetY - transform.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < 10) {
                            bullet.hasReachedTarget = true;
                            motion.velocityX = 0;
                            motion.velocityY = 0;
                        } else {
                            // Guide towards target
                            const angle = Math.atan2(dy, dx);
                            motion.velocityX = Math.cos(angle) * motion.maxSpeed;
                            motion.velocityY = Math.sin(angle) * motion.maxSpeed;
                        }
                    }

                    if (bullet.hasReachedTarget) {
                        // Check owner state for return
                        const owner = this.entityManager.getEntity(bullet.ownerId);
                        if (owner) {
                            const weapon = owner.getComponent<any>('weapon');
                            const pTransform = owner.getComponent<TransformComponent>('transform');

                            if (weapon && weapon.sawState === 'RETURNING' && pTransform) {
                                const dx = pTransform.x - transform.x;
                                const dy = pTransform.y - transform.y;
                                const angle = Math.atan2(dy, dx);
                                // Return faster than outbound
                                const returnSpeed = motion.maxSpeed * 1.5;
                                motion.velocityX = Math.cos(angle) * returnSpeed;
                                motion.velocityY = Math.sin(angle) * returnSpeed;
                            } else {
                                // Drift / Stay put
                                motion.velocityX = 0;
                                motion.velocityY = 0;
                            }
                        }
                    }
                }

                // Boomerang Logic
                if (bullet && bullet.isBoomerang) {
                    // Spin
                    transform.rotation += 20 * delta;

                    // Path Logic
                    if (bullet.boomerangPath === 'STRAIGHT') {
                        // Linear OUT and BACK
                        if (bullet.boomerangState === 'OUT') {
                            const dx = transform.x - bullet.initialX;
                            const dy = transform.y - bullet.initialY;
                            const distFromStart = Math.sqrt(dx * dx + dy * dy);
                            if (distFromStart >= bullet.maxDist) {
                                bullet.boomerangState = 'RETURNING';
                            }
                        }
                    } else {
                        // Circular Path (Orbiting a pivot)
                        // If OUT: Orbit
                        if (bullet.boomerangState === 'OUT') {
                            bullet.currentAngle += bullet.angularVelocity * delta;

                            // Calculate position from pivot
                            const dx = bullet.initialX - bullet.pivotX;
                            const dy = bullet.initialY - bullet.pivotY;
                            const radius = Math.sqrt(dx * dx + dy * dy);

                            transform.x = bullet.pivotX + Math.cos(bullet.currentAngle) * radius;
                            transform.y = bullet.pivotY + Math.sin(bullet.currentAngle) * radius;

                            // Check max rotation (angle sweep)
                            if (!bullet.totalRotation) bullet.totalRotation = 0;
                            bullet.totalRotation += Math.abs(bullet.angularVelocity * delta);

                            // 30 deg offset = 60 deg total sweep (PI/3).
                            if (bullet.totalRotation >= Math.PI / 3) {
                                bullet.boomerangState = 'RETURNING';
                                bullet.returnT = 0; // Initialize Bezier t value

                                // On transition, calculate initial conditions for return
                                // We are at Target Point.
                                // We want to reach Player (End Point - dynamic)
                                // We need a Control Point to create the "Oval" shape.
                                // The outbound path was an arc. To mirror it, we want a control point "outwards"

                                const owner = this.entityManager.getEntity(bullet.ownerId);
                                if (owner) {
                                    const pTransform = owner.getComponent<TransformComponent>('transform');
                                    if (pTransform) {
                                        // Vector from Player(Start) to Target(Current)
                                        // Wait, 'returnT' goes 0->1. 0 is Target(Current), 1 is Player.

                                        // Store Start Point of Return (Target of Outbound)
                                        bullet.returnStartX = transform.x;
                                        bullet.returnStartY = transform.y;

                                        // Calculate Control Point
                                        // Midpoint between Start(Target) and End(Player)
                                        const midX = (bullet.returnStartX + pTransform.x) / 2;
                                        const midY = (bullet.returnStartY + pTransform.y) / 2;

                                        // Direction from Target to Player
                                        const dx = pTransform.x - bullet.returnStartX;
                                        const dy = pTransform.y - bullet.returnStartY;

                                        // Perpendicular Vector (Normal)
                                        // We want to bulge "outwards", same side as it came from?
                                        // If it curved LEFT (CCW), it went "Left" relative to forward vector.
                                        // To make an Oval, return path should curve "Right" relative to return vector?
                                        // Or just same absolute side.
                                        // Let's use the angular velocity sign to determine side.
                                        // +AngVel was "Left" curve.
                                        // Side offset for control point should be approx same magnitude as arc height

                                        const dist = Math.sqrt(dx * dx + dy * dy);
                                        const offset = dist * 0.25; // Controls width of oval -- reduced to match outgoing arc

                                        const nx = -dy / dist;
                                        const ny = dx / dist;

                                        // If it was CURVE_LEFT, we want control point on Left side of return vector?
                                        // No, to make OVAL, it must be on opposite side?
                                        // Visual: Start -> (Curve Left) -> Target.
                                        // Target -> (Curve Left relative to return dir?) -> Player.
                                        // That would make an "S" shape or Figure 8.
                                        // To make OVAL (simple loop), if we went "Left", we must return "Left" relative to start-end line?
                                        // Essentially keeping the loop "open".

                                        // Let's just strictly assume "Side" based on pattern name
                                        const side = bullet.boomerangPath === 'CURVE_LEFT' ? 1 : -1;

                                        // Apply offset to midpoint
                                        // We swap side for return to maintain the "Circle" logic?
                                        // Actually, if we use same side, it loops back "wide".
                                        bullet.controlX = midX + nx * offset * side;
                                        bullet.controlY = midY + ny * offset * side;
                                    }
                                }
                            }
                        }
                    }

                    // Return Logic (Quadratic Bezier Homing)
                    if (bullet.boomerangState === 'RETURNING') {
                        const owner = this.entityManager.getEntity(bullet.ownerId);
                        if (owner) {
                            const pTransform = owner.getComponent<TransformComponent>('transform');
                            if (pTransform) {

                                if (bullet.boomerangPath === 'STRAIGHT') {
                                    // Direct Homing
                                    const dx = pTransform.x - transform.x;
                                    const dy = pTransform.y - transform.y;
                                    const targetAngle = Math.atan2(dy, dx);
                                    const speed = motion.maxSpeed * 1.5;
                                    motion.velocityX = Math.cos(targetAngle) * speed;
                                    motion.velocityY = Math.sin(targetAngle) * speed;
                                } else {
                                    // Bezier Curve to Moving Target
                                    // t goes from 0 to 1
                                    // Speed determines dt
                                    const speed = motion.maxSpeed * 1.2;


                                    // Estimate total length (approx) or just increment t
                                    // Simple t increment based on distance
                                    // If we are far, t increments slowly. Close, t increments fast.
                                    // Better: Move by fixed distance along curve?
                                    // Approximation: t += (speed * delta) / estimated_length

                                    const estLength = Math.sqrt((pTransform.x - bullet.returnStartX) ** 2 + (pTransform.y - bullet.returnStartY) ** 2) * 1.5; // accounts for curve
                                    bullet.returnT += (speed * delta) / (estLength || 1);

                                    if (bullet.returnT >= 1) bullet.returnT = 1;

                                    const t = bullet.returnT;
                                    const invT = 1 - t;

                                    // Quadratic Bezier Formula:
                                    // P = (1-t)^2 * P0 + 2(1-t)t * P1 + t^2 * P2
                                    // P0 = ReturnStart (static)
                                    // P1 = ControlPoint (static)
                                    // P2 = PlayerPos (dynamic!)

                                    const nextX = (invT * invT * bullet.returnStartX) +
                                        (2 * invT * t * bullet.controlX) +
                                        (t * t * pTransform.x);

                                    const nextY = (invT * invT * bullet.returnStartY) +
                                        (2 * invT * t * bullet.controlY) +
                                        (t * t * pTransform.y);

                                    // Set position directly (teleport to curve point)
                                    // Effective velocity for physics/collision
                                    motion.velocityX = (nextX - transform.x) / delta;
                                    motion.velocityY = (nextY - transform.y) / delta;

                                    transform.x = nextX;
                                    transform.y = nextY;

                                    if (t >= 1) {
                                        // Reached?
                                        bullet.returnT = 1;
                                        // Could switch to direct homing if needed, but t=1 means we are AT player.
                                    }
                                }
                            }
                        }
                    }
                }

                // Apply Friction (only if not boomerang returning curved, which sets pos directly)
                const isCurvedReturning = bullet && bullet.isBoomerang && bullet.boomerangPath !== 'STRAIGHT' && bullet.boomerangState === 'RETURNING';

                if (!isCurvedReturning) {
                    motion.velocityX *= motion.friction;
                    motion.velocityY *= motion.friction;

                    // Stop if very slow
                    if (Math.abs(motion.velocityX) < 0.01) motion.velocityX = 0;
                    if (Math.abs(motion.velocityY) < 0.01) motion.velocityY = 0;

                    // Limit Speed
                    const speed = Math.sqrt(motion.velocityX * motion.velocityX + motion.velocityY * motion.velocityY);
                    if (speed > motion.maxSpeed) {
                        const scale = motion.maxSpeed / speed;
                        motion.velocityX *= scale;
                        motion.velocityY *= scale;
                    }

                    // Apply Velocity to Position
                    // Is Orbiting?
                    const isOrbiting = bullet && bullet.isBoomerang && bullet.boomerangPath !== 'STRAIGHT' && bullet.boomerangState === 'OUT';

                    if (!isOrbiting) {
                        transform.x += motion.velocityX * delta;
                        transform.y += motion.velocityY * delta;
                    }
                }
            }
        }
    }
}
