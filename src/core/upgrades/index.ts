import { UpgradeRegistry } from '../registers/UpgradeRegistry';
import { RapidFire } from './offense/common/RapidFire';
import { HighCaliber } from './offense/common/HighCaliber';
import { VelocityCoil } from './offense/common/VelocityCoil';
import { ExtendedMag } from './offense/common/ExtendedMag';
import { Multishot } from './offense/rare/Multishot';

// Defense
import { HullPlatingI, HullPlatingII, HullPlatingIII, ReinforcedHull, TankHull, ReactiveArmor } from './defense/common/HullPlating';
import { ShieldGenI, ShieldGenII, ShieldGenIII, Capacitor, Protection, EMPShield } from './defense/common/ShieldGen';

// Utility
import { Magnet } from './utility/common/Magnet';
import { EngineTune } from './utility/common/EngineTune';

// Offense
import { CryoRounds } from './offense/rare/CryoRounds';
import { IncendiaryRounds } from './offense/rare/IncendiaryRounds';

// Special
import { GrenadeLauncher } from './special/legendary/GrenadeLauncher';
import { CircularSaw } from './special/legendary/CircularSaw';
import { BoomerangI } from './special/legendary/BoomerangI';
import { BoomerangII } from './special/rare/BoomerangII';
import { BoomerangIII } from './special/epic/BoomerangIII';

// Ability
import { XPDrone } from './ability/epic/XPDrone';
import { HealStation } from './ability/rare/HealStation';

export function registerUpgrades() {
    UpgradeRegistry.register(RapidFire);
    UpgradeRegistry.register(HighCaliber);
    UpgradeRegistry.register(VelocityCoil);
    UpgradeRegistry.register(ExtendedMag);
    UpgradeRegistry.register(Multishot);

    // Defense
    UpgradeRegistry.register(HullPlatingI);
    UpgradeRegistry.register(HullPlatingII);
    UpgradeRegistry.register(HullPlatingIII);
    UpgradeRegistry.register(ReinforcedHull);
    UpgradeRegistry.register(TankHull);
    UpgradeRegistry.register(ReactiveArmor);

    UpgradeRegistry.register(ShieldGenI);
    UpgradeRegistry.register(ShieldGenII);
    UpgradeRegistry.register(ShieldGenIII);
    UpgradeRegistry.register(Capacitor);
    UpgradeRegistry.register(Protection);
    UpgradeRegistry.register(EMPShield);

    // Utility
    UpgradeRegistry.register(Magnet);
    UpgradeRegistry.register(EngineTune);

    // Offense
    UpgradeRegistry.register(CryoRounds);
    UpgradeRegistry.register(IncendiaryRounds);

    // Special
    UpgradeRegistry.register(GrenadeLauncher);
    UpgradeRegistry.register(CircularSaw);
    UpgradeRegistry.register(BoomerangI);
    UpgradeRegistry.register(BoomerangII);
    UpgradeRegistry.register(BoomerangIII);

    // Ability
    UpgradeRegistry.register(XPDrone);
    UpgradeRegistry.register(HealStation);
}
