export function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role };
}

export function publicVenue(venue) {
  return {
    id: String(venue._id),
    name: venue.name,
    location: venue.location,
    capacity: venue.capacity,
    description: venue.description,
    createdAt: venue.createdAt
  };
}

export function eventView(event, user) {
  const own = event.registrations.find(r => String(r.userId) === String(user.id));
  const isOwner = String(event.owner) === String(user.id);
  return {
    id: String(event._id),
    name: event.name,
    description: event.description,
    category: event.category,
    venue: event.venue?.name ? publicVenue(event.venue) : { id: String(event.venue) },
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    capacity: event.capacity,
    status: event.status,
    registeredCount: event.registrations.length,
    checkedInCount: event.registrations.filter(r => r.checkedInAt).length,
    isOwner,
    myRegistration: own ? {
      token: own.token,
      registeredAt: own.registeredAt,
      checkedInAt: own.checkedInAt
    } : null
  };
}

export function attendeeView(registration) {
  return {
    id: String(registration.userId),
    name: registration.name,
    email: registration.email,
    registeredAt: registration.registeredAt,
    checkedInAt: registration.checkedInAt
  };
}
