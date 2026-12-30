import { $, hero, option } from "./format.js";
import { RECORD_LABELS } from "./labels.js";
import companies from "../data/companies.js";
import jobs from "../data/jobs.js";
import { jobCard } from "./job-card.js";

const STORAGE_KEY = "sponsorscope-saved";
const STATUSES = ["Offer", "Interview", "Applied", "Saved", "Closed"];

let saved = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function store() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Private windows can block storage; the list then lasts until the page closes.
  }
  showCount();
}

export function showCount() {
  const total = Object.keys(saved).length;
  $("#saved-count").textContent = total;
  $("#saved-count").hidden = total === 0;
}

export const isSaved = (id) => id in saved;

export function toggleSaved(id) {
  if (isSaved(id)) {
    delete saved[id];
  } else {
    saved[id] = { status: "Saved", job: jobs.find((job) => job.id === id) };
  }
  store();
}

function entries() {
  return Object.values(saved).sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status));
}

function progress() {
  return STATUSES.map((status) => [entries().filter((entry) => entry.status === status).length, status])
    .filter(([total]) => total)
    .map(([total, status]) => `<b>${total}</b> ${status.toLowerCase()}`)
    .join(", ");
}

function controls({ status, job }) {
  const options = STATUSES.map((name) => option(name, name, status)).join("");
  return `
    <select data-status="${job.id}" aria-label="Status">${options}</select>
    <button class="button" data-remove="${job.id}">Remove</button>`;
}

export function savedPage() {
  const list = entries();
  $("#page").innerHTML = list.length
    ? `${hero("My list", `${progress()}. This list stays on this device only.`)}
      <section class="wrap content">
        <div class="panel"><button class="button" data-download>Download as a spreadsheet</button></div>
        <ul class="list">${list.map((entry) => jobCard(entry.job, controls(entry))).join("")}</ul>
      </section>`
    : `${hero("My list", "Save jobs and keep track of every application here.")}
      <section class="wrap content">
        <div class="empty">
          <p>Nothing here yet. Press Save on any job and it will wait for you here.</p>
          <a class="button primary" href="#jobs">Find jobs</a>
        </div>
      </section>`;
}

export function setStatus(id, status) {
  saved[id].status = status;
  store();
  savedPage();
}

export function removeSaved(id) {
  delete saved[id];
  store();
  savedPage();
}

// A leading = + - or @ would run as a formula in Excel.
const csvCell = (text) => `"${text.replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;

export function downloadSaved() {
  const header = ["Company", "Job", "Location", "Status", "Visa record", "Link"];
  const rows = entries().map(({ status, job }) => [
    job.company,
    job.title,
    job.places.join("; "),
    status,
    RECORD_LABELS[companies[job.company]?.record ?? "none"],
    job.url,
  ]);
  const text = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff", text], { type: "text/csv" }));
  link.download = "my-job-list.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}
