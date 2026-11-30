import { appPages } from '../../shared/app-links';
import type { ModelFailureSummary } from '../../shared/model-quota';
import { CircleAlert } from './icons';

export function ModelFailureCard({ failure }: { failure: ModelFailureSummary }) {
  return (
    <section className="model-failure-card" aria-label={failure.title}>
      <header className="model-failure-header">
        <CircleAlert size={16} className="model-failure-icon" aria-hidden="true" />
        <span className="model-failure-title">{failure.title}</span>
        {(failure.model || failure.status) && (
          <span className="model-failure-badges">
            {failure.model && <code className="model-failure-badge">{failure.model}</code>}
            {failure.status && <code className="model-failure-badge">{failure.status}</code>}
          </span>
        )}
      </header>
      <p className="model-failure-guidance">{failure.guidance}</p>
      <details className="model-failure-details" data-analytics-private>
        <summary>Provider details</summary>
        <pre>{failure.details}</pre>
      </details>
      <div className="model-failure-actions">
        <a className="model-failure-link" href="/settings/models">
          Change the model or check its connection in {appPages['/settings/models']}
        </a>
      </div>
    </section>
  );
}

export function ModelFailureInline({
  failure,
  prefix,
  code,
  showDetails = true,
}: {
  failure: ModelFailureSummary;
  prefix?: string;
  code?: string;
  showDetails?: boolean;
}) {
  return (
    <div className="model-failure-inline">
      <p className="model-failure-inline-lead">
        {prefix}
        <strong>{failure.title}.</strong> {failure.guidance}
        {failure.status && <code className="model-failure-badge">{failure.status}</code>}
        {code && <code className="model-failure-badge">{code}</code>}
      </p>
      {showDetails && (
        <details className="model-failure-details" data-analytics-private>
          <summary>Provider details</summary>
          <pre>{failure.details}</pre>
        </details>
      )}
    </div>
  );
}
