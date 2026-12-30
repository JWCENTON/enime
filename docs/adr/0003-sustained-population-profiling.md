# ADR 0003 — Sustained population profiling

Status: accepted for V0.9.4.1.

Profile active gameplay on the same renderer, resolution, device pixel ratio and seed. The development benchmark entry replaces authored wave timing with a target population and replenishes resolved drones using the normal spawn method. It retains actual flight steering, spatial separation, collision, shooting, terrain sampling, rendering and effects. Invulnerability only avoids terminating a load run; the benchmark does not reduce AI work or freeze entities. The measured population and visible count are recorded per frame. Elapsed requestAnimationFrame intervals are independent from capped simulation delta. CPU simulation and rendering/update submission intervals are measured separately with performance.now. GPU execution time and allocated VRAM are not directly measured. Raw samples are stored locally; compact summaries are committed.

Profiles currently differ only in pixel-ratio caps. At DPR 1 all caps resolve to 1, so a same-resolution comparison applies equally to those settings; this is not evidence of equivalent performance at phone DPR or different physical devices. Use the environment variables documented in PERFORMANCE.md to reproduce with other DPRs and settings.
