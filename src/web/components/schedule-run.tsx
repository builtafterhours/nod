import { useRef, useState } from 'react';
import { scheduleRunLate, type ScheduleRunPresentation } from '../../shared/presentation';
import { appPages } from '../../shared/app-links';
import { describeModelFailure } from '../../shared/model-quota';
import { useAnalyticsView } from '../hooks/use-analytics-view';
import {
  analyticsForCurrentSession,
  captureAnalytics,
  type ScheduleNoticeKind,
} from '../lib/analytics';
import { ModelFailureInline } from './model-failure';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatTime, useDateFormat } from '../lib/date-format';
import { schedulesPath, uncertainScheduleMutation } from '../lib/schedule-reconciliation';
import { Check, CircleAlert, Play, Server } from './icons';
import { Button } from './ui';

function runs(count: number) {
  return `${count >= 100 ? '100 or more' : count} ${count === 1 ? 'run' : 'runs'}`;
}

function lateness(run: ScheduleRunPresentation) {
  const minutes = Math.round((Date.parse(run.startedAt) - Date.parse(run.dueAt)) / 60_000);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}

function skippedText(run: ScheduleRunPresentation) {
  const stopped = run.skipped.filter((skip) => skip.reason === 'stopped').length;
  const paused = run.skipped.length - stopped;
  return [
    stopped ? `${runs(stopped)} skipped while Nod was off or this computer was asleep.` : '',
    paused ? `${runs(paused)} skipped while the model was paused after failed requests.` : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function noticeKind(run: ScheduleRunPresentation): ScheduleNoticeKind {
  if (run.outcome === 'ran') return scheduleRunLate(run) ? 'ran_late' : 'ran_after_skips';
  return run.link === 'models'
    ? 'failed_model'
    : run.link === 'usage'
      ? 'failed_usage'
      : run.code
        ? 'failed_offline'
        : 'failed_other';
}

function RunNow({ run, onStarted }: { run: ScheduleRunPresentation; onStarted: () => void }) {
  const [state, setState] = useState<'idle' | 'busy'>('idle');
  const [error, setError] = useState('');
  const pending = useRef<{ requestId: string; expectedRevision: number } | null>(null);
  async function start() {
    setState('busy');
    setError('');
    const input = (pending.current ??= {
      requestId: crypto.randomUUID(),
      expectedRevision: run.revision,
    });
    const capture = analyticsForCurrentSession();
    try {
      await api(`${schedulesPath}/${encodeURIComponent(run.scheduleId)}/run`, {
        method: 'POST',
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(45_000),
      });
      pending.current = null;
      capture('schedule_notice_action', { kind: noticeKind(run), action: 'run_now' });
      onStarted();
    } catch (cause) {
      const uncertain = uncertainScheduleMutation(cause);
      if (!uncertain) pending.current = null;
      setError(
        uncertain
          ? `Could not confirm that the run started. ${errorMessage(cause)} Select Run now again to check or start the same run.`
          : errorMessage(cause),
      );
      setState('idle');
    }
  }
  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={state === 'busy'}
        onClick={() => void start()}
      >
        <Play size={14} aria-hidden="true" />
        {state === 'busy' ? 'Starting…' : 'Run now'}
      </Button>
      {error && (
        <p className="schedule-run-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function ScheduleRunTrack({ run }: { run: ScheduleRunPresentation }) {
  const format = useDateFormat();
  const zoned = { ...format, timeZone: run.timeZone };
  const [restarted, setRestarted] = useState(false);
  const kind = noticeKind(run);
  const root = useAnalyticsView<HTMLElement, 'schedule_notice_viewed'>(
    'schedule_notice_viewed',
    { kind },
    `${run.scheduleId}:${run.dueAt}`,
  );
  const followed = (action: 'models' | 'usage' | 'server') => () =>
    captureAnalytics('schedule_notice_action', { kind, action });
  const failed = run.outcome === 'failed';
  const late = scheduleRunLate(run);
  const day = (value: string | number) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: run.timeZone }).format(new Date(value));
  const time = (value: string) =>
    day(value) === day(Date.now())
      ? formatTime(value, zoned)
      : formatDateTime(value, format, { timeZone: run.timeZone, weekday: true });
  const skipped = skippedText(run);
  const settled = !failed || restarted;
  const attempt = `Due ${time(run.dueAt)}. ${late ? `Tried at ${time(run.startedAt)}, when Nod was running again. ` : ''}`;
  const modelFailure = failed && run.reason ? describeModelFailure(run.reason) : undefined;
  const headline = failed
    ? `${run.title} didn't run`
    : late
      ? `${run.title} ran late`
      : `${run.title} ran after skipped runs`;
  return (
    <section
      ref={root}
      className="schedule-run-track"
      data-outcome={settled ? 'ran' : 'failed'}
      aria-label={headline}
    >
      <header className="schedule-run-track-header">
        {settled ? (
          <Check size={16} aria-hidden="true" />
        ) : (
          <CircleAlert size={16} aria-hidden="true" />
        )}
        <span className="schedule-run-track-title">{headline}</span>
      </header>
      {failed ? (
        modelFailure ? (
          <div className="schedule-run-sentence">
            <ModelFailureInline failure={modelFailure} prefix={attempt} code={run.code} />
          </div>
        ) : (
          <p className="schedule-run-sentence">
            {attempt}
            {run.reason}
            {run.reason && !/[.!?]$/.test(run.reason) ? '.' : ''}
            {run.code && <code className="schedule-run-code">{run.code}</code>}
          </p>
        )
      ) : (
        late && (
          <p className="schedule-run-sentence">
            Due {time(run.dueAt)}, started {time(run.startedAt)}, {lateness(run)} late.
          </p>
        )
      )}
      {skipped && <p className="schedule-run-sentence schedule-run-sentence-quiet">{skipped}</p>}
      {settled ? (
        <p className="schedule-run-sentence schedule-run-sentence-quiet" role="status">
          {restarted ? 'It’s running now. ' : ''}You don’t need to do anything.
        </p>
      ) : (
        <div className="schedule-run-track-actions">
          {run.link !== 'usage' && <RunNow run={run} onStarted={() => setRestarted(true)} />}
          {run.link === 'server' && (
            <a
              className="schedule-run-hint"
              href="https://nod.n8n.io/docs/deploy/self-host/"
              target="_blank"
              rel="noreferrer"
              onClick={followed('server')}
            >
              <Server size={14} aria-hidden="true" />
              Keep schedules running while this computer sleeps
            </a>
          )}
          {run.link === 'models' && (
            <a className="schedule-run-hint" href="/settings/models" onClick={followed('models')}>
              Check the model in {appPages['/settings/models']}
            </a>
          )}
          {run.link === 'usage' && (
            <a className="schedule-run-hint" href="/usage" onClick={followed('usage')}>
              Raise or remove the limit in {appPages['/usage']}
            </a>
          )}
        </div>
      )}
    </section>
  );
}
