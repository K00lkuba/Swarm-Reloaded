import { Upgrade } from '../../../registers/UpgradeRegistry';
import { WeaponComponent } from '../../../components/WeaponComponent';

export const CryoRounds: Upgrade = {
    id: 'cryo_rounds',
    name: 'Cryo Rounds',
    description: 'Bullets slow enemies by 50%',
    rarity: 'rare',
    category: 'offense',
    apply: (entity) => {
        const weapon = entity.getComponent<WeaponComponent>('weapon');
        if (weapon) {
            weapon.slowChance = 1.0; // 100% chance to slow
            weapon.slowAmount = 0.5; // 50% slower
        }
    }
};
