import summary from "../data/summary.js";
import { $, hero, number } from "./format.js";

const source = (url, label) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;

export function aboutPage() {
  $("#page").innerHTML = `
    ${hero("How it works", "Every job is checked against the company’s visa history.")}
    <section class="wrap about">
      <h2>What I found</h2>
      <p class="finding">
        Big visa employers can still say no. Of ${summary.frequentSponsors} companies that hire visa workers often and gave a
        clear answer in an entry-level post, <b>${summary.saidNo} said “no sponsorship”</b> at least once.
      </p>
      <p>
        So a company’s history is not enough. That’s why this website shows the record and the job posts side by side.
      </p>
      <h2>Where the data comes from</h2>
      <ul>
        <li>
          <b>Visa applications:</b> ${number(summary.applications)} approved applications from
          ${number(summary.employerNames)} employer names, October 2024 to December 2025. US Department of Labor, through
          ${source("https://github.com/pranavongole/Project-00", "Pranav Ongole’s copy")} (CC BY 4.0).
        </li>
        <li>
          <b>New visa workers:</b> ${number(summary.newWorkers)} approvals, October 2023 to June 2026. US Citizenship and
          Immigration Services, through ${source("https://github.com/jbimard/jbimard.github.io", "this copy")}.
        </li>
        <li>
          <b>Jobs:</b> open job lists by ${source("https://github.com/SimplifyJobs/New-Grad-Positions", "Simplify")}. Notes on
          what posts say come from ${source("https://github.com/vanshb03/New-Grad-2027", "vanshb03’s list")}, written by
          volunteers.
        </li>
      </ul>
      <h2>What the labels mean</h2>
      <ul>
        <li><b>Hires visa workers often:</b> 25 or more new visa workers in about three years.</li>
        <li><b>Has hired visa workers:</b> at least one new worker or application.</li>
        <li><b>No visa record found:</b> nothing under this name.</li>
      </ul>
      <h2>What it can’t tell you</h2>
      <ul>
        <li>Past sponsorship is not a promise for your job.</li>
        <li>
          A company’s everyday name and legal name can differ, so some matches will be wrong or missing. Each company page
          lists the legal names it counted.
        </li>
        <li>Most job posts have no note about visas. Read the full post before you apply.</li>
      </ul>
    </section>`;
}
