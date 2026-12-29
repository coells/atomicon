// Display frames land slightly early or late; half a 120 Hz frame separates the two cases.
const EARLY_MS = 4;

/** Demand-driven painting: sleep between animation frames, stop entirely at rest. */
export class FrameLoop {
    private frame: number | null = null;
    private deadline = 0;
    private dirty = false;
    private drawing = false;
    private paused = document.hidden;

    /** Return the frame rate needed from here, or 0 to sleep once this frame is on screen. */
    constructor(private paint: (now: number) => number) {}

    request() {
        this.dirty = true;
        if (!this.paused && !this.drawing) this.schedule();
    }

    setPaused(paused: boolean) {
        this.paused = paused;
        if (this.frame !== null) cancelAnimationFrame(this.frame);
        this.frame = null;
        this.deadline = 0;
        if (!paused) this.request();
    }

    private schedule() {
        this.frame ??= requestAnimationFrame(this.tick);
    }

    private tick = (now: number) => {
        this.frame = null;
        if (this.paused) return;
        // Faster displays skip frames here. A timer could oversleep and drop one at 60 Hz.
        if (now < this.deadline - EARLY_MS) {
            this.schedule();
            return;
        }
        this.dirty = false;
        this.drawing = true;
        let rate: number;
        try {
            rate = this.paint(now);
        } finally {
            this.drawing = false;
        }
        if (!this.paused && (rate > 0 || this.dirty)) {
            const interval = 1000 / (rate || 60);
            // Preserve the cadence when a display frame arrives slightly late,
            // but never catch up with a burst after a long stall.
            this.deadline = (this.deadline || now) + interval;
            if (this.deadline <= now) this.deadline = now + interval;
            this.schedule();
        } else {
            this.deadline = 0;
        }
    };
}
