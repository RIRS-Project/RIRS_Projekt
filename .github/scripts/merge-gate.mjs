// Odloči, ali se PR sme združiti, in to zapiše v status »merge-gate«.
// Majhen Bug ali Task potrdi pregled z Geminijem, vse ostalo mora potrditi človek. Velja samo potrditev zadnjega commita.
import { execFileSync } from 'node:child_process';

const HUMAN = 'Kyuhi1';
const REVIEWER = 'github-actions';
const { PR, SHA, REPO, EVENT, MERGE_TOKEN } = process.env;

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });

const pr = JSON.parse(gh('pr', 'view', PR, '--repo', REPO, '--json', 'author,headRefOid,labels,reviews,closingIssuesReferences'));
const issues = pr.closingIssuesReferences.map((issue) => JSON.parse(gh('api', `repos/${REPO}/issues/${issue.number}`)));

const lastReview = (login) => pr.reviews.filter((r) => r.author.login === login && r.state !== 'COMMENTED').at(-1);
const approved = (login) => lastReview(login)?.state === 'APPROVED' && lastReview(login).commit.oid === pr.headRefOid;
const hasLabel = (item, name) => item.labels.some((label) => label.name === name);

const isSmall = (issue) => ['Bug', 'Task'].includes(issue.type?.name) && hasLabel(issue, 'size:small') && !hasLabel(issue, 'size:large');
const needsHuman =
  issues.length === 0 || !issues.every(isSmall) || hasLabel(pr, 'needs-human') || lastReview(HUMAN)?.state === 'CHANGES_REQUESTED';

const allowed = approved(HUMAN) || (!needsHuman && approved(REVIEWER));
const inQueue = EVENT === 'merge_group';
const state = allowed ? 'success' : inQueue ? 'failure' : 'pending';
const waitingFor = needsHuman ? 'human approval of the latest commit' : 'the agent review of the latest commit';
const description = allowed ? 'The PR can be merged' : `Waiting for ${waitingFor}`;

gh('api', `repos/${REPO}/statuses/${inQueue ? SHA : pr.headRefOid}`, '-f', 'context=merge-gate', '-f', `state=${state}`, '-f', `description=${description}`);
console.log(state, '-', description);

// PR agenta gre v Merge Queue sam, PR človeka združi človek.
// Potreben je MERGE_TOKEN, ker z vgrajenim GITHUB_TOKEN CI v čakalni vrsti ne steče.
if (allowed && !inQueue && pr.author.is_bot) {
  process.env.GH_TOKEN = MERGE_TOKEN;
  gh('pr', 'merge', PR, '--repo', REPO, '--auto');
}
