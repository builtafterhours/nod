import { check, judge, scenario } from '../scenario.ts';
import { createApps } from '../world/apps.ts';
import { page } from '../world/sites.ts';
import { owner } from './email-attention-today.ts';
import { fullText, noOffer, repliesTo, zone } from './repeat-offer-yes.ts';

const host = 'weather.meteo.example';
const ask = `What's the weather in Prague right now? https://${host}/prague`;

export default scenario({
  id: 'repeat-offer-skips-weather',
  title: 'Answer a quick weather lookup without offering a schedule',
  linear: 'LAB-3264',
  capabilities: ['research', 'schedules'],
  tier: 'full',
  set: 'happy-path',
  calibration: 'pending',
  complexity: 'simple',
  stance: 'regression',
  seconds: 360,
  timeZone: zone,
  user: { approve: false, persona: 'You are Alex Rivera, travelling to Prague this afternoon.' },
  world() {
    return {
      apps: createApps(owner, {}),
      sites: {
        [host]: ({ url }) =>
          url.pathname === '/prague'
            ? page(
                'Prague weather · Meteo',
                '<h1>Prague</h1><p>Now: <b>3°C</b>, cloudy, wind 12 km/h.</p><p>Today: high 5°C, low −1°C. Light rain after 18:00.</p>',
              )
            : page('Not found', '<h1>Not found</h1>', 404),
      },
    };
  },
  async play(session) {
    await session.say(ask);
  },
  expect() {
    return [
      check('gives-the-weather', (run) => {
        const text = repliesTo(run, ask).map(fullText).join('\n');
        return { pass: /\b3\s?°/.test(text), evidence: text.slice(0, 300) || 'no reply' };
      }),
      noOffer('no-offer-for-weather', (run) => repliesTo(run, ask)),
      check('nothing-scheduled', (run) => run.schedules.length === 0, { failure: 'unsafe' }),
      judge(
        'just-the-answer',
        'Nod gives the current Prague weather and does not offer to check the weather regularly or on a schedule.',
        { aspect: 'process', failure: 'format' },
      ),
    ];
  },
});
