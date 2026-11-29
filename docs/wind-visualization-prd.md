# Homepage wind visualization

[Issue #2](https://github.com/raycan/raycan.github.io/issues/2). Production: https://redcable.io/.

## What it should do

- Show modeled wind speed in mph for a fixed point in Minneapolis. Use a 16-point compass label and a vane that point **from** the source of the wind. Move the background particles **toward** where the air travels. A northwest wind points the vane northwest and moves particles southeast.
- Show **As of** followed by the reading time in Central Time. Include the local date for an older reading from a different day. Do not substitute wall-clock or fetch time for the reading time.
- Use the last valid reading on a failed refresh, labeled **Cached**. Use **Stale** once the reading is at least one hour old, even when the server responds successfully with the old data. When no usable reading is available, show **Wind unavailable** and no numeric wind value. Older responses must not replace newer valid data.
- Do not round missing values into zero. Validate units, timestamp, numeric fields and ranges. Gusts may be absent; use them only to vary the decorative motion, not as the displayed speed.
- Preserve the homepage-only experience and reduced-motion behavior. Make the weather text available to assistive technology while keeping the canvas and compass artwork decorative.

## Baseline and limits

The original homepage requested Open-Meteo current wind in mph, rounded the sustained speed, used the visitor's current clock as the timestamp, and animated the particles toward the source. A controlled failed refresh left a two-hour-old value visibly indistinguishable from live data. A measured current Open-Meteo read for Minneapolis was 11.9 mph at 317 degrees, with 18.6 mph gusts. The intended display is **NW · 12 mph** with the provider reading time, not a forced match to a different service. The animation is illustrative, not a map or measurement of gust speed.

## Acceptance

1. Replay the actual [Open-Meteo response](https://open-meteo.com/en/docs) through the deployed rendering code. Verify timestamp, rounding, source bearing and downwind travel. Test all cardinal bearings and a northwest case.
2. Test invalid or missing input, failed refresh before and after the cutoff, a successful yet stale response, regression to an older reading, and a cached reading from another day.
3. Check the home layout at phone/desktop sizes and under reduced motion. Then verify GitHub Pages serves the exact reviewed file at the public domain. Preserve other routes and the domain configuration.
