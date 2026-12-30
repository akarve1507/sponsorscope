import companies from "../data/companies.js";
import jobs from "../data/jobs.js";
import states from "../data/states.js";
import summary from "../data/summary.js";
import { $, count, daysOld, hero, longDate, number, option, searchable } from "./format.js";
import { jobCard } from "./job-card.js";
import { isSaved } from "./saved.js";

const PAGE_SIZE = 30;
const NO_FILTERS = {
  text: "",
  state: "",
  role: "",
  record: "",
  type: "",
  recent: false,
  university: false,
  hideNo: false,
};
const ROLES = ["Data", "Software", "Hardware", "Product", "Finance"];

let filters = { ...NO_FILTERS };
let shown = PAGE_SIZE;
let expanded = false;

const searchText = new Map(
  jobs.map((job) => {
    const stateNames = job.states.map((code) => states[code]?.name ?? code);
    return [job, searchable([job.company, job.title, ...job.places, ...stateNames].join(" "))];
  }),
);

function saidNo(job) {
  const { yes, no } = companies[job.company].answers;
  return job.answer === "no" || job.answer === "citizensOnly" || (no && !yes);
}

function matchesRecord(company) {
  return filters.record === "any" ? company.record !== "none" : !filters.record || company.record === filters.record;
}

function matchingJobs() {
  const words = searchable(filters.text).split(/\s+/);
  return jobs.filter((job) => {
    const company = companies[job.company];
    return (
      (!filters.state || job.states.includes(filters.state)) &&
      (!filters.role || job.role === filters.role) &&
      (!filters.type || job.type === filters.type) &&
      (!filters.recent || daysOld(job.posted) <= 7) &&
      (!filters.university || company.university) &&
      (!filters.hideNo || !saidNo(job)) &&
      matchesRecord(company) &&
      words.every((word) => searchText.get(job).includes(word))
    );
  });
}

function saveButton(job) {
  const saved = isSaved(job.id);
  return `<button class="button" data-save="${job.id}" aria-pressed="${saved}">${saved ? "Saved" : "Save"}</button>`;
}

function chip(filter, value, label) {
  return `<button type="button" class="chip" data-filter="${filter}" data-value="${value}"
    aria-pressed="${filters[filter] === value}">${label}</button>`;
}

function stateOptions() {
  const listed = Object.entries(states)
    .filter(([, state]) => state.openJobs)
    .sort(([, a], [, b]) => a.name.localeCompare(b.name));
  return [
    option("", "All states", filters.state),
    option("Remote", "Remote in the US", filters.state),
    ...listed.map(([code, state]) => option(code, `${state.name} (${number(state.openJobs)})`, filters.state)),
  ].join("");
}

function recordOptions() {
  return [
    option("", "Any", filters.record),
    option("often", "Hires visa workers often", filters.record),
    option("any", "Any visa record", filters.record),
    option("none", "No record found", filters.record),
  ].join("");
}

function showResults() {
  const matches = matchingJobs();
  const active = Object.keys(filters).filter((name) => name !== "text" && filters[name]).length;
  $("#more-filters").textContent = expanded ? "Fewer filters" : active ? `Filters (${active})` : "More filters";
  $("#results").innerHTML = `
    <div class="results-head">
      <h2>${count(matches.length, "job")}</h2>
      <span>Updated ${longDate(summary.updated)}</span>
    </div>
    ${
      matches.length
        ? `<ul class="list">${matches
            .slice(0, shown)
            .map((job) => jobCard(job, saveButton(job)))
            .join("")}</ul>`
        : `<div class="empty">
            <p>No jobs match these filters. Try another state, or clear the filters to see all ${number(jobs.length)} jobs.</p>
            <button class="button" data-clear>Clear filters</button>
          </div>`
    }
    ${matches.length > shown ? '<button class="button more" data-more="jobs">Show more jobs</button>' : ""}`;
}

export function showMoreJobs() {
  shown += PAGE_SIZE;
  showResults();
}

export function setFilter(name, value) {
  filters[name] = value;
  shown = PAGE_SIZE;
  showResults();
}

export function toggleFilter(button) {
  const { filter, value } = button.dataset;
  const wanted = value === "true" ? true : value;
  setFilter(filter, filters[filter] === wanted ? NO_FILTERS[filter] : wanted);
  document.querySelectorAll("[data-filter]").forEach((chipButton) => {
    chipButton.setAttribute("aria-pressed", String(filters[chipButton.dataset.filter]) === chipButton.dataset.value);
  });
}

export function resetFilters(changes = {}) {
  filters = { ...NO_FILTERS, ...changes };
  shown = PAGE_SIZE;
}

export function jobsPage() {
  const intro = `<b>${number(jobs.length)}</b> open entry-level jobs and internships in the US, checked against
    <b>${number(summary.applications)}</b> government visa records.`;
  $("#page").innerHTML = `
    ${hero("See who really sponsors, before you apply", intro)}
    <section class="wrap content">
      <form class="panel filters${expanded ? " expanded" : ""}" role="search">
        <label class="search">Job, company or city
          <input type="search" id="search" placeholder="Try data analyst" autocomplete="off">
        </label>
        <label>State<select data-select="state">${stateOptions()}</select></label>
        <button type="button" class="button" id="more-filters"></button>
        <label class="extra">Role
          <select data-select="role">
            ${option("", "All roles", filters.role)}${ROLES.map((role) => option(role, role, filters.role)).join("")}
          </select>
        </label>
        <label class="extra">Visa record<select data-select="record">${recordOptions()}</select></label>
        <div class="chips extra">
          ${chip("type", "Full-time", "Full-time")}
          ${chip("type", "Internship", "Internships")}
          ${chip("recent", true, "New this week")}
          ${chip("university", true, "Universities")}
          ${chip("hideNo", true, "Hide companies that said no")}
          <button type="button" class="chip plain" data-clear>Clear</button>
        </div>
      </form>
      <div id="results"></div>
    </section>`;
  $("#search").value = filters.text;
  $("#search").addEventListener("input", (event) => setFilter("text", event.target.value));
  $("#more-filters").addEventListener("click", () => {
    expanded = !expanded;
    $(".filters").classList.toggle("expanded", expanded);
    showResults();
  });
  showResults();
}
