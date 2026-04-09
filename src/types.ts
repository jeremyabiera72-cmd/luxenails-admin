export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export interface Booking {
  id: string;
  fullName: string;
  contactNumber: string;
  email: string;
  facebook?: string;
  instagram?: string;
  service: string;
  price?: number;
  currency?: string;
  date: string;
  time: string;
  status: BookingStatus;
  notes: string;
  createdAt: any; // Firestore Timestamp
}

export interface TimeSlot {
  time: string;
  isAvailable: boolean;
  isBooked: boolean;
  capacity: number;
  currentBookings: number;
}

export interface Availability {
  date: string; // YYYY-MM-DD
  slots: (string | TimeSlot)[];
  isClosed: boolean;
}

export interface Service {
  id: string;
  name: string;
  price: number;
  currency: string;
  duration: string;
  description: string;
  isActive: boolean;
  image?: string;
}
