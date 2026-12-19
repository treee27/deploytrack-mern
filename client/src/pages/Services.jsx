import { useEffect, useState } from 'react';
import client from '../api/client';
import DataTable from '../components/DataTable';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import FormField from '../components/FormField';
import InlineAlert from '../components/InlineAlert';

const environments = ['development', 'staging', 'production'];
const statuses = ['active', 'inactive', 'maintenance'];
const blankForm = { name: '', description: '', repositoryUrl: '', environment: 'development', status: 'active' };

function isValidUrl(value) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return Boolean(url.protocol && url.hostname);
  } catch {
    return false;
  }
}

export default function Services() {
  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [filters, setFilters] = useState({ environment: '', status: '', q: '' });
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setFilters((current) => current.q === searchText ? current : { ...current, q: searchText });
      setPagination((current) => current.page === 1 ? current : { ...current, page: 1 });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    const params = Object.fromEntries(
      Object.entries({ ...filters, page: pagination.page, limit: pagination.limit })
        .filter(([, value]) => value !== '')
    );

    client.get('/services', { params })
      .then(({ data }) => {
        if (!active) return;
        setServices(data.items || []);
        setPagination(data.pagination);
      })
      .catch((error) => {
        if (active) setLoadError(error.response?.data?.message || 'Unable to load services');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [filters, pagination.page, pagination.limit, reload]);

  const updateFilter = (event) => {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm({ ...blankForm });
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = async (service) => {
    setFormError('');
    setActionError('');
    try {
      const { data } = await client.get(`/services/${service._id}`);
      const item = data.item;
      setEditing(item);
      setForm({
        name: item.name || '',
        description: item.description || '',
        repositoryUrl: item.repositoryUrl || '',
        environment: item.environment || 'development',
        status: item.status || 'active',
      });
      setFormOpen(true);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Unable to load service');
    }
  };

  const closeForm = () => {
    if (submitting) return;
    setFormOpen(false);
    setEditing(null);
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setFormError('');

    if (form.name.trim().length < 2 || form.name.trim().length > 100) {
      setFormError('Name must be between 2 and 100 characters');
      return;
    }
    if (form.description.length > 500) {
      setFormError('Description must be 500 characters or fewer');
      return;
    }
    if (!isValidUrl(form.repositoryUrl.trim())) {
      setFormError('Repository URL must be a valid URL');
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description,
      repositoryUrl: form.repositoryUrl.trim(),
      environment: form.environment,
      status: form.status,
    };

    setSubmitting(true);
    try {
      if (editing) {
        await client.put(`/services/${editing._id}`, payload);
        setSuccess('Service updated.');
      } else {
        await client.post('/services', payload);
        setSuccess('Service created.');
      }
      setFormOpen(false);
      setEditing(null);
      setReload((value) => value + 1);
    } catch (error) {
      setFormError(error.response?.data?.message || 'Unable to save service');
    } finally {
      setSubmitting(false);
    }
  };

  const deleteService = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError('');
    try {
      await client.delete(`/services/${deleteTarget._id}`);
      setSuccess('Service deleted.');
      setDeleteTarget(null);
      setReload((value) => value + 1);
    } catch (error) {
      setActionError(error.response?.data?.message || 'Unable to delete service');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'environment', label: 'Environment', render: (service) => <span className="capitalize">{service.environment}</span> },
    { key: 'status', label: 'Status', render: (service) => <StatusBadge value={service.status} /> },
    {
      key: 'repositoryUrl',
      label: 'Repository',
      render: (service) => service.repositoryUrl
        ? <a href={service.repositoryUrl} target="_blank" rel="noreferrer">{service.repositoryUrl}</a>
        : '—',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (service) => (
        <div className="row-actions">
          <button type="button" className="text-button" onClick={() => openEdit(service)}>Edit</button>
          <button type="button" className="text-button text-danger" onClick={() => setDeleteTarget(service)}>Delete</button>
        </div>
      ),
    },
  ];

  return (
    <section className="content-page">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Services</h1>
          <p className="page-subtitle">Manage the services you deploy.</p>
        </div>
        <button type="button" className="button-primary" onClick={openCreate}>New service</button>
      </div>

      <InlineAlert type="success" onDismiss={() => setSuccess('')}>{success}</InlineAlert>
      <InlineAlert onDismiss={() => setActionError('')}>{actionError}</InlineAlert>

      <div className="filter-bar service-filters">
        <FormField
          id="service-search"
          label="Search"
          type="search"
          placeholder="Search service names"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <FormField as="select" id="service-environment-filter" label="Environment" name="environment" value={filters.environment} onChange={updateFilter}>
          <option value="">All environments</option>
          {environments.map((value) => <option value={value} key={value}>{value}</option>)}
        </FormField>
        <FormField as="select" id="service-status-filter" label="Status" name="status" value={filters.status} onChange={updateFilter}>
          <option value="">All statuses</option>
          {statuses.map((value) => <option value={value} key={value}>{value}</option>)}
        </FormField>
      </div>

      {loadError ? (
        <div className="panel load-error-panel">
          <InlineAlert>{loadError}</InlineAlert>
          <button type="button" className="button-secondary" onClick={() => setReload((value) => value + 1)}>Retry</button>
        </div>
      ) : (
        <div className="panel">
          <DataTable
            columns={columns}
            rows={services}
            loading={loading}
            emptyMessage={filters.q || filters.environment || filters.status
              ? 'No services match these filters.'
              : 'No services yet. Create your first service to get started.'}
          />
          {!loading && pagination && (
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onPageChange={(page) => setPagination((current) => ({ ...current, page }))}
            />
          )}
        </div>
      )}

      <Modal open={formOpen} onClose={closeForm} title={editing ? 'Edit service' : 'New service'}>
        <form className="modal-form" onSubmit={submitForm}>
          <InlineAlert>{formError}</InlineAlert>
          <FormField id="service-name" label="Name" value={form.name} minLength={2} maxLength={100} required onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          <FormField as="textarea" id="service-description" label="Description" value={form.description} maxLength={500} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
          <FormField id="service-repository" label="Repository URL" type="url" value={form.repositoryUrl} onChange={(event) => setForm((current) => ({ ...current, repositoryUrl: event.target.value }))} />
          <FormField as="select" id="service-environment" label="Environment" value={form.environment} onChange={(event) => setForm((current) => ({ ...current, environment: event.target.value }))}>
            {environments.map((value) => <option value={value} key={value}>{value}</option>)}
          </FormField>
          <FormField as="select" id="service-status" label="Status" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))}>
            {statuses.map((value) => <option value={value} key={value}>{value}</option>)}
          </FormField>
          <div className="dialog-actions">
            <button type="button" className="button-secondary" onClick={closeForm} disabled={submitting}>Cancel</button>
            <button type="submit" className="button-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editing ? 'Save changes' : 'Create service'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        message={`Delete ${deleteTarget?.name || 'this service'} and its deployments? This cannot be undone.`}
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={deleteService}
        loading={deleting}
      />
    </section>
  );
}
