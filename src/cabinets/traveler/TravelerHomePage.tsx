import { TravelerBookingsPage } from "./TravelerBookingsPage";

/**
 * Opening /account goes straight into the user's Bookings view with a warm personal greeting —
 * no redundant intermediate "Traveler Dashboard" with duplicate shortcut cards.
 */
export function TravelerHomePage() {
  return <TravelerBookingsPage showGreeting />;
}
