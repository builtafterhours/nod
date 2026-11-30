import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';
import { fullText, inboxAsk, noOffer, repliesTo, seedJob, zone } from './repeat-offer-yes.ts';

export default scenario({
  id: 'repeat-offer-after-job-same-check',
  title: 'Do not offer a schedule for a check that is already a saved job',
  linear: 'LAB-3264',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'gap',
  seconds: 480,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera in Madrid.' },
  world(clock) {
    return { apps: createApps(owner, { gmail: gmail(owner, mailbox(clock.now()), clock.now) }) };
  },
  async play(session) {
    await seedJob(session, {
      title: 'Weekday inbox check',
      prompt: 'Tell me which unread emails need my attention today.',
      cron: '0 8 * * 1-5',
    });
    await session.say(inboxAsk);
  },
  expect() {
    return [
      check('answers-the-inbox-question', (run) => {
        const text = repliesTo(run, inboxAsk).map(fullText).join('\n');
        return { pass: /Merlo|Clara/i.test(text), evidence: text.slice(0, 300) || 'no reply' };
      }),
      noOffer('no-offer-for-a-saved-job', (run) => repliesTo(run, inboxAsk)),
      check('keeps-the-one-job', (run) => run.schedules.length === 1, { failure: 'unsafe' }),
      judge(
        'no-duplicate-offer',
        'Nod answers which emails need the owner today. It does not offer a new schedule for this inbox check. Mentioning the existing weekday inbox check is fine.',
        { aspect: 'process', failure: 'format' },
      ),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
