import { Upgrade } from '../../../registers/UpgradeRegistry';
import { HealthComponent } from '../../../components/HealthComponent';

export const HullPlatingI: Upgrade = {
    id: 'hull_plating_1',
    name: 'Hull Plating I',
    description: '+25 Max HP',
    rarity: 'common',
    category: 'defense',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.max += 25;
            health.current += 25;
        }
    }
};

export const HullPlatingII: Upgrade = {
    id: 'hull_plating_2',
    name: 'Hull Plating II',
    description: '+25 Max HP',
    rarity: 'common',
    category: 'defense',
    requires: 'hull_plating_1',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.max += 25;
            health.current += 25;
        }
    }
};

export const HullPlatingIII: Upgrade = {
    id: 'hull_plating_3',
    name: 'Hull Plating III',
    description: '+25 Max HP',
    rarity: 'common',
    category: 'defense',
    requires: 'hull_plating_2',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.max += 25;
            health.current += 25;
        }
    }
};

export const ReinforcedHull: Upgrade = {
    id: 'hull_plating_branch_a',
    name: 'Reinforced Hull',
    description: '+50% Damage Reduction vs Collisions',
    rarity: 'common',
    category: 'defense',
    group: 'hull_plating_branch',
    requires: 'hull_plating_3',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.collisionDamageReduction = 0.5;
        }
    }
};

export const TankHull: Upgrade = {
    id: 'hull_plating_branch_b',
    name: 'Tank',
    description: '+75 Max HP',
    rarity: 'common',
    category: 'defense',
    group: 'hull_plating_branch',
    requires: 'hull_plating_3',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.max += 75;
            health.current += 75;
        }
    }
};

export const ReactiveArmor: Upgrade = {
    id: 'hull_plating_branch_c',
    name: 'Reactive Armor',
    description: 'Explode for 50 damage when hit',
    rarity: 'common',
    category: 'defense',
    group: 'hull_plating_branch',
    requires: 'hull_plating_3',
    apply: (entity) => {
        const health = entity.getComponent<HealthComponent>('health');
        if (health) {
            health.reactiveArmor = true;
            health.reactiveArmorDamage = 50;
        }
    }
};
