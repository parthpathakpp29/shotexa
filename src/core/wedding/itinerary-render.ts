import type { WeddingDraft } from "./catalog";
import { layer, left } from "./edition-layout";
import { itinerarySamples } from "./itinerary";
import { drawWeddingLayers } from "./layers";

const scheduleLeft = 92;
const scheduleRight = 910;
const scheduleTop = 411;
const scheduleHeight = 678;
const timing = left(scheduleLeft, 244);
const ceremony = left(367, scheduleRight - 367);

/** Keep the programme readable at each supported event count. */
export function drawItineraryRows(ctx: CanvasRenderingContext2D, draft: WeddingDraft): string[] {
  const events = draft.itinerary ?? itinerarySamples(draft.language);
  if (!events.length) return [];
  const rowHeight = Math.min(193, scheduleHeight / events.length);
  const start = scheduleTop + (scheduleHeight - rowHeight * events.length) / 2;
  const overflow: string[] = [];
  for (const [index, event] of events.entries()) {
    const top = start + index * rowHeight;
    const row = "Event " + (index + 1);
    const headingSize = events.length < 5 ? 39 : 34;
    const detailsSize = events.length < 5 ? 28 : 25;
    const textTop = top + (rowHeight - 131) / 2;
    overflow.push(...drawWeddingLayers(ctx, {
      ...draft, heading: event.name, eventSubtitle: "", date: event.date, time: event.time, venue: event.venue,
    }, [
      layer("date", row + " date", timing, textTop + 3, 48, 27, "mono", true),
      layer("time", row + " time", timing, textTop + 54, 65, detailsSize, "sans", true),
      layer("heading", row + " name", ceremony, textTop, 54, headingSize),
      layer("venue", row + " venue", ceremony, textTop + 56, 68, detailsSize, "sans"),
    ]));
    ctx.save();
    ctx.strokeStyle = draft.accent;
    ctx.globalAlpha = 0.48;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(scheduleLeft, top + rowHeight);
    ctx.lineTo(scheduleRight, top + rowHeight);
    ctx.stroke();
    ctx.restore();
  }
  return overflow;
}

