export const CATEGORIES = [
  { value: 'SALA_PROVA', label: 'Rehearsal room' },
  { value: 'SPAZIO_ESPOSITIVO', label: 'Exhibition space' },
  { value: 'TEATRO', label: 'Theater' },
];

export const CITIES = [
  { label: 'Milan', lat: 45.4642, lng: 9.19 },
  { label: 'Rome', lat: 41.9028, lng: 12.4964 },
  { label: 'Florence', lat: 43.7696, lng: 11.2558 },
  { label: 'Turin', lat: 45.0703, lng: 7.6869 },
  { label: 'Bologna', lat: 44.4949, lng: 11.3426 },
];

export function categoryLabel(value) {
  return CATEGORIES.find((item) => item.value === value)?.label || 'Space';
}
