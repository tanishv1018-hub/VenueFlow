export const categories = ['Workshop', 'Conference', 'Meetup', 'Seminar', 'Club event', 'Other'];
export const dateFormat = value => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const weekdayDate = value => new Date(value).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const timeFormat = value => new Date(value).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const timeRange = event => timeFormat(event.startsAt) + ' – ' + timeFormat(event.endsAt);
export const percent = (n, total) => total ? Math.round(n / total * 100) : 0;
export function eventState(event) {
  if (event.status === 'cancelled') return 'Cancelled';
  if (new Date(event.endsAt) <= new Date()) return 'Ended';
  if (new Date(event.startsAt) <= new Date()) return 'In progress';
  if (event.registeredCount >= event.capacity) return 'Full';
  return 'Upcoming';
}
export function localDateTime(value) {
  const d = new Date(value);
  const pad = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes());
}
export const nextSlot = () => Math.ceil((Date.now()+1800000)/1800000)*1800000;
