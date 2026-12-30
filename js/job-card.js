import companies from "../data/companies.js";
import { age, escapeHtml, pay } from "./format.js";
import { answerTag, recordTag, tag } from "./labels.js";

const PAY_FIELDS = {
  Data: "Data",
  Software: "Software",
  Hardware: "Engineering",
  Product: "Business",
  Finance: "Business",
};
const PLACES_SHOWN = 3;
const NO_RECORD = { record: "none", answers: {}, fields: {} };

export function places(job) {
  const more = job.places.length - PLACES_SHOWN;
  const shown = job.places.slice(0, PLACES_SHOWN).join("; ");
  return escapeHtml(more > 0 ? `${shown}; +${more} more` : shown);
}

function payTag(job, company) {
  const [applications, usualPay] = company.fields[PAY_FIELDS[job.role]] ?? [0];
  if (job.type !== "Full-time" || applications < 5) return "";
  return tag("record-none", `Visa jobs like this pay about ${pay(usualPay)}`);
}

export function jobCard(job, actions) {
  const company = companies[job.company] ?? NO_RECORD;
  const name = escapeHtml(job.company);
  const type = job.terms ? `${job.type}, ${job.terms}` : job.type;
  return `
    <li class="job">
      <h3>${escapeHtml(job.title)}</h3>
      <p class="details">
        <button class="link" data-company="${name}">${name}</button>
        <span>${places(job)}</span>
        <span>${escapeHtml(type)}</span>
        <span>${age(job.posted)}</span>
      </p>
      <div class="tags">
        ${recordTag(company)}
        ${answerTag(company, job.answer)}
        ${company.university ? tag("record-some", "University: no H-1B lottery") : ""}
        ${payTag(job, company)}
      </div>
      <div class="actions">
        ${actions}
        <a class="button primary" href="${escapeHtml(job.url)}" target="_blank" rel="noopener noreferrer">Apply</a>
      </div>
    </li>`;
}
