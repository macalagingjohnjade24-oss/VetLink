import type { ImageSourcePropType } from 'react-native';
import type { LatLng } from '../lib/geo';

/** Types for the multi-clinic VetLink platform. */
export type ClinicService = {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  price: number;
};

export type Clinic = {
  id: string;
  name: string;
  city: string;
  area: string;
  address: string;
  distanceKm: number;
  rating: number;
  reviewCount: number;
  openNow: boolean;
  hoursLine: string;
  hoursNote: string;
  phone: string;
  email: string;
  description: string;
  services: ClinicService[];
  photo: ImageSourcePropType;
  /** Where the clinic is on the map; null when the clinic has not set it. */
  location: LatLng | null;
  featured: boolean;
  hasAvailability: boolean;
};

/**
 * Live catalogue cache: only approved, registered clinics load here.
 * It starts empty so no placeholder clinic is shown in the app.
 */
export const CLINICS: Clinic[] = [];

/** Service categories offered by the filter sheet. */
export const CLINIC_SERVICE_FILTERS = [
  { key: 'general consultation', label: 'General consultation' },
  { key: 'vaccination', label: 'Vaccination' },
  { key: 'dental', label: 'Dental care' },
  { key: 'grooming', label: 'Grooming' },
] as const;
