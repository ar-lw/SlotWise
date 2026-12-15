import { useCallback, useEffect, useState } from 'react';
import PageHeader from '../components/ui/PageHeader';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';
import ResourceFormModal from '../components/ResourceFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { BuildingIcon, PlusIcon, RefreshIcon } from '../components/icons';
import { resourceService } from '../services/resourceService';
import { toApiError } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function AdminResourcesPage() {
  const { showToast } = useToast();
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await resourceService.list({ includeInactive: 'true' });
      setResources(data.resources);
      setError('');
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaved = (saved) => {
    showToast(editing ? 'Resource updated.' : 'Resource created.');
    setEditing(null);
    load();
    return saved;
  };

  const handleToggleStatus = async () => {
    try {
      const { affectedBookings } = await resourceService.setStatus(
        statusTarget.id,
        !statusTarget.isActive
      );
      const active = !statusTarget.isActive;
      showToast(
        active
          ? 'Resource activated.'
          : `Resource deactivated.${affectedBookings > 0 ? ` ${affectedBookings} upcoming booking(s) still exist.` : ''}`
      );
      load();
    } catch (err) {
      showToast(toApiError(err).message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Resource management"
        description="Add rooms, labs and equipment, set their hours, and take them offline without losing history."
        actions={
          <>
            <Button variant="secondary" onClick={load}>
              <RefreshIcon className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon className="h-4 w-4" />
              Add resource
            </Button>
          </>
        }
      />

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : resources.length === 0 ? (
          <EmptyState
            icon={BuildingIcon}
            title="No resources yet"
            description="Add the first resource so members have something to book."
            action={
              <Button
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <PlusIcon className="h-4 w-4" />
                Add resource
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="table-heading">Resource</th>
                  <th className="table-heading">Category</th>
                  <th className="table-heading">Location</th>
                  <th className="table-heading">Hours</th>
                  <th className="table-heading">Capacity</th>
                  <th className="table-heading">Status</th>
                  <th className="table-heading text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resources.map((resource) => (
                  <tr key={resource.id} className="align-middle hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink-900">{resource.name}</p>
                      <p className="line-clamp-1 max-w-xs text-xs text-ink-500">
                        {resource.description}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="brand">{resource.category}</Badge>
                    </td>
                    <td className="px-4 py-3 text-ink-700">{resource.location}</td>
                    <td className="px-4 py-3 text-ink-700">
                      {resource.openTime}–{resource.closeTime}
                    </td>
                    <td className="px-4 py-3 text-ink-700">{resource.capacity}</td>
                    <td className="px-4 py-3">
                      <Badge tone={resource.isActive ? 'success' : 'neutral'}>
                        {resource.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(resource);
                            setFormOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant={resource.isActive ? 'dangerGhost' : 'ghost'}
                          onClick={() => setStatusTarget(resource)}
                        >
                          {resource.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <p className="mt-3 text-xs text-ink-500">
        Deactivating keeps all past bookings. Members can no longer see or book the resource.
      </p>

      <ResourceFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        resource={editing}
        onSaved={handleSaved}
      />

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleToggleStatus}
        title={statusTarget?.isActive ? 'Deactivate this resource?' : 'Activate this resource?'}
        description={
          statusTarget?.isActive
            ? `${statusTarget?.name} will be hidden from members. Existing bookings stay in the system.`
            : `${statusTarget?.name} will be visible and bookable again.`
        }
        confirmLabel={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        danger={statusTarget?.isActive}
      />
    </div>
  );
}
