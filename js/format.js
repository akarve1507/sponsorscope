import summary from "../data/summary.js";

const DAY = 86400;
const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const $ = (selector) => document.querySelector(selector);
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => ENTITIES[character]);
export const number = (value) => value.toLocaleString("en-US");
export const count = (value, noun) => `${number(value)} ${noun}${value === 1 ? "" : "s"}`;
export const pay = (value) => `$${Math.round(value / 1000)}k`;

export const searchable = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export const longDate = (timestamp) =>
  new Date(timestamp * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export const daysOld = (timestamp) => Math.floor((summary.updated - timestamp) / DAY);

export function age(timestamp) {
  const days = daysOld(timestamp);
  if (days < 1) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 31) return `${days} days ago`;
  return days < 60 ? "A month ago" : `${Math.floor(days / 30)} months ago`;
}

export const option = (value, label, current) =>
  `<option value="${escapeHtml(value)}"${value === current ? " selected" : ""}>${escapeHtml(label)}</option>`;

export const hero = (title, text) => `
  <section class="hero">
    <div class="wrap">
      <h1>${title}</h1>
      <p>${text}</p>
    </div>
  </section>`;
