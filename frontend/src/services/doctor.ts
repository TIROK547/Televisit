import api from './api';

export interface ScheduleSlot {
  id: string;
  doctor: string;
  doctor_name: string;
  start_datetime: string;
  end_datetime: string;
  duration_minutes: number;
  is_online: boolean;
  is_in_person: boolean;
  status: 'available' | 'booked' | 'completed' | 'cancelled';
  price: number;
  price_display: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSlotPayload {
  start_datetime: string;
  end_datetime: string;
  is_online: boolean;
  is_in_person: boolean;
  price?: number; // Optional: in cents. If not provided, uses doctor's profile default
  notes?: string;
}

export interface BulkSlotPayload {
  date: string;
  start_time: string;
  end_time: string;
  slot_duration: number;
  repeat_days?: number;
  is_online: boolean;
  is_in_person: boolean;
  price?: number; // Optional: in cents. If not provided, uses doctor's profile default
}

interface MySlotQuery {
  status?: string;
  time?: 'upcoming' | 'past';
  limit?: number;
}

const doctorAPI = {
  getMySlots: async (params: MySlotQuery = {}) => {
    const response = await api.get<ScheduleSlot[]>('/doctors/schedule/my-slots/', {
      params,
    });
    return response.data;
  },

  createSlot: async (payload: CreateSlotPayload) => {
    const response = await api.post<ScheduleSlot>('/doctors/schedule/create/', payload);
    return response.data;
  },

  bulkCreateSlots: async (payload: BulkSlotPayload) => {
    const response = await api.post<{ message: string; slots: ScheduleSlot[] }>(
      '/doctors/schedule/create/',
      payload
    );
    return response.data;
  },
};

export default doctorAPI;
export { doctorAPI };

