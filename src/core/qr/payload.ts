export type PayloadType = "url" | "text" | "wifi" | "email" | "phone" | "sms" | "whatsapp" | "contact" | "upi";

export const PAYLOAD_LABELS: Record<PayloadType, string> = {
  url: "Website", text: "Plain text", wifi: "Wi-Fi", email: "Email", phone: "Phone", sms: "SMS",
  whatsapp: "WhatsApp", contact: "Contact card", upi: "UPI payment",
};

export type PayloadFields = { primary: string; secondary: string; message: string; security: string; hidden: boolean };
export const emptyPayload: PayloadFields = { primary: "", secondary: "", message: "", security: "WPA", hidden: false };

const escapeWifi = (value: string) => value.replace(/[\\;,:"]/g, "\\$&");
const escapeVCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[;,]/g, "\\$&");
const address = (value: string) => /^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(value);
const phoneNumber = (value: string) => {
  const clean = value.replace(/[ ()-]/g, "");
  if (!/^\+?[0-9]{5,15}$/.test(clean)) throw new Error("Enter a valid phone number, including country code where needed.");
  return clean;
};

export function webDestination(value: string) {
  try {
    const result = new URL(value);
    if (/^https?:$/.test(result.protocol) && !result.username && !result.password) return result;
  } catch {}
  return null;
}

export function buildPayload(type: PayloadType, input: PayloadFields): string {
  const primary = input.primary.trim();
  const secondary = input.secondary.trim();
  if (!primary) throw new Error("Enter the content you want to encode.");
  switch (type) {
    case "url": {
      const url = webDestination(primary);
      if (!url) throw new Error("Enter an HTTP or HTTPS address without embedded credentials.");
      return url.href;
    }
    case "text": return input.primary;
    case "wifi": {
      const security = input.security;
      if (!["WPA", "WEP", "nopass"].includes(security)) throw new Error("Choose a supported Wi-Fi security type.");
      if (security !== "nopass" && !input.secondary) throw new Error("Enter the Wi-Fi password.");
      return `WIFI:T:${security};S:${escapeWifi(input.primary)};${security === "nopass" ? "" : `P:${escapeWifi(input.secondary)};`}${input.hidden ? "H:true;" : ""};`;
    }
    case "email":
      if (!address(primary)) throw new Error("Enter a valid email address.");
      return `mailto:${encodeURIComponent(primary).replace(/%40/g, "@")}?subject=${encodeURIComponent(secondary)}&body=${encodeURIComponent(input.message)}`;
    case "phone": return `tel:${phoneNumber(primary)}`;
    case "sms": return `SMSTO:${phoneNumber(primary)}:${input.message}`;
    case "whatsapp": {
      const digits = phoneNumber(primary).replace(/^\+/, "");
      if (digits.startsWith("0")) throw new Error("Start the number with its country code.");
      return `https://wa.me/${digits}${input.message ? `?text=${encodeURIComponent(input.message)}` : ""}`;
    }
    case "contact":
      if (input.message && !address(input.message.trim())) throw new Error("Enter a valid contact email address.");
      return ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeVCard(primary)};;;;`, `FN:${escapeVCard(primary)}`,
        secondary ? `TEL;TYPE=CELL:${phoneNumber(secondary)}` : "", input.message ? `EMAIL:${escapeVCard(input.message.trim())}` : "", "END:VCARD"].filter(Boolean).join("\r\n");
    case "upi": {
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(primary) || !secondary) throw new Error("Enter a UPI ID and payee name.");
      const amount = input.message.trim();
      if (amount && (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)) throw new Error("Enter a positive INR amount with up to two decimals.");
      return `upi://pay?pa=${encodeURIComponent(primary)}&pn=${encodeURIComponent(secondary)}&cu=INR${amount ? `&am=${amount}` : ""}`;
    }
  }
}

export interface QrCsvRow { name: string; payload: string }
export function parseQrCsv(text: string): QrCsvRow[] {
  const rows: string[][] = [];
  const input = text.replace(/^\uFEFF/, "");
  let row: string[] = [];
  let cell = "";
  let quote = false;
  let closed = false;
  for (let index = 0; index <= input.length; index++) {
    const ch = input[index] ?? "\n";
    if (quote && index === input.length) throw new Error("The CSV has an unclosed quote.");
    if (quote) {
      if (ch === '"' && input[index + 1] === '"') { cell += '"'; index++; }
      else if (ch === '"') { quote = false; closed = true; }
      else cell += ch;
    } else if (ch === "," || ch === "\n" || ch === "\r") {
      row.push(cell);
      cell = "";
      closed = false;
      if (ch !== ",") {
        if (row.some(value => value.trim())) rows.push(row);
        row = [];
        if (ch === "\r" && input[index + 1] === "\n") index++;
      }
    } else if (ch === '"' && !cell && !closed) quote = true;
    else if (closed || ch === '"') throw new Error("Use standard CSV quoting. Double any quote inside a quoted field.");
    else cell += ch;
  }
  const header = rows.shift();
  if (header?.length !== 2 || header[0].trim().toLowerCase() !== "name" || header[1].trim().toLowerCase() !== "payload") throw new Error("The first CSV row must be name,payload.");
  if (!rows.length || rows.length > 60) throw new Error("Include 1–60 QR codes in the CSV.");
  return rows.map(([name, payload, extra], index) => {
    if (extra !== undefined || !name?.trim() || !payload?.trim()) throw new Error(`CSV line ${index + 2} needs a name and a payload.`);
    return { name: name.trim().slice(0, 80), payload };
  });
}
