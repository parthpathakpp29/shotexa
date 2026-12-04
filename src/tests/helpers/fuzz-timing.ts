import { cpuUsage } from "node:process";

interface Sample { wallMs: number; cpuMs: number }
interface Clock { wallMs(): number; cpuMs(): number }
const clock: Clock = {
  wallMs: () => performance.now(),
  cpuMs: () => { const usage = cpuUsage(); return (usage.user + usage.system) / 1000; },
};

/** Keep the parser's budget distinct from time this shared host did not schedule it.
 * Only a wall-time overrun with CPU still in budget gets one confirmation, never
 * a retry loop. Both CPU-heavy work and a second wall-time overrun remain failures.
 */
export function measureFuzzCase(work: () => void, confirm: () => void, limitMs: number, timer: Clock = clock) {
  function measure(action: () => void): Sample {
    const wall = timer.wallMs(), cpu = timer.cpuMs();
    action();
    return { wallMs: timer.wallMs() - wall, cpuMs: timer.cpuMs() - cpu };
  }
  const first = measure(work);
  const confirmation = first.wallMs > limitMs && first.cpuMs <= limitMs ? measure(confirm) : undefined;
  const exceeded = first.cpuMs > limitMs || (confirmation
    ? confirmation.wallMs > limitMs || confirmation.cpuMs > limitMs
    : first.wallMs > limitMs);
  return { first, confirmation, exceeded };
}
