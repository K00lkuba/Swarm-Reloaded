import { Application, Ticker } from 'pixi.js';

export class GameLoop {
    private app: Application;
    private systems: ((delta: number) => void)[] = [];
    private isRunning: boolean = false;

    constructor(app: Application) {
        this.app = app;
    }

    public start(): void {
        if (this.isRunning) return;
        this.isRunning = true;

        // Use Pixi's Ticker for the loop
        this.app.ticker.add(this.update, this);
    }

    public stop(): void {
        if (!this.isRunning) return;
        this.isRunning = false;
        this.app.ticker.remove(this.update, this);
    }

    public addSystem(system: (delta: number) => void): void {
        this.systems.push(system);
    }

    private update(ticker: Ticker): void {
        if (!this.isRunning) return;

        // ticker.deltaTime is scaled (1 = 60fps). 
        // We might want seconds, so we can divide by 60 or use deltaMS
        const delta = ticker.deltaTime;

        for (const system of this.systems) {
            system(delta);
        }
    }
}
