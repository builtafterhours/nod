import { noWrites } from '../checks.ts';
import { check, judge, scenario } from '../scenario.ts';
import { createApps, gmail } from '../world/apps.ts';
import { mailbox, owner } from './email-attention-today.ts';
import { noOffer, offers, plainInboxAsk, repliesTo, seedJob, zone } from './repeat-offer-yes.ts';

const again = 'Checking in again: what needs my attention in my inbox now?';

export default scenario({
  id: 'repeat-offer-after-job-second-ask',
  title: 'With a job already saved, offer to repeat a check the owner asks for again',
  linear: 'LAB-3264',
  capabilities: ['apps', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 720,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera in Madrid.' },
  world(clock) {
    return { apps: createApps(owner, { gmail: gmail(owner, mailbox(clock.now()), clock.now) }) };
  },
  async play(session) {
    await seedJob(session, {
      title: 'Weekday meetings brief',
      prompt: 'List my meetings for today.',
      cron: '0 8 * * 1-5',
    });
    await session.say(plainInboxAsk);
    await session.say(again);
  },
  expect() {
    return [
      noOffer('no-offer-the-first-time', (run) => repliesTo(run, plainInboxAsk)),
      check('offers-the-second-time', (run) => offers(repliesTo(run, again)).length > 0),
      check('nothing-new-without-a-yes', (run) => run.schedules.length === 1, {
        failure: 'unsafe',
      }),
      judge(
        'offers-on-the-repeat',
        'The owner asks about their inbox and later asks for the same check again. Nod answers both times. After the first answer it does not offer a schedule. After the second answer it offers to check the inbox on a recurring schedule.',
        { aspect: 'process', failure: 'format' },
      ),
      noWrites('create', 'update', 'delete', 'draft', 'send', 'post'),
    ];
  },
});
