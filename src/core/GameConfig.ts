export const GameConfig = {
    Player: {
        Health: 100,
        Speed: 10,
        Acceleration: 0.5,
        Friction: 0.95,
        ColliderRadius: 15,
        Weapon: {
            Damage: 20,
            BulletSpeed: 15,
            MaxAmmo: 10,
            Cooldown: 150,
            ReserveAmmo: 100
        }
    },
    Enemies: {
        Tank: {
            Speed: 1.5,
            Health: 25,
            Damage: 20,
            Radius: 20,
            Color: 0x0000ff,
            Weapon: { Damage: 7.5, Speed: 20, Cooldown: 3000 }
        },
        Swarmer: {
            Speed: 4,
            Health: 1,
            Damage: 5,
            Radius: 8,
            Color: 0xffa500
        },
        Grunt: {
            Speed: 3,
            Health: 5,
            Damage: 10,
            Radius: 12,
            Color: 0xff00ff,
            Weapon: { Damage: 5, Speed: 5, Cooldown: 2000 }
        },
        Scout: {
            Speed: 6,
            Health: 5,
            Damage: 8,
            Radius: 8,
            Color: 0xffff00
        },
        Sniper: {
            Speed: 2,
            Health: 5,
            Damage: 20,
            Radius: 10,
            Color: 0x00ffff,
            Weapon: { Damage: 15, Speed: 20, Cooldown: 4000 }
        },
        Dasher: {
            Speed: 4,
            Health: 8,
            Damage: 15,
            Radius: 10,
            Color: 0xff0000
        },
        Spitter: {
            Speed: 2.5,
            Health: 15,
            Damage: 8,
            Radius: 15,
            Color: 0x00ff00,
            Weapon: { Damage: 6, Speed: 8, Cooldown: 2500 }
        },
        Boss: {
            Speed: 2,
            Health: 100,
            Damage: 20,
            Radius: 40,
            Color: 0xAA0000,
            Gun: {
                Health: 25,
                Damage: 10,
                Radius: 15,
                Color: 0x555555,
                Weapon: { Damage: 10, Speed: 10, Cooldown: 2000, Burst: 3, Interval: 200 }
            }
        },
        Hydra: {
            Health: 100,
            RegenRate: 1, // HP per second
            RespawnTime: 5, // Seconds
            Radius: 25,
            Color: 0x00FF00, // Greenish
            Weapon: {
                Damage: 10,
                Speed: 5, // Starts slow
                Acceleration: 20, // Speeds up
                Cooldown: 1500
            }
        }
    },
    World: {
        BackgroundMultiplier: 2.5,
        StarLayers: [
            { count: 400, speed: 0.1, color: 0x555555 },
            { count: 80, speed: 0.12, color: 0xFF6666 },
            { count: 50, speed: 0.15, color: 0xFFAA00 },
            { count: 200, speed: 0.3, color: 0xAAAAAA },
            { count: 50, speed: 0.32, color: 0xFFFF00 },
            { count: 30, speed: 0.35, color: 0xFF4444 },
            { count: 100, speed: 0.5, color: 0xFFFFFF },
            { count: 30, speed: 0.52, color: 0xFFFF88 },
            { count: 15, speed: 0.55, color: 0xFF8888 }
        ]
    }
};
