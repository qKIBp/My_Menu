export type LocationConsentStatus = 'granted' | 'denied';

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

const LOCATION_CONSENT_STORAGE_KEY = 'mymenu_location_consent';

export function readLocationConsent(): LocationConsentStatus | null {
  try {
    const raw = localStorage.getItem(LOCATION_CONSENT_STORAGE_KEY);
    if (raw === 'granted' || raw === 'denied') return raw;
    return null;
  } catch {
    return null;
  }
}

export function writeLocationConsent(status: LocationConsentStatus | null): void {
  try {
    if (status === null) {
      localStorage.removeItem(LOCATION_CONSENT_STORAGE_KEY);
    } else {
      localStorage.setItem(LOCATION_CONSENT_STORAGE_KEY, status);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}
