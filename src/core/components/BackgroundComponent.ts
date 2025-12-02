export interface Star {
    x: number;
    y: number;
    size: number;
    brightness: number;
}

export interface StarLayer {
    speed: number;
    stars: Star[];
    color: number;
}

export class BackgroundComponent {
    public _type = 'background';
    public layers: StarLayer[] = [];
    public width: number;
    public height: number;

    constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
    }

    public addLayer(count: number, speed: number, color: number = 0xFFFFFF): void {
        const stars: Star[] = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                size: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.5
            });
        }
        this.layers.push({ speed, stars, color });
    }
}
