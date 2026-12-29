import { expect, test } from "@playwright/test";
import type { FrameLoop } from "../src/frame-loop";

declare global {
    interface Window {
        frameLoopTest: {
            loop: FrameLoop;
            paints: number;
            callbacks: number;
            rate: number;
            invalidateDuringPaint: boolean;
        };
    }
}

for (const [refreshHz, rate] of [
    [60, 60],
    [120, 60],
    [60, 30],
    [120, 30],
]) {
    test(`${rate} fps animation and no polling at rest on a ${refreshHz} Hz screen`, async ({ page }) => {
        await page.clock.install();
        await page.goto("/");
        await page.clock.runFor(1000);
        await page.evaluate(
            async ([hz, rate]) => {
                const moduleUrl = "/src/frame-loop.ts";
                const { FrameLoop }: typeof import("../src/frame-loop") = await import(moduleUrl);
                // Emulate display refresh independently of Playwright's fixed rAF clock.
                // Fake timers round down, so never deliver the same display frame twice.
                let delivered = 0;
                window.requestAnimationFrame = (callback) => {
                    const now = performance.now();
                    const frame = Math.max(delivered, Math.floor(now / (1000 / hz))) + 1;
                    const frameTime = (frame * 1000) / hz;
                    return window.setTimeout(
                        () => {
                            delivered = frame;
                            window.frameLoopTest.callbacks++;
                            callback(frameTime);
                        },
                        Math.max(1, frameTime - now),
                    );
                };
                window.cancelAnimationFrame = (id) => window.clearTimeout(id);
                const loop = new FrameLoop(() => {
                    const state = window.frameLoopTest;
                    state.paints++;
                    if (state.invalidateDuringPaint) {
                        state.invalidateDuringPaint = false;
                        loop.request();
                    }
                    return state.rate;
                });
                window.frameLoopTest = { loop, paints: 0, callbacks: 0, rate, invalidateDuringPaint: false };
                loop.request();
            },
            [refreshHz, rate],
        );
        await page.clock.runFor(1000);
        const counts = () =>
            page.evaluate(() => ({ paints: window.frameLoopTest.paints, callbacks: window.frameLoopTest.callbacks }));
        // Pause with a delayed frame pending: neither timers nor rAF may paint.
        // Count in the same step, because the installed clock also follows real time.
        const active = await page.evaluate(() => {
            const { loop, paints, callbacks } = window.frameLoopTest;
            loop.setPaused(true);
            return { paints, callbacks };
        });
        expect(active.paints).toBeGreaterThanOrEqual(rate * 0.93);
        expect(active.paints).toBeLessThanOrEqual(rate * 1.07);
        expect(active.callbacks).toBeLessThanOrEqual((active.paints + 1) * (refreshHz / rate));
        await page.clock.runFor(10000);
        expect(await counts()).toEqual(active);
        await page.evaluate(() => {
            const state = window.frameLoopTest;
            state.rate = 0;
            state.loop.setPaused(false);
            state.loop.setPaused(true); // also cancel an already queued rAF
        });
        await page.clock.runFor(1000);
        expect(await counts()).toEqual(active);

        // A burst of invalidations coalesces, and an invalidation during paint
        // survives even when the animation itself says it has finished.
        await page.evaluate(() => {
            const state = window.frameLoopTest;
            state.invalidateDuringPaint = true;
            state.loop.setPaused(false);
            for (let i = 0; i < 100; i++) state.loop.request();
        });
        await page.clock.runFor(100);
        const settled = await counts();
        expect(settled.paints - active.paints).toBe(2);
        await page.clock.runFor(10000);
        expect(await counts()).toEqual(settled);

        await page.evaluate(() => window.frameLoopTest.loop.request());
        await page.clock.runFor(20);
        expect((await counts()).paints).toBe(settled.paints + 1);
    });
}
