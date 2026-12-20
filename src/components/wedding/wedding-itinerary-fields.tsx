"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import {
  ITINERARY_LIMITS, MAX_ITINERARY_EVENTS, addItineraryEvent, moveItineraryEvent, type WeddingItineraryEvent,
} from "@/core/wedding/itinerary";
import styles from "./wedding.module.css";

type EventUpdate = (events: WeddingItineraryEvent[]) => WeddingItineraryEvent[];
const fields = ["name", "date", "time", "venue"] as const;
const names = { name: "Ceremony name", date: "Date", time: "Time", venue: "Venue" };

export function WeddingItineraryFields({ events, issues, onChange }: {
  events: WeddingItineraryEvent[];
  issues: string[];
  onChange: (update: EventUpdate) => void;
}) {
  return <section className={styles.itinerary} aria-labelledby="wedding-itinerary-fields">
    <h3 id="wedding-itinerary-fields">Schedule</h3>
    <p className={styles.hint}>Add up to {MAX_ITINERARY_EVENTS} events. The card follows the order shown here.</p>
    {events.map((event, index) => {
      const row = "Event " + (index + 1);
      return <div key={event.id} className={styles.itineraryEvent} role="group" aria-label={row}>
        <div className={styles.itineraryEventHeader}>
          <h4>{row}</h4>
          <div className={styles.itineraryActions}>
            <button type="button" aria-label={"Move " + row + " up"} disabled={index === 0}
              onClick={() => onChange(current => moveItineraryEvent(current, index, -1))}><ArrowUp size={17} aria-hidden /></button>
            <button type="button" aria-label={"Move " + row + " down"} disabled={index === events.length - 1}
              onClick={() => onChange(current => moveItineraryEvent(current, index, 1))}><ArrowDown size={17} aria-hidden /></button>
          </div>
        </div>
        {fields.map(field => {
          const label = row + " " + field;
          const problem = issues.includes(label);
          const errorId = "wedding-itinerary-" + event.id + "-" + field + "-error";
          const input = {
            "aria-label": label,
            "aria-invalid": problem || undefined,
            "aria-describedby": problem ? errorId : undefined,
            value: event[field],
            onChange: (change: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
              const value = change.target.value;
              onChange(current => current.map(item => item.id === event.id ? { ...item, [field]: value } : item));
            },
          };
          return <label key={field} className={styles.field}>{names[field]}
            {field === "venue" ? <textarea {...input} rows={2} maxLength={ITINERARY_LIMITS.venue} /> :
              <input {...input} type={field === "date" ? "date" : "text"} maxLength={field === "date" ? undefined : ITINERARY_LIMITS[field]} />}
            {problem && <small id={errorId} className={styles.fieldError}>Shorten this field or reduce Text size.</small>}
          </label>;
        })}
        <button type="button" className={styles.textButton} aria-label={"Remove " + row} disabled={events.length === 1}
          onClick={() => onChange(current => current.length > 1 ? current.filter(item => item.id !== event.id) : current)}>Remove event</button>
      </div>;
    })}
    <button type="button" className={styles.secondaryAction} disabled={events.length >= MAX_ITINERARY_EVENTS}
      onClick={() => onChange(addItineraryEvent)}>Add event</button>
  </section>;
}

