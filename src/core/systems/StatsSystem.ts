import { System } from '../ecs/System';
import { IEntityManager } from '../ecs/IEntityManager';
import { Entity } from '../ecs/Entity';
import { BaseStatsComponent } from '../components/BaseStatsComponent';
import { StatModifiersComponent, StatType, getStackingMode } from '../components/StatModifierComponent';
import { WeaponComponent } from '../components/WeaponComponent';
import { MotionComponent } from '../components/MotionComponent';
import { HealthComponent } from '../components/HealthComponent';
import { ShieldComponent } from '../components/ShieldComponent';
import { ExperienceComponent } from '../components/ExperienceComponent';

/**
 * StatsSystem calculates final stat values by applying all modifiers to base stats.
 * Runs each frame to support temporary buffs and real-time stat display.
 */
export class StatsSystem extends System {
    constructor(entityManager: IEntityManager) {
        super(entityManager);
    }

    public update(delta: number): void {
        const entities = this.entityManager.getAllEntities().filter(e => e.hasComponent('baseStats'));

        for (const entity of entities) {
            const baseStats = entity.getComponent<BaseStatsComponent>('baseStats');
            const modifiersComp = entity.getComponent<StatModifiersComponent>('statModifiers');
            if (!baseStats) continue;

            // If no modifiers component, create one
            if (!modifiersComp) {
                entity.addComponent(new StatModifiersComponent());
                continue;
            }

            // Update temporary modifiers and remove expired ones
            const expiredIds: string[] = [];
            for (const mod of modifiersComp.modifiers) {
                if (mod.temporary) {
                    mod.elapsed += delta / 60;
                    if (mod.elapsed >= mod.duration) {
                        expiredIds.push(mod.id);
                    }
                }
            }
            for (const id of expiredIds) {
                modifiersComp.removeById(id);
            }

            // Calculate and apply final values
            this.applyWeaponStats(entity, baseStats, modifiersComp);
            this.applyMotionStats(entity, baseStats, modifiersComp);
            this.applyHealthStats(entity, baseStats, modifiersComp);
            this.applyShieldStats(entity, baseStats, modifiersComp);
            this.applyExperienceStats(entity, baseStats, modifiersComp);
        }
    }

    private calculateFinalValue(
        baseValue: number,
        stat: StatType,
        modifiersComp: StatModifiersComponent
    ): number {
        const relevantMods = modifiersComp.getForStat(stat);
        if (relevantMods.length === 0) return baseValue;

        const stackingMode = getStackingMode(stat);

        switch (stackingMode) {
            case 'additive': {
                const totalBonus = relevantMods.reduce((sum, m) => sum + m.value, 0);
                return baseValue * (1 + totalBonus);
            }

            case 'multiplicative': {
                let remaining = 1;
                for (const mod of relevantMods) {
                    remaining *= (1 - mod.value);
                }
                return 1 - remaining;
            }

            case 'flat': {
                const totalFlat = relevantMods.reduce((sum, m) => sum + m.value, 0);
                return baseValue + totalFlat;
            }
        }
    }

    private applyWeaponStats(
        entity: Entity,
        baseStats: BaseStatsComponent,
        modifiersComp: StatModifiersComponent
    ): void {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (!weapon) return;

        weapon.damage = this.calculateFinalValue(baseStats.baseDamage, 'damage', modifiersComp);

        // Cooldown reduction - lower is better
        const cooldownBonus = modifiersComp.getForStat('cooldown').reduce((sum, m) => sum + m.value, 0);
        weapon.cooldown = baseStats.baseCooldown / (1 + cooldownBonus);

        weapon.bulletSpeed = this.calculateFinalValue(baseStats.baseBulletSpeed, 'bulletSpeed', modifiersComp);

        const newMaxAmmo = Math.floor(this.calculateFinalValue(baseStats.baseMaxAmmo, 'maxAmmo', modifiersComp));
        if (newMaxAmmo !== weapon.maxAmmo) {
            weapon.maxAmmo = newMaxAmmo;
            weapon.ammo = Math.min(weapon.ammo, weapon.maxAmmo);
        }

        const newMaxReserve = Math.floor(this.calculateFinalValue(baseStats.baseMaxReserveAmmo, 'maxReserveAmmo', modifiersComp));
        if (newMaxReserve !== weapon.maxReserveAmmo) {
            weapon.maxReserveAmmo = newMaxReserve;
            weapon.reserveAmmo = Math.min(weapon.reserveAmmo, weapon.maxReserveAmmo);
        }

        weapon.parallelShots = Math.floor(this.calculateFinalValue(baseStats.baseParallelShots, 'parallelShots', modifiersComp));
    }

    private applyMotionStats(
        entity: Entity,
        baseStats: BaseStatsComponent,
        modifiersComp: StatModifiersComponent
    ): void {
        const motion = entity.getComponent<MotionComponent>('motion');
        if (!motion) return;

        motion.maxSpeed = this.calculateFinalValue(baseStats.baseMaxSpeed, 'maxSpeed', modifiersComp);
    }

    private applyHealthStats(
        entity: Entity,
        baseStats: BaseStatsComponent,
        modifiersComp: StatModifiersComponent
    ): void {
        const health = entity.getComponent<HealthComponent>('health');
        if (!health) return;

        const newMax = Math.floor(this.calculateFinalValue(baseStats.baseMaxHP, 'maxHP', modifiersComp));
        if (newMax !== health.max) {
            const diff = newMax - health.max;
            health.max = newMax;
            if (diff > 0) {
                health.current += diff;
            }
            health.current = Math.min(health.current, health.max);
        }

        // Damage reduction (bounded)
        health.collisionDamageReduction = this.calculateFinalValue(
            baseStats.baseDamageReduction,
            'damageReduction',
            modifiersComp
        );
    }

    private applyShieldStats(
        entity: Entity,
        baseStats: BaseStatsComponent,
        modifiersComp: StatModifiersComponent
    ): void {
        const shield = entity.getComponent<ShieldComponent>('shield');
        if (!shield) return;

        const newMax = Math.floor(this.calculateFinalValue(baseStats.baseMaxShield, 'maxShield', modifiersComp));
        if (newMax !== shield.max) {
            const diff = newMax - shield.max;
            shield.max = newMax;
            if (diff > 0) {
                shield.current += diff;
            }
            shield.current = Math.min(shield.current, shield.max);
        }
    }

    private applyExperienceStats(
        entity: Entity,
        baseStats: BaseStatsComponent,
        modifiersComp: StatModifiersComponent
    ): void {
        const xp = entity.getComponent<ExperienceComponent>('experience');
        if (!xp) return;

        xp.pickupRadius = this.calculateFinalValue(baseStats.basePickupRadius, 'pickupRadius', modifiersComp);
    }
}
