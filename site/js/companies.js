import companies from "../data/companies.js";
import jobs from "../data/jobs.js";
import states from "../data/states.js";
import { $, count, escapeHtml, hero, longDate, number, pay, searchable } from "./format.js";
import { places } from "./job-card.js";
import { answerTag, recordTag, verdict } from "./labels.js";

const PAGE_SIZE = 24;
const JOBS_IN_PANEL = 12;
const GOVERNMENT_LIST = "https://www.uscis.gov/tools/reports-and-studies/h-1b-employer-data-hub";

const names = Object.keys(companies)
  .sort((a, b) => companies[b].newWorkers - companies[a].newWorkers)
  .map((name) => ({ name, text: searchable(name) }));

let query = "";
let shown = PAGE_SIZE;

function matchingNames() {
  const wanted = searchable(query).trim();
  if (!wanted) return names.filter(({ name }) => companies[name].openJobs);
  const startsWith = names.filter(({ text }) => text.startsWith(wanted));
  const contains = names.filter(({ text }) => !text.startsWith(wanted) && text.includes(wanted));
  return [...startsWith, ...contains];
}

function companyCard({ name }) {
  const company = companies[name];
  const openJobs = company.openJobs ? count(company.openJobs, "open job") : "No open entry-level jobs";
  return `
    <button class="company-card" data-company="${escapeHtml(name)}">
      <h3>${escapeHtml(name)}</h3>
      <div class="tags">${recordTag(company)}${answerTag(company)}</div>
      <p>${count(company.newWorkers, "new visa worker")}<br>${openJobs}</p>
    </button>`;
}

function showCompanies() {
  const matches = matchingNames();
  const title = query.trim()
    ? `${number(matches.length)} ${matches.length === 1 ? "company" : "companies"}`
    : "Top visa employers with open entry-level jobs";
  $("#results").innerHTML = `
    <div class="results-head"><h2>${title}</h2></div>
    ${
      matches.length
        ? `<div class="company-grid">${matches.slice(0, shown).map(companyCard).join("")}</div>`
        : `<div class="empty">
            <p>We don’t have “${escapeHtml(query)}”. Check the spelling, or search the government’s own list.</p>
            <a class="button" href="${GOVERNMENT_LIST}" target="_blank" rel="noopener noreferrer">Open the USCIS list</a>
          </div>`
    }
    ${matches.length > shown ? '<button class="button more" data-more="companies">Show more companies</button>' : ""}`;
}

export function showMoreCompanies() {
  shown += PAGE_SIZE;
  showCompanies();
}

export function companiesPage() {
  shown = PAGE_SIZE;
  const intro =
    "Type a name. See how many visa workers it hired, what they do, what they earn and what its job posts say.";
  $("#page").innerHTML = `
    ${hero("Does this company sponsor?", intro)}
    <section class="wrap content">
      <form class="panel" role="search">
        <label class="search">Company name
          <input type="search" id="search" placeholder="Try Qualcomm" autocomplete="off">
        </label>
      </form>
      <div id="results"></div>
    </section>`;
  $("#search").value = query;
  $("#search").addEventListener("input", (event) => {
    query = event.target.value;
    shown = PAGE_SIZE;
    showCompanies();
  });
  showCompanies();
}

function fieldsSection(fields) {
  const rows = Object.entries(fields).sort(([, [a]], [, [b]]) => b - a);
  if (!rows.length) return "";
  const largest = rows[0][1][0];
  const bars = rows.map(
    ([field, [applications, usualPay]]) => `
      <li>
        <span>${field} (${number(applications)})</span>
        <span>${pay(usualPay)}</span>
        <div class="bar"><i style="width: ${Math.max(2, (applications / largest) * 100)}%"></i></div>
      </li>`,
  );
  return `
    <h3>What visa workers do there, and usual pay</h3>
    <ul class="rows">${bars.join("")}</ul>
    <p class="small">Pay is the middle value for all experience levels, so a first job often pays less.</p>`;
}

function statesSection(byState) {
  const list = Object.entries(byState).map(([code, total]) => `${states[code]?.name ?? code} (${number(total)})`);
  return list.length ? `<h3>Where they work</h3><p>${list.join(", ")}</p>` : "";
}

function answersSection({ answers, lastAnswer }) {
  const { yes, no, citizensOnly } = answers;
  const list = [yes && `${yes} said yes`, no && `${no} said no`, citizensOnly && `${citizensOnly} needed US citizens`];
  if (!lastAnswer) return "";
  return `
    <h3>What its entry-level posts said</h3>
    <p>${list.filter(Boolean).join(", ")}. Last note: ${longDate(lastAnswer)}.</p>`;
}

function jobsSection(name) {
  const open = jobs.filter((job) => job.company === name);
  if (!open.length) return "";
  const items = open.slice(0, JOBS_IN_PANEL).map(
    (job) => `
      <li>
        <a href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(job.title)}</a>
        <p class="small">${places(job)}</p>
      </li>`,
  );
  const all = `<button class="button" data-company-jobs="${escapeHtml(name)}">See all ${number(open.length)}</button>`;
  return `<h3>Open jobs</h3><ul class="list">${items.join("")}</ul>${open.length > JOBS_IN_PANEL ? all : ""}`;
}

function legalNamesSection(legalNames) {
  if (!legalNames.length) return "";
  return `<h3>Legal names we counted</h3><p class="small">${legalNames.map(escapeHtml).join("; ")}</p>`;
}

export function openCompany(name) {
  const company = companies[name];
  if (!company) return;
  const panel = $("#company-panel");
  const [style, message] = verdict(company);
  panel.innerHTML = `
    <div class="panel-head">
      <h2>${escapeHtml(name)}</h2>
      <button data-close aria-label="Close">✕</button>
    </div>
    <div class="panel-body">
      <p class="verdict verdict-${style}">${message}</p>
      ${company.university ? '<p class="small">Universities can file H-1B petitions without the yearly lottery.</p>' : ""}
      <div class="numbers">
        <div><b>${number(company.newWorkers)}</b><span>new visa workers approved, Oct 2023 to June 2026</span></div>
        <div><b>${number(company.applications)}</b><span>visa applications, Oct 2024 to Dec 2025</span></div>
        <div><b>${number(company.openJobs)}</b><span>open entry-level jobs now</span></div>
      </div>
      ${fieldsSection(company.fields)}
      ${statesSection(company.states)}
      ${answersSection(company)}
      ${jobsSection(name)}
      ${legalNamesSection(company.legalNames)}
    </div>`;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
