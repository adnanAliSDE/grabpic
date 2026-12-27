import { eventRepository } from "../repositories/event-repository";
import type { AccessMode } from "../types/domain";
import { ApplicationError } from "../types/application-error";

export const eventService = {
  async createEvent(name: string, accessMode: AccessMode) {
    if (!name.trim()) {
      throw new ApplicationError("invalid_name", "Enter an event name.");
    }
    return eventRepository.create(name.trim(), accessMode);
  },

  joinEvent(joinCode: string) {
    return eventRepository.join(joinCode);
  },

  getEvent(eventId: string) {
    return eventRepository.get(eventId);
  },

  listMyEvents(offset: number, pageSize: number) {
    return eventRepository.listMine(offset, pageSize);
  },

  normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  },

  async addAllowedEmail(eventId: string, email: string) {
    const normalized = this.normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new ApplicationError("validation", "Enter a valid email address.");
    }
    await eventRepository.updateAllowlist(eventId, normalized);
  },

  removeAllowedEmail(eventId: string, email: string) {
    return eventRepository.updateAllowlist(eventId, email, true);
  },

  listAllowedEmails(eventId: string) {
    return eventRepository.listAllowlist(eventId);
  },

  deleteEvent(eventId: string) {
    return eventRepository.delete(eventId);
  },
};
