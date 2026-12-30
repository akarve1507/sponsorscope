import states from "../data/states.js";
import { $, count, escapeHtml, hero, number, pay } from "./format.js";

const MAP = [
  "AK .. .. .. .. .. .. .. .. .. ME",
  ".. .. .. .. .. .. .. .. .. VT NH",
  "WA ID MT ND MN IL WI MI NY RI MA",
  "OR NV WY SD IA IN OH PA NJ CT ..",
  "CA UT CO NE MO KY WV VA MD DE ..",
  ".. AZ NM KS AR TN NC SC DC .. ..",
  ".. .. .. OK LA MS AL GA .. .. ..",
  "HI .. .. TX .. .. .. .. FL .. ..",
];
const tiles = MAP.flatMap((line, row) =>
  line.split(" ").map((code, column) => ({ code, row: row + 1, column: column + 1 })),
).filter(({ code }) => code in states);

const MEASURES = {
  jobs: { label: "Open jobs", value: (state) => state.openJobs, format: number },
  applications: { label: "Visa applications", value: (state) => state.applications, format: number },
  pay: { label: "First-job data pay", value: (state) => state.entryPay.Data ?? 0, format: pay },
};

let selected = "CA";
let measure = "jobs";

function showMap() {
  const { value, format } = MEASURES[measure];
  const ordered = tiles.map(({ code }) => value(states[code])).sort((a, b) => a - b);
  $(".map").innerHTML = tiles
    .map(({ code, row, column }) => {
      const amount = value(states[code]);
      const shade = Math.ceil((ordered.lastIndexOf(amount) / (ordered.length - 1)) * 6);
      const label = `${states[code].name}, ${amount ? format(amount) : "not enough data"}`;
      return `<button class="shade-${amount ? shade : 0}" style="grid-area: ${row} / ${column}" data-state="${code}"
        aria-pressed="${code === selected}" aria-label="${label}">${code}</button>`;
    })
    .join("");
}

function showState() {
  const state = states[selected];
  const payRows = Object.entries(state.entryPay)
    .filter(([field]) => field !== "Other")
    .map(([field, usualPay]) => `<li><span>${field}</span><span>${pay(usualPay)}</span></li>`);
  const employers = state.topEmployers.map(([name, applications]) => {
    const safeName = escapeHtml(name);
    return `<li><button class="link" data-company="${safeName}">${safeName}</button><span>${number(applications)}</span></li>`;
  });
  $("#state").innerHTML = `
    <h2>${state.name}</h2>
    <div class="numbers">
      <div><b>${number(state.openJobs)}</b><span>open entry-level jobs</span></div>
      <div><b>${number(state.applications)}</b><span>visa applications, Oct 2024 to Dec 2025</span></div>
    </div>
    ${state.openJobs ? `<button class="button primary" data-state-jobs="${selected}">See ${count(state.openJobs, "job")}</button>` : ""}
    ${payRows.length ? `<h3>Usual pay in entry-level visa jobs</h3><ul class="rows">${payRows.join("")}</ul>` : ""}
    <h3>Top visa employers here</h3>
    <ul class="rows">${employers.join("")}</ul>`;
}

export function selectState(code) {
  selected = code;
  showMap();
  showState();
  if (window.innerWidth <= 860) $("#state").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

export function setMeasure(name) {
  measure = name;
  document.querySelectorAll("[data-measure]").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.measure === name);
  });
  showMap();
}

export function statesPage() {
  const chips = Object.entries(MEASURES).map(
    ([name, { label }]) =>
      `<button class="chip" data-measure="${name}" aria-pressed="${name === measure}">${label}</button>`,
  );
  const intro = "Press a state to see its open jobs, top visa employers and usual first-job pay.";
  $("#page").innerHTML = `
    ${hero("Which states have the jobs?", intro)}
    <section class="wrap content columns">
      <div class="panel">
        <div class="chips">${chips.join("")}</div>
        <div class="map"></div>
        <div class="scale">Lower<i></i>Higher</div>
      </div>
      <div class="panel" id="state"></div>
    </section>`;
  showMap();
  showState();
}
