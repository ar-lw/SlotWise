import { useEffect, useState } from 'react';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Input from './ui/Input';
import Select from './ui/Select';
import Textarea from './ui/Textarea';
import Alert from './ui/Alert';
import { resourceService } from '../services/resourceService';
import { toApiError, fieldErrorsFrom } from '../services/api';
import { RESOURCE_CATEGORIES } from '../utils/bookingRules';

const EMPTY = {
  name: '',
  description: '',
  category: 'Seminar Hall',
  location: '',
  capacity: 30,
  openTime: '09:00',
  closeTime: '18:00',
};

/** Create/edit dialog used by the admin resource page. */
export default function ResourceFormModal({ open, onClose, resource, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(resource?.id);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError('');
    setForm(
      resource
        ? {
            name: resource.name,
            description: resource.description,
            category: resource.category,
            location: resource.location,
            capacity: resource.capacity,
            openTime: resource.openTime,
            closeTime: resource.closeTime,
          }
        : EMPTY
    );
  }, [open, resource]);

  const update = (field) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [field]: value }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters';
    if (form.description.trim().length < 5) next.description = 'Add a short description';
    if (!form.location.trim()) next.location = 'Location is required';
    if (!Number(form.capacity) || Number(form.capacity) < 1)
      next.capacity = 'Capacity must be 1 or more';
    if (form.closeTime <= form.openTime) next.closeTime = 'Closing time must be after opening time';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = { ...form, capacity: Number(form.capacity) };
      const saved = isEdit
        ? await resourceService.update(resource.id, payload)
        : await resourceService.create(payload);
      onSaved?.(saved);
      onClose();
    } catch (error) {
      const apiError = toApiError(error);
      setFormError(apiError.message);
      setErrors(fieldErrorsFrom(apiError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit resource' : 'Add a resource'}
      description="Members can book this resource inside its operating hours."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="resource-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Create resource'}
          </Button>
        </>
      }
    >
      <form id="resource-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <Alert tone="error">{formError}</Alert>}

        <Input
          label="Resource name"
          name="name"
          required
          value={form.name}
          error={errors.name}
          onChange={update('name')}
          placeholder="Aurora Seminar Hall"
        />

        <Textarea
          label="Description"
          name="description"
          required
          value={form.description}
          error={errors.description}
          onChange={update('description')}
          placeholder="What is in the room and what is it used for?"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            name="category"
            required
            value={form.category}
            error={errors.category}
            onChange={update('category')}
            options={RESOURCE_CATEGORIES.map((category) => ({ value: category, label: category }))}
          />
          <Input
            label="Location"
            name="location"
            required
            value={form.location}
            error={errors.location}
            onChange={update('location')}
            placeholder="Main Block, Floor 2"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Capacity"
            name="capacity"
            type="number"
            min="1"
            max="1000"
            required
            value={form.capacity}
            error={errors.capacity}
            onChange={update('capacity')}
          />
          <Input
            label="Opens at"
            name="openTime"
            type="time"
            required
            value={form.openTime}
            error={errors.openTime}
            onChange={update('openTime')}
          />
          <Input
            label="Closes at"
            name="closeTime"
            type="time"
            required
            value={form.closeTime}
            error={errors.closeTime}
            onChange={update('closeTime')}
          />
        </div>
      </form>
    </Modal>
  );
}
