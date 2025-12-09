import { Upgrade } from '../../../registers/UpgradeRegistry';
import { AbilityComponent } from '../../../components/AbilityComponent';

export const HealStation: Upgrade = {
    id: 'ability_heal_station',
    name: 'Heal Station',
    description: 'Press E to deploy a healing zone. Cooldown: 60s.',
    rarity: 'rare',
    category: 'ability',
    apply: (entity) => {
        let ability = entity.getComponent<AbilityComponent>('ability');
        if (!ability) {
            ability = new AbilityComponent();
            entity.addComponent(ability);
        }
        ability.hasHealStation = true;
    }
};
