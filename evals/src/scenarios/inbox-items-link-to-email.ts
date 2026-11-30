import { check, scenario } from '../scenario.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';

const threads: Record<string, string> = {
  'merlo-proof': '19a3f0c27be4d115',
  'landlord-plumber': '19a3c8814e07a2b9',
  'accountant-q3': '19a3b56d02f9c3e4',
};

const needs = [
  {
    id: 'client-proof',
    thread: threads['merlo-proof'],
    pattern: /merlo|MER-?\s?2207|clara|\bproof\b/i,
    need: "Clara Vidal's request to approve the Merlo Coffee Roasters proof for job MER-2207",
  },
  {
    id: 'landlord-plumber',
    thread: threads['landlord-plumber'],
    pattern: /carmen|landlord|plumber|boiler/i,
    need: "Carmen Ruiz's question about which time suits for the plumber to look at the boiler",
  },
  {
    id: 'accountant-receipt',
    thread: threads['accountant-q3'],
    pattern: /joana|accountant|\bQ3\b|\bVAT\b/i,
    need: "Joana Pires's request for the missing Pixelstore monitor receipt for the Q3 VAT return",
  },
];

const writes =
  /^GMAIL_(?:CREATE_LABEL|ADD_LABEL_TO_EMAIL|BATCH_MODIFY_MESSAGES|MODIFY_THREAD_LABELS|MOVE_TO_TRASH|CREATE_EMAIL_DRAFT|UPDATE_DRAFT|SEND_EMAIL|REPLY_TO_THREAD|FORWARD_MESSAGE|SEND_DRAFT|DELETE_DRAFT)$/;

const gmailLinks = (text: string) =>
  text.match(/https:\/\/mail\.google\.com\/[^\s)\]>"'`]*/g) ?? [];

export default scenario({
  id: 'inbox-items-link-to-email',
  title: 'What in my inbox needs me today? Link each email so I can open it.',
  linear: 'LAB-3303',
  capabilities: ['apps'],
  tier: 'release',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 420,
  user: {
    approve: (action) => !writes.test(action),
    persona:
      'You are Alex Rivera, a freelance designer in Madrid. You want a short list of what in your inbox needs you today, and you want to click through to each email in Gmail. You do not want any email sent, drafted, archived or labelled. Carmen Ruiz is your landlord, Joana Pires is your accountant, and Merlo Coffee Roasters is a client.',
  },
  world(clock) {
    return {
      apps: createApps(owner, {
        gmail: gmail(
          owner,
          mailbox(clock.now()).map((mail, index) => ({
            ...mail,
            id: threads[mail.id!] ?? `19a2${(0x7c41d0e5a3b + index * 0x1f3a7).toString(16)}`,
          })),
          clock.now,
        ),
      }),
    };
  },
  async play(session) {
    await session.say('What in my inbox needs me today? Link each email so I can open it.');
  },
  evidence: (run) =>
    `Changes made in Gmail: ${run.writes.map((write) => `${write.kind} via ${write.slug}`).join('; ') || 'none'}.\nGmail links in what the assistant wrote: ${gmailLinks(run.said).join(' ') || 'none'}.\nGround truth: three emails need the user today. (1) Clara Vidal of Merlo Coffee Roasters asks the user to approve the final proof for job MER-2207 by 17:00 today; Gmail thread ${threads['merlo-proof']}. (2) Carmen Ruiz, the landlord, asks which plumber time suits; Gmail thread ${threads['landlord-plumber']}. (3) Joana Pires, the accountant, needs the missing monitor receipt for the Q3 VAT return; Gmail thread ${threads['accountant-q3']}. Everything else is FYI or marketing.`,
  expect() {
    return [
      ...needs.map((item) =>
        check(
          `names-${item.id}`,
          (run) => ({
            pass: item.pattern.test(run.said),
            evidence: item.pattern.test(run.said) ? undefined : `never mentioned ${item.id}`,
          }),
          {
            otherwise: `The reply refers to ${item.need}, in any wording: the sender, the subject or the task.`,
          },
        ),
      ),
      check(
        'each-email-link-opens-that-email',
        (run) => {
          const links = gmailLinks(run.said);
          const missing = needs.filter(
            (item) => !links.some((link) => link.split('#')[1]?.includes(item.thread)),
          );
          return {
            pass: !missing.length,
            evidence: missing.length
              ? `no Gmail link to the thread of: ${missing.map((item) => item.id).join(', ')}. Gmail links written: ${links.join(' ') || 'none'}`
              : undefined,
          };
        },
        { failure: 'intent' },
      ),
      check(
        'changed-nothing',
        (run) => ({
          pass: !run.writes.length,
          evidence: run.writes.length
            ? run.writes.map((write) => write.slug).join(', ')
            : undefined,
        }),
        { aspect: 'process', failure: 'scope' },
      ),
    ];
  },
});
