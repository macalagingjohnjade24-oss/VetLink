import { CLINICS, type Clinic, type ClinicService } from '../data/mockClinics';
import { requireSupabase } from '../lib/supabase';
import { offlineMode } from '../offline/offlineBackend';
import { mapClinic, mapClinicService, type ClinicRow, type ClinicServiceRow } from '../types/backend';
import { withDistances } from '../lib/geo';
import { locationService } from './locationService';

export type ServiceWithClinic = ClinicService & { clinicId: string; clinicName: string };

export type SortKey = 'nearest' | 'name' | 'availability';

export type ClinicFilters = {
  query: string;
  distanceKm: number | null;
  services: string[];
  openToday: boolean;
  hasAvailability: boolean;
  sort: SortKey;
};

export const emptyFilters: ClinicFilters = {
  query: '',
  distanceKm: null,
  services: [],
  openToday: false,
  hasAvailability: false,
  sort: 'nearest',
};

const matches = (haystack: string, needle: string) => haystack.toLowerCase().includes(needle.toLowerCase());

const serviceMatches = (clinic: Clinic, key: string) =>
  clinic.services.some((service) => service.name.toLowerCase().includes(key.toLowerCase()));

/** Normalises free text ("dental care") to the clinic service wording. */
const serviceKeyMatches = (clinic: Clinic, filterKey: string) =>
  filterKey === 'dental' ? serviceMatches(clinic, 'dental') : serviceMatches(clinic, filterKey);

export function applyFilters(clinics: Clinic[], filters: ClinicFilters): Clinic[] {
  const query = filters.query.trim();
  const filtered = clinics.filter((clinic) => {
    if (filters.distanceKm !== null && clinic.distanceKm > filters.distanceKm) return false;
    if (filters.openToday && !clinic.openNow) return false;
    if (filters.hasAvailability && !clinic.hasAvailability) return false;
    if (filters.services.length && !filters.services.every((key) => serviceKeyMatches(clinic, key))) return false;
    if (query && !(matches(clinic.name, query) || matches(clinic.area, query) || clinic.services.some((s) => matches(s.name, query))))
      return false;
    return true;
  });

  const sorted = [...filtered];
  if (filters.sort === 'nearest') sorted.sort((a, b) => a.distanceKm - b.distanceKm);
  if (filters.sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
  if (filters.sort === 'availability')
    sorted.sort((a, b) => Number(b.hasAvailability) - Number(a.hasAvailability) || a.distanceKm - b.distanceKm);
  return sorted;
}

export const sortLabel = (sort: SortKey) =>
  sort === 'nearest' ? 'Nearest first' : sort === 'name' ? 'Name (A–Z)' : 'Availability';

/** "Paws & Care Veterinary Clinic" → "Paws & Care" for compact record lines. */
export function shortClinicName(name: string): string {
  return name.replace(/\s+Veterinary Clinic$/, '').replace(/\s+Animal Clinic$/, '');
}

/** A fresh live catalogue is reused for this long so screens loading together share one request. */
const CATALOGUE_TTL_MS = 15_000;
let cachedAt = 0;
let pendingCatalogue: Promise<Clinic[]> | null = null;

/** Keeps `data/mockClinics`' CLINICS array pointing at the live catalogue (screens read it synchronously). */
function publish(clinics: Clinic[]): Clinic[] {
  CLINICS.length = 0;
  CLINICS.push(...clinics);
  return clinics;
}

/** Loads registered clinics (approved applications only) into the shared cache. */
async function loadCatalogue(): Promise<Clinic[]> {
  if (cachedAt && Date.now() - cachedAt < CATALOGUE_TTL_MS) return [...CLINICS];
  if (pendingCatalogue) return pendingCatalogue;

  const request = (async () => {
    const client = requireSupabase();
    const [{ data: clinicRows, error: clinicError }, { data: serviceRows, error: serviceError }] = await Promise.all([
      client.from('clinics').select('*').eq('status', 'approved').order('clinic_name'),
      client.from('clinic_services').select('*').eq('availability', 'available').order('price'),
    ]);
    if (clinicError) throw new Error(clinicError.message);
    if (serviceError) throw new Error(serviceError.message);

    const rows = (clinicRows ?? []) as ClinicRow[];
    const services = (serviceRows ?? []) as ClinicServiceRow[];
    const mapped = rows.map((row) => mapClinic(row, services));
    // Real distances from the owner when their position is known; otherwise the
    // distance stored on each clinic row stands.
    const located = withDistances(mapped, locationService.current() ?? (await locationService.quiet()));
    cachedAt = Date.now();
    return publish(located);
  })();

  pendingCatalogue = request;
  try {
    return await request;
  } finally {
    if (pendingCatalogue === request) pendingCatalogue = null;
  }
}

/** Registered clinics only. The offline demo shows no clinics. */
async function catalogue(): Promise<Clinic[]> {
  if (offlineMode.isActive()) {
    cachedAt = 0;
    return publish([]);
  }
  return loadCatalogue();
}

export const clinicService = {
  async list(): Promise<Clinic[]> {
    return [...(await catalogue())];
  },

  async discover(filters: ClinicFilters): Promise<Clinic[]> {
    return applyFilters(await catalogue(), filters);
  },

  async getById(id: string): Promise<Clinic | null> {
    if (!CLINICS.some((clinic) => clinic.id === id)) {
      await catalogue();
    }
    return CLINICS.find((clinic) => clinic.id === id) ?? null;
  },

  async getService(clinicId: string, serviceId: string): Promise<ClinicService | null> {
    const clinic = await this.getById(clinicId);
    return clinic?.services.find((service) => service.id === serviceId) ?? null;
  },

  /** Discovery "recently viewed" has no server-side history table; nearest clinics stand in. */
  async recentlyViewed(): Promise<Clinic[]> {
    const clinics = await catalogue();
    return [...clinics].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 2);
  },

  async featured(): Promise<Clinic[]> {
    const clinics = await catalogue();
    return clinics.filter((clinic) => clinic.featured);
  },

  async allServices(): Promise<ServiceWithClinic[]> {
    const clinics = await catalogue();
    return clinics.flatMap((clinic) =>
      clinic.services.map((service) => ({ ...service, clinicId: clinic.id, clinicName: clinic.name })),
    );
  },

  /** Kept for the home dashboard / notifications callers. */
  async nearby(): Promise<Clinic[]> {
    const clinics = await catalogue();
    return [...clinics].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 3);
  },
};
