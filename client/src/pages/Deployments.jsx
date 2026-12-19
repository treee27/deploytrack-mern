import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import FormField from '../components/FormField';
import InlineAlert from '../components/InlineAlert';

const environments = ['development', 'staging', 'production'];
const statuses = ['pending', 'in-progress', 'success', 'failed', 'rolled-back', 'cancelled'];
const initialForm = { service: '', environment: 'development', version: '', status: 'pending', notes: '' };
const initialEdit = { status: 'pending', notes: '' };

const formatDate = (value) => value
  ? new Date(value).toLocaleString()
  : '—';

export default function Deployments() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [services, setServices] = useState([]);
  const [servicesLoaded, setServicesLoaded] = useState(false);
  const [serviceError, setServiceError] = useState('');
  const [serviceAttempt, setServiceAttempt] = useState(0);
  const [filters, setFilters] = useState({ service: '', status: '', environment: '' });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [editForm, setEditForm] = useState(initialEdit);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setServiceError('');
    client.get('/services', { params: { limit: 50 } })
      .then(({ data }) => {
        if (active) setServices(data.items || []);
      })
      .catch((requestError) => {
        if (active) setServiceError(requestError.response?.data?.message || 'Unable to load services');
      })
      .finally(() => {
        if (active) setServicesLoaded(true);
      });
    return () => { active = false; };
  }, [serviceAttempt]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = Object.fromEntries(
      Object.entries({ ...filters, page: pagination.page, limit: pagination.limit })
        .filter(([, value]) => value !== '')
    );
    client.get('/deployments', { params })
      .then(({ data }) => {
        if (!active) return;
        setItems(data.items || []);
        setPagination(data.pagination);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to load deployments');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [filters, pagination.page, pagination.limit, reload]);

  const updateFilter = (event) => {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...initialForm, service: services[0]?._id || '' });
    setError('');
    setFormOpen(true);
  };

  const openEdit = (deployment) => {
    setEditing(deployment);
    setEditForm({ status: deployment.status, notes: deployment.notes || '' });
    setError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditing(null);
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setError('');
    if (form.notes.length > 500) {
      setError('Notes must be 500 characters or fewer');
      return;
    }

    setSubmitting(true);
    try {
      if (editing) {
        await client.patch(`/deployments/${editing._id}`, {
          status: editForm.status,
          notes: editForm.notes,
        });
        setSuccess('Deployment updated.');
      } else {
        if (!form.service) {
          setError('Select a service before logging a deployment');
          return;
        }
        await client.post('/deployments', {
          service: form.service,
          environment: form.environment,
          version: form.version,
          status: form.status,
          notes: form.notes,
        });
        setSuccess('Deployment logged.');
      }
      setFormOpen(false);
      setEditing(null);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save deployment');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await client.delete(`/deployments/${deleteTarget._id}`);
      setSuccess('Deployment deleted.');
      setDeleteTarget(null);
      setReload((value) => value + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete deployment');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'service', label: 'Service', render: (row) => row.service?.name || 'Unknown service' },
    { key: 'version', label: 'Version', render: (row) => row.version || '—' },
    { key: 'environment', label: 'Environment', render: (row) => <span className="capitalize">{row.environment}</span> },
    { key: 'status', label: 'Status', render: (row) => <StatusBadge value={row.status} /> },
    { key: 'notes', label: 'Notes', render: (row) => row.notes || '—' },
    { key: 'createdAt', label: 'Created', render: (row) => formatDate(row.createdAt) },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="row-actions">
          <button type="button" className="text-button" onClick={() => openEdit(row)}>Edit</button>
          <button type="button" className="text-button text-danger" onClick={() => setDeleteTarget(row)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Operations</p>
          <h1>Deployments</h1>
          <p className="page-subtitle">Track releases across your services.</p>
        </div>
        <button type="button" className="button-primary" onClick={openCreate} disabled={!servicesLoaded || !services.length}>
          Log deployment
        </button>
      </div>

      <InlineAlert type="success" onDismiss={() => setSuccess('')}>{success}</InlineAlert>
      <InlineAlert onDismiss={() => setError('')}>{error}</InlineAlert>
      {serviceError && (
        <div className="retry-row">
          <InlineAlert>{serviceError}</InlineAlert>
          <button type="button" className="button-secondary" onClick={() => setServiceAttempt((value) => value + 1)}>
            Retry services
          </button>
        </div>
      )}

      <div className="filter-bar">
        <FormField as="select" id="filter-service" label="Service" name="service" value={filters.service} onChange={updateFilter}>
          <option value="">All services</option>
          {services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
        </FormField>
        <FormField as="select" id="filter-status" label="Status" name="status" value={filters.status} onChange={updateFilter}>
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
        </FormField>
        <FormField as="select" id="filter-environment" label="Environment" name="environment" value={filters.environment} onChange={updateFilter}>
          <option value="">All environments</option>
          {environments.map((environment) => <option key={environment} value={environment}>{environment}</option>)}
        </FormField>
      </div>

      <div className="panel">
        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          emptyMessage="No deployments match these filters."
        />
        {!loading && pagination && (
          <Pagination page={pagination.page} pages={pagination.pages} onPageChange={(page) => setPagination((current) => ({ ...current, page }))} />
        )}
      </div>
      {!loading && items.length === 0 && servicesLoaded && services.length === 0 && (
        <div className="empty-callout">
          <h2>Add a service before logging deployments</h2>
          <p>Deployments are linked to a service in your workspace.</p>
          <Link className="button-primary link-button" to="/services">Go to services</Link>
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit deployment' : 'Log deployment'}
      >
        <form className="modal-form" onSubmit={submitForm}>
          <InlineAlert>{error}</InlineAlert>
          {editing ? (
            <>
              <FormField as="select" id="edit-status" label="Status" value={editForm.status} onChange={(event) => setEditForm((current) => ({ ...current, status: event.target.value }))} required>
                {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </FormField>
              <FormField as="textarea" id="edit-notes" label="Notes" value={editForm.notes} maxLength={500} onChange={(event) => setEditForm((current) => ({ ...current, notes: event.target.value }))} />
            </>
          ) : (
            <>
              <FormField as="select" id="new-service" label="Service" value={form.service} onChange={(event) => setForm((current) => ({ ...current, service: event.target.value }))} required>
                <option value="">Select a service</option>
                {services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
              </FormField>
              <FormField as="select" id="new-environment" label="Environment" value={form.environment} onChange={(event) => setForm((current) => ({ ...current, environment: event.target.value }))}>
                {environments.map((environment) => <option key={environment} value={environment}>{environment}</option>)}
              </FormField>
              <FormField id="new-version" label="Version" value={form.version} onChange={(event) => setForm((current) => ({ ...current, version: event.target.value }))} />
              <FormField as="select" id="new-status" label="Status" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
                {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </FormField>
              <FormField as="textarea" id="new-notes" label="Notes" value={form.notes} maxLength={500} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))} />
            </>
          )}
          <div className="dialog-actions">
            <button type="button" className="button-secondary" onClick={closeForm} disabled={submitting}>Cancel</button>
            <button type="submit" className="button-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save changes' : 'Log deployment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete deployment?"
        message="This deployment record will be permanently deleted."
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </section>
  );
}
