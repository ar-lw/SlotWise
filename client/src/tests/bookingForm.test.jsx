import { describe, expect, test, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookingForm from '../components/BookingForm';
import AvailabilityGrid from '../components/AvailabilityGrid';
import { bookingService } from '../services/bookingService';
import { addDays, todayKey } from '../utils/dateTime';

vi.mock('../services/bookingService', () => ({
  bookingService: {
    create: vi.fn(),
    availability: vi.fn(),
  },
}));

const resource = {
  id: 'resource-1',
  name: 'Aurora Seminar Hall',
  openTime: '09:00',
  closeTime: '18:00',
};

const date = addDays(todayKey(), 5);

function renderForm(props = {}) {
  return render(
    <BookingForm
      resource={resource}
      date={date}
      onDateChange={() => {}}
      bookings={[]}
      {...props}
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('BookingForm', () => {
  test('rejects an end time before the start time', async () => {
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText(/start time/i), '12:00');
    await user.selectOptions(screen.getByLabelText(/end time/i), '11:00');
    await user.type(screen.getByLabelText(/purpose/i), 'Weekly project review');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText('End time must be after the start time')).toBeInTheDocument();
    expect(bookingService.create).not.toHaveBeenCalled();
  });

  test('shows a conflict for a window that another booking already covers', async () => {
    const user = userEvent.setup();
    renderForm({ bookings: [{ id: 'b1', startTime: '10:00', endTime: '11:00' }] });

    await user.selectOptions(screen.getByLabelText(/start time/i), '10:30');
    await user.selectOptions(screen.getByLabelText(/end time/i), '11:30');
    await user.type(screen.getByLabelText(/purpose/i), 'Weekly project review');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(
      await screen.findByText('Already booked from 10:00 to 11:00')
    ).toBeInTheDocument();
    expect(bookingService.create).not.toHaveBeenCalled();
  });

  test('submits a valid booking and clears the purpose', async () => {
    bookingService.create.mockResolvedValue({
      id: 'booking-1',
      date,
      startTime: '14:00',
      endTime: '15:00',
      status: 'confirmed',
    });
    const onBooked = vi.fn();
    const user = userEvent.setup();
    renderForm({ onBooked });

    await user.selectOptions(screen.getByLabelText(/start time/i), '14:00');
    await user.selectOptions(screen.getByLabelText(/end time/i), '15:00');
    await user.type(screen.getByLabelText(/purpose/i), 'Robotics club build session');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingService.create).toHaveBeenCalledWith({
        resourceId: resource.id,
        date,
        startTime: '14:00',
        endTime: '15:00',
        purpose: 'Robotics club build session',
      });
    });
    expect(onBooked).toHaveBeenCalledWith(expect.objectContaining({ id: 'booking-1' }));
    expect(screen.getByLabelText(/purpose/i)).toHaveValue('');
  });

  test('shows the server conflict message when the API rejects the slot', async () => {
    bookingService.create.mockRejectedValue({
      response: {
        status: 409,
        data: {
          success: false,
          message: 'That time overlaps an existing booking (10:00–11:00). Please choose another time.',
        },
      },
    });
    const user = userEvent.setup();
    renderForm();

    await user.selectOptions(screen.getByLabelText(/start time/i), '14:00');
    await user.selectOptions(screen.getByLabelText(/end time/i), '15:00');
    await user.type(screen.getByLabelText(/purpose/i), 'Robotics club build session');
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/overlaps an existing booking/i)).toBeInTheDocument();
  });
});

describe('AvailabilityGrid', () => {
  const slots = [
    { startTime: '09:00', endTime: '09:30', status: 'available' },
    { startTime: '09:30', endTime: '10:00', status: 'booked' },
    { startTime: '10:00', endTime: '10:30', status: 'past' },
  ];

  test('disables booked and past slots', () => {
    render(<AvailabilityGrid slots={slots} />);

    expect(screen.getByRole('button', { name: /09:30 to 10:00 is booked/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /10:00 to 10:30 is in the past/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /09:00 to 09:30 is available/i })).toBeEnabled();
  });

  test('selects a free slot', async () => {
    const onSelectSlot = vi.fn();
    const user = userEvent.setup();
    render(<AvailabilityGrid slots={slots} onSelectSlot={onSelectSlot} />);

    await user.click(screen.getByRole('button', { name: /09:00 to 09:30 is available/i }));
    expect(onSelectSlot).toHaveBeenCalledWith(slots[0]);
  });
});
