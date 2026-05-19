import type { AirlineRef } from './flight';

/**
 * Vietnam-focused airline registry. The `ALL` sentinel is used by the search
 * UI's filter chip and means "no airline filter applied". Code intentionally
 * uses IATA codes to match what providers return.
 */
export const VIETNAM_AIRLINES: AirlineRef[] = [
  { code: 'VN', name: 'Vietnam Airlines' },
  { code: 'VJ', name: 'Vietjet Air' },
  { code: 'QH', name: 'Bamboo Airways' },
  { code: 'VU', name: 'Vietravel Airlines' },
  { code: 'BL', name: 'Pacific Airlines' },
];

export const AIRLINE_BY_CODE: Record<string, AirlineRef> = Object.fromEntries(
  VIETNAM_AIRLINES.map((a) => [a.code, a]),
);

export const POPULAR_AIRPORTS = [
  { code: 'SGN', city: 'Ho Chi Minh City' },
  { code: 'HAN', city: 'Hanoi' },
  { code: 'DAD', city: 'Da Nang' },
  { code: 'PQC', city: 'Phu Quoc' },
  { code: 'CXR', city: 'Nha Trang (Cam Ranh)' },
  { code: 'HPH', city: 'Hai Phong' },
  { code: 'VCA', city: 'Can Tho' },
  { code: 'HUI', city: 'Hue' },
  { code: 'DLI', city: 'Da Lat' },
  { code: 'VII', city: 'Vinh' },
  { code: 'BMV', city: 'Buon Ma Thuot' },
  { code: 'TBB', city: 'Tuy Hoa' },
  { code: 'UIH', city: 'Quy Nhon' },
];
