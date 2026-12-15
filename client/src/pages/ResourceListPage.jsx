import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import EmptyState from '../components/ui/EmptyState';
import Select from '../components/ui/Select';
import { SkeletonCards } from '../components/ui/Skeleton';
import ResourceCard from '../components/ResourceCard';
import { BuildingIcon, SearchIcon, XIcon } from '../components/icons';
import { resourceService } from '../services/resourceService';
import { toApiError } from '../services/api';
import { RESOURCE_CATEGORIES } from '../utils/bookingRules';
import { useAuth } from '../context/AuthContext';

export default function ResourceListPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Keep the URL in sync so a search can be shared or refreshed.
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    setSearchParams(params, { replace: true });
  }, [search, category, setSearchParams]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      resourceService
        .list({
          search: search.trim() || undefined,
          category: category || undefined,
          includeInactive: isAdmin && includeInactive ? 'true' : undefined,
        })
        .then((data) => {
          if (!cancelled) {
            setResources(data.resources);
            setError('');
          }
        })
        .catch((err) => {
          if (!cancelled) setError(toApiError(err).message);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, category, includeInactive, isAdmin]);

  const hasFilters = Boolean(search.trim() || category);

  return (
    <div>
      <PageHeader
        title="Browse resources"
        description="See what is available on campus, then open a resource to check its free slots."
        actions={
          isAdmin && (
            <Button as={Link} to="/admin/resources" variant="secondary">
              Manage resources
            </Button>
          )
        }
      />

      <div className="surface mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="resource-search" className="label">
            Search
          </label>
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="resource-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, location or description"
              className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
        </div>

        <Select
          label="Category"
          name="category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="sm:w-52"
          options={[
            { value: '', label: 'All categories' },
            ...RESOURCE_CATEGORIES.map((item) => ({ value: item, label: item })),
          ]}
        />

        {isAdmin && (
          <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(event) => setIncludeInactive(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Show inactive
          </label>
        )}

        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch('');
              setCategory('');
            }}
          >
            <XIcon className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {error && (
        <Alert tone="error" className="mb-6">
          {error}
        </Alert>
      )}

      {loading ? (
        <SkeletonCards count={6} className="h-20" />
      ) : resources.length === 0 ? (
        <div className="surface">
          <EmptyState
            icon={BuildingIcon}
            title={hasFilters ? 'No resources match your filters' : 'No resources yet'}
            description={
              hasFilters
                ? 'Try a different search term or clear the category filter.'
                : 'An administrator must add resources before members can book them.'
            }
            action={
              hasFilters ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setCategory('');
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                isAdmin && (
                  <Button as={Link} to="/admin/resources">
                    Add a resource
                  </Button>
                )
              )
            }
          />
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-ink-500">
            {resources.length} resource{resources.length === 1 ? '' : 's'} found
          </p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {resources.map((resource) => (
              <div key={resource.id} className={resource.isActive === false ? 'opacity-70' : ''}>
                <ResourceCard resource={resource} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
