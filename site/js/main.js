import { aboutPage } from "./about.js";
import { companiesPage, openCompany, showMoreCompanies } from "./companies.js";
import { $ } from "./format.js";
import { jobsPage, resetFilters, setFilter, showMoreJobs, toggleFilter } from "./jobs.js";
import { downloadSaved, isSaved, removeSaved, savedPage, setStatus, showCount, toggleSaved } from "./saved.js";
import { selectState, setMeasure, statesPage } from "./states.js";

const PAGES = {
  jobs: jobsPage,
  companies: companiesPage,
  states: statesPage,
  saved: savedPage,
  about: aboutPage,
};

function currentPage() {
  const name = location.hash.slice(1);
  return name in PAGES ? name : "jobs";
}

function showPage() {
  const page = currentPage();
  $("#company-panel").close();
  document.querySelectorAll("nav a").forEach((link) => {
    if (link.hash === `#${page}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  PAGES[page]();
  window.scrollTo(0, 0);
}

function showJobsFor(filters) {
  resetFilters(filters);
  if (currentPage() === "jobs") showPage();
  else location.hash = "jobs";
}

const ACTIONS = {
  company: (button) => openCompany(button.dataset.company),
  companyJobs: (button) => showJobsFor({ text: button.dataset.companyJobs }),
  close: () => $("#company-panel").close(),
  save: (button) => {
    toggleSaved(button.dataset.save);
    button.setAttribute("aria-pressed", isSaved(button.dataset.save));
    button.textContent = isSaved(button.dataset.save) ? "Saved" : "Save";
  },
  remove: (button) => removeSaved(button.dataset.remove),
  download: downloadSaved,
  filter: toggleFilter,
  clear: () => showJobsFor(),
  more: (button) => (button.dataset.more === "jobs" ? showMoreJobs() : showMoreCompanies()),
  state: (button) => selectState(button.dataset.state),
  stateJobs: (button) => showJobsFor({ state: button.dataset.stateJobs }),
  measure: (button) => setMeasure(button.dataset.measure),
};

document.addEventListener("click", (event) => {
  if (event.target === $("#company-panel")) event.target.close();
  const button = event.target.closest("button");
  const action = button && Object.keys(ACTIONS).find((name) => name in button.dataset);
  if (action) ACTIONS[action](button);
});

document.addEventListener("change", (event) => {
  const { select, status } = event.target.dataset;
  if (select) setFilter(select, event.target.value);
  if (status) setStatus(status, event.target.value);
});

document.addEventListener("submit", (event) => event.preventDefault());
window.addEventListener("hashchange", showPage);

showCount();
showPage();
