import type { Point } from "./connection-effect";

const DELAY_MS = 150;
const DURATION_MS = 460;

/** One thin ring spreading from a clear of more than five. Decoration only: never delays input. */
export class Shockwave {
    private ms = -DELAY_MS;
    private reach: number;

    constructor(
        private cells: ReadonlySet<number>,
        extra: number,
        private color: string,
    ) {
        this.reach = 1.5 + Math.min(3, extra) * 0.6;
    }

    /** Returns true once the ring has faded. */
    advance(dtMs: number): boolean {
        this.ms += dtMs;
        return this.ms >= DURATION_MS;
    }

    draw(ctx: CanvasRenderingContext2D, centers: readonly (Point | null)[], radius: number) {
        if (this.ms <= 0) return;
        const t = this.ms / DURATION_MS;
        let x = 0;
        let y = 0;
        for (const index of this.cells) {
            x += centers[index]!.x / this.cells.size;
            y += centers[index]!.y / this.cells.size;
        }
        ctx.save();
        ctx.strokeStyle = this.color;
        ctx.globalAlpha = 0.45 * (1 - t) ** 1.5;
        ctx.lineWidth = Math.max(1, radius * 0.09 * (1 - t));
        ctx.beginPath();
        ctx.arc(x, y, radius * (0.6 + this.reach * (1 - (1 - t) ** 3)), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}
