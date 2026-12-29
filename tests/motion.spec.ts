import { expect, test } from "@playwright/test";
import {
    hopPose,
    LAND_MS,
    landPose,
    planHops,
    REST,
    SELECT_MS,
    selectPose,
    travelEase,
    type Pose,
} from "../src/motion";

function expectClose(actual: Pose, expected: Pose) {
    for (const key of ["x", "lift", "turn", "width", "height"] as const)
        expect(actual[key], key).toBeCloseTo(expected[key], 1);
}

test("animated poses start and end where the still frames leave off", () => {
    expectClose(selectPose(0), REST);
    expectClose(selectPose(SELECT_MS - 1), selectPose(SELECT_MS));
    expect(selectPose(SELECT_MS).lift).toBeGreaterThan(0.05);
    expectClose(landPose(LAND_MS - 1), REST);
    expect(landPose(LAND_MS)).toEqual(REST);
});

test("hops touch down at the destination and long routes stay short", () => {
    for (const segments of [1, 2, 5, 6, 11, 30]) {
        const { stride, durationMs } = planHops(segments);
        expect(durationMs).toBeGreaterThanOrEqual(200);
        expect(durationMs).toBeLessThanOrEqual(500);
        expect(hopPose(0, segments, stride, 0).lift).toBeCloseTo(0);
        expect(hopPose(stride / 2, segments, Math.min(stride, segments), 0).lift).toBeGreaterThan(0.1);
        expect(hopPose(segments, segments, stride, 0).lift).toBeCloseTo(0);
    }
    expect(travelEase(0)).toBe(0);
    expect(travelEase(1)).toBeCloseTo(1);
});
