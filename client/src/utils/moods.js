export const MOODS = [
  { value: 'great', label: 'Great', color: '#2f9e6e' },
  { value: 'good', label: 'Good', color: '#6fae4e' },
  { value: 'okay', label: 'Okay', color: '#c9a227' },
  { value: 'low', label: 'Low', color: '#c97b2f' },
  { value: 'rough', label: 'Rough', color: '#c14b4b' },
];

export function moodMeta(value) {
  return MOODS.find((mood) => mood.value === value) ?? null;
}
