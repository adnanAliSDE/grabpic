import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { QueueItem } from "../../types/domain";

interface GrabPicDB extends DBSchema {
  queue: {
    key: string;
    value: QueueItem;
    indexes: {
      "event-id": string;
      "state": string;
      "event-sha": [string, string];
    };
  };
}

let databasePromise: Promise<IDBPDatabase<GrabPicDB>> | null = null;

function openQueueDatabase() {
  if (!databasePromise) {
    databasePromise = openDB<GrabPicDB>("grabpic-upload-queue", 1, {
      upgrade(database) {
        const store = database.createObjectStore("queue", { keyPath: "id" });
        store.createIndex("event-id", "eventId");
        store.createIndex("state", "state");
        store.createIndex("event-sha", ["eventId", "sha256"]);
      },
    });
  }
  return databasePromise;
}

export const queueStore = {
  async put(item: QueueItem) {
    const database = await openQueueDatabase();
    await database.put("queue", item);
  },
  async get(id: string) {
    const database = await openQueueDatabase();
    return database.get("queue", id);
  },
  async listForEvent(eventId: string) {
    const database = await openQueueDatabase();
    return database.getAllFromIndex("queue", "event-id", eventId);
  },
  async findDuplicate(eventId: string, sha256: string) {
    const database = await openQueueDatabase();
    return database.getFromIndex("queue", "event-sha", [eventId, sha256]);
  },
  async delete(id: string) {
    const database = await openQueueDatabase();
    await database.delete("queue", id);
  },
};
