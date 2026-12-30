import { count } from "./format.js";

export const RECORD_LABELS = {
  often: "Hires visa workers often",
  some: "Has hired visa workers",
  none: "No visa record found",
};

const POST_ANSWERS = {
  yes: "This post says yes",
  no: "This post says no sponsorship",
  citizensOnly: "This post needs a US citizen",
};

export const tag = (style, text) => `<span class="tag ${style}">${text}</span>`;

export const recordTag = (company) => tag(`record-${company.record}`, RECORD_LABELS[company.record]);

export function answerTag(company, answer) {
  if (answer) return tag(`answer-${answer}`, POST_ANSWERS[answer]);
  const { yes, no, citizensOnly } = company.answers;
  if (yes && no) return tag("answer-no", "Posts have said both yes and no");
  if (no) return tag("answer-no", `Said no in ${no === 1 ? "a past post" : `${no} past posts`}`);
  if (citizensOnly) return tag("answer-citizensOnly", "Some posts need US citizens");
  return yes ? tag("answer-yes", "Said yes in a past post") : "";
}

export function verdict(company) {
  const { yes, no, citizensOnly } = company.answers;
  const workers = `${count(company.newWorkers, "new visa worker")} in about three years`;
  if (no && company.record !== "none") {
    const posts = no === 1 ? "an entry-level post" : `${no} entry-level posts`;
    const mixed = yes ? " Other posts said yes." : "";
    return [
      "no",
      `This company hires visa workers, but ${posts} said <b>no sponsorship</b>.${mixed} Ask before you apply.`,
    ];
  }
  if (no) return ["no", "Its job posts have said <b>no sponsorship</b>, and we found no visa record."];
  if (citizensOnly && company.record !== "often") {
    return ["citizensOnly", "Some of its jobs are only for US citizens. Read each post carefully."];
  }
  if (company.record === "often") {
    const warning = citizensOnly ? " Some of its jobs still need US citizens." : "";
    return ["often", `<b>Good sign.</b> It hired ${workers}.${warning}`];
  }
  if (company.newWorkers) return ["some", `It has hired visa workers, but not many: ${workers}.`];
  if (company.applications) {
    return ["some", "It has filed visa applications, but we found no new visa workers approved."];
  }
  return ["none", "We found <b>no visa record</b> under this name. It may use a different legal name."];
}
