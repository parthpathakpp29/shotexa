import { describe, expect, it } from "vitest";
import { measureFuzzCase } from "../../helpers/fuzz-timing";
function timer(wall: number[], cpu: number[]) {
  return { wallMs: () => wall.shift()!, cpuMs: () => cpu.shift()! };
}
describe("metadata fuzz timing guard", () => {
  it("accepts work within the unchanged budget without a confirmation", () => {
    let confirmations = 0;
    const result = measureFuzzCase(() => {}, () => { confirmations++; }, 500, timer([0, 12], [0, 10]));
    expect(result.exceeded).toBe(false); expect(confirmations).toBe(0);
  });
  it("confirms an isolated scheduler pause once against the same wall and CPU budget", () => {
    let confirmations = 0;
    const result = measureFuzzCase(() => {}, () => { confirmations++; }, 500, timer([0, 700, 800, 810], [0, 2, 2, 4]));
    expect(result.first.wallMs).toBe(700); expect(result.confirmation?.wallMs).toBe(10);
    expect(result.exceeded).toBe(false); expect(confirmations).toBe(1);
  });
  it("fails genuinely expensive parser work immediately without retrying", () => {
    let confirmations = 0;
    const result = measureFuzzCase(() => {}, () => { confirmations++; }, 500, timer([0, 700], [0, 550]));
    expect(result.exceeded).toBe(true); expect(confirmations).toBe(0);
  });
  it("fails repeated wall-time overruns and does not keep retrying", () => {
    let confirmations = 0;
    const result = measureFuzzCase(() => {}, () => { confirmations++; }, 500, timer([0, 700, 800, 1500], [0, 2, 2, 4]));
    expect(result.exceeded).toBe(true); expect(confirmations).toBe(1);
  });
  it("also rejects an expensive confirmation", () => {
    expect(measureFuzzCase(() => {}, () => {}, 500, timer([0, 700, 800, 1400], [0, 2, 2, 552])).exceeded).toBe(true);
  });
  it("keeps the exact 500 ms boundary", () => {
    expect(measureFuzzCase(() => {}, () => { throw Error("must not confirm"); }, 500, timer([0, 500], [0, 500])).exceeded).toBe(false);
  });
  it("never swallows an exception from the work or confirmation", () => {
    expect(() => measureFuzzCase(() => { throw Error("parser failure"); }, () => {}, 500, timer([0], [0]))).toThrow("parser failure");
    expect(() => measureFuzzCase(() => {}, () => { throw Error("confirmation failure"); }, 500, timer([0, 700, 800], [0, 2, 2]))).toThrow("confirmation failure");
  });
});
