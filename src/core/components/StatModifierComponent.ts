import { Component } from '../ecs/Component';

/**
 * Stat types that can be modified.
 */
export type StatType =
    // Unbounded (additive stacking)
    | 'damage'
    | 'cooldown'      // Reduction, so lower is better
    | 'bulletSpeed'
    | 'maxAmmo'
    | 'maxReserveAmmo'
    | 'maxSpeed'
    | 'pickupRadius'
    // Counts (flat stacking)
    | 'maxHP'
    | 'maxShield'
    | 'parallelShots'
    // Bounded 0-100% (multiplicative stacking)
    | 'damageReduction'
    | 'statusResistance'
    | 'dodgeChance'
    | 'critChance'
    | 'lifesteal';

/**
 * How modifiers stack with each other.
 */
export type StackingMode = 'additive' | 'multiplicative' | 'flat';

/**
 * Determines the correct stacking mode for a stat type.
 */
export function getStackingMode(stat: StatType): StackingMode {
    switch (stat) {
        // Bounded stats use multiplicative
        case 'damageReduction':
        case 'statusResistance':
        case 'dodgeChance':
        case 'critChance':
        case 'lifesteal':
            return 'multiplicative';

        // Counts use flat
        case 'maxHP':
        case 'maxShield':
        case 'parallelShots':
            return 'flat';

        // Everything else is additive
        default:
            return 'additive';
    }
}

let modifierIdCounter = 0;

/**
 * A single stat modifier entry.
 */
export interface StatModifier {
    id: string;
    source: string;
    stat: StatType;
    value: number;
    temporary: boolean;
    duration: number;
    elapsed: number;
}

/**
 * Creates a new modifier with auto-generated ID.
 */
export function createModifier(
    source: string,
    stat: StatType,
    value: number,
    temporary: boolean = false,
    duration: number = 0
): StatModifier {
    return {
        id: `mod_${modifierIdCounter++}`,
        source,
        stat,
        value,
        temporary,
        duration,
        elapsed: 0,
    };
}

/**
 * Component that holds all stat modifiers for an entity.
 * Uses an array to support multiple modifiers.
 */
export class StatModifiersComponent implements Component {
    _type = 'statModifiers';

    modifiers: StatModifier[] = [];

    /**
     * Add a new modifier.
     */
    add(source: string, stat: StatType, value: number, temporary = false, duration = 0): StatModifier {
        const mod = createModifier(source, stat, value, temporary, duration);
        this.modifiers.push(mod);
        return mod;
    }

    /**
     * Remove a modifier by ID.
     */
    removeById(id: string): void {
        this.modifiers = this.modifiers.filter(m => m.id !== id);
    }

    /**
     * Remove all modifiers from a specific source (e.g., upgrade ID).
     */
    removeBySource(source: string): void {
        this.modifiers = this.modifiers.filter(m => m.source !== source);
    }

    /**
     * Get all modifiers for a specific stat.
     */
    getForStat(stat: StatType): StatModifier[] {
        return this.modifiers.filter(m => m.stat === stat);
    }
}
