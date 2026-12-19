import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import StatusBadge from '../components/StatusBadge';
import InlineAlert from '../components/InlineAlert';

const formatDate = (value) => value ? new Date(value).toLocaleString() : '—';

function Breakdown({ title, rows, labelKey }) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  if (!rows.length) return <section className="panel"><h2>{title}</h2><p className="muted">No deployment data yet.</p></section>;

  return (
    <section className="panel breakdown-panel">
      <h2>{title}</h2>
      <div className="breakdown-list">
        {rows.map((row) => (
          <div className="breakdown-row" key={row[labelKey]}>
            <span className="breakdown-label">{row[labelKey]}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(row.count / max) * 100}%` }} />
            </div>
            <strong>{row.count}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

function DeploymentList({ title, items, emptyText }) {
  return (
    <section className="panel dashboard-list-panel">
      <h2>{title}</h2>
      {!items.length ? <p className="muted">{emptyText}</p> : (
        <ul className="dashboard-list">
          {items.map((item) => (
            <li key={item._id}>
              <div className="dashboard-deployment-main">
                <strong>{item.service?.name || 'Unknown service'}</strong>
                <span>{item.version || 'No version'} · {item.environment}</span>
              </div>
              <div className="dashboard-deployment-meta">
                <StatusBadge value={item.status} />
                <time>{formatDate(item.createdAt)}</time>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await client.get('/dashboard/stats');
      setStats(data.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats, attempt]);

  if (loading && !stats) {
    return <div className="page-loading"><span className="spinner" /> Loading dashboard...</div>;
  }

  if (error && !stats) {
    return (
      <section className="content-page">
        <InlineAlert>{error}</InlineAlert>
        <button type="button" className="button-primary" onClick={() => setAttempt((value) => value + 1)}>Retry</button>
      </section>
    );
  }

  const hasServices = stats.totalServices > 0;
  const hasDeployments = stats.totalDeployments > 0;

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Dashboard</h1>
          <p className="page-subtitle">A snapshot of your service delivery.</p>
        </div>
        <button type="button" className="button-secondary" onClick={() => setAttempt((value) => value + 1)} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <InlineAlert>{error}</InlineAlert>}

      {!hasServices && (
        <div className="empty-callout">
          <h2>Start by adding a service</h2>
          <p>Your dashboard will show deployment activity once you have a service.</p>
          <Link className="button-primary link-button" to="/services">Create your first service</Link>
        </div>
      )}

      <div className="stat-grid">
        <article className="stat-card">
          <span>Total services</span>
          <strong>{stats.totalServices}</strong>
        </article>
        <article className="stat-card">
          <span>Total deployments</span>
          <strong>{stats.totalDeployments}</strong>
        </article>
      </div>

      <div className="dashboard-grid">
        <Breakdown title="Deployments by status" rows={stats.deploymentsByStatus || []} labelKey="status" />
        <Breakdown title="Deployments by environment" rows={stats.deploymentsByEnvironment || []} labelKey="environment" />
        <DeploymentList
          title="Recent deployments"
          items={stats.recentDeployments || []}
          emptyText={hasDeployments ? 'No recent deployments.' : 'Log your first deployment to see activity here.'}
        />
        <DeploymentList
          title="Latest deployment per service"
          items={stats.latestDeploymentPerService || []}
          emptyText={hasServices ? 'No deployments have been logged for your services.' : 'Add a service to get started.'}
        />
      </div>
    </section>
  );
}
