/** Offsets are fractions of a hex radius; lift points up. Width and height scale the sprite. */
export interface Pose {
    x: number;
    lift: number;
    turn: number;
    width: number;
    height: number;
}

export const REST: Readonly<Pose> = { x: 0, lift: 0, turn: 0, width: 1, height: 1 };

export const SELECT_MS = 420;
export const LAND_MS = 240;
const SELECTED_LIFT = 0.1;
const SELECTED: Readonly<Pose> = { ...REST, lift: SELECTED_LIFT };

export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export const smooth = (t: number) => t * t * (3 - 2 * t);
const arc = (t: number) => Math.sin(clamp01(t) * Math.PI);

/** Keeps the sprite's area roughly constant, which reads as weight rather than resizing. */
function squash(stretch: number) {
    return { width: 1 - stretch * 0.85, height: 1 + stretch };
}

/** Crouch, jump, and settle in a raised pose that needs no further frames. */
export function selectPose(ms: number): Readonly<Pose> {
    const t = ms / SELECT_MS;
    if (t >= 1) return SELECTED;
    if (t < 0.2) return { ...REST, ...squash(-0.09 * smooth(t / 0.2)) };
    const u = (t - 0.2) / 0.8;
    const air = clamp01(u / 0.65);
    return {
        x: 0,
        lift: SELECTED_LIFT * smooth(air) + 0.24 * arc(air),
        turn: 0,
        ...squash(-0.09 * (1 - clamp01(u / 0.12)) + 0.08 * arc(u / 0.5) - 0.06 * arc((u - 0.65) / 0.35)),
    };
}

/** Up to five hops; long routes cover several cells per hop instead of taking longer. */
export function planHops(segments: number) {
    const stride = Math.max(1, Math.ceil(segments / 5));
    const hops = Math.ceil(segments / stride);
    return { stride, durationMs: Math.max(200, hops * (stride === 1 ? 80 : 100)) };
}

/** Accelerate out of the start and brake into the destination without stalling in between. */
export function travelEase(t: number): number {
    return t + (smooth(t) - t) * 0.6;
}

export function hopPose(distance: number, segments: number, stride: number, lean: number): Pose {
    const hop = Math.min(Math.floor(distance / stride), Math.ceil(segments / stride) - 1);
    const length = Math.min(stride, segments - hop * stride);
    const t = clamp01((distance - hop * stride) / length);
    return { x: 0, lift: 0.2 * arc(t), turn: lean, ...squash(-0.06 * Math.cos(t * Math.PI * 2)) };
}

export function landPose(ms: number): Readonly<Pose> {
    const t = ms / LAND_MS;
    if (t >= 1) return REST;
    return { ...REST, ...squash(-0.1 * Math.cos(t * Math.PI * 2.5) * (1 - t) ** 2) };
}

export function refusePose(t: number): Pose {
    const shake = Math.sin(t * Math.PI * 6) * (1 - t);
    return { ...REST, x: 0.12 * shake, turn: 0.07 * shake };
}
