/** Max message ids remembered per chat; the oldest are forgotten first (Maps keep insertion order). */
const MAX_TRACKED_MESSAGES = 1000;

/**
 * roomId -> (messageId -> senderId).
 * Lets the server check that reactions/replies target the current chat and that only the sender can unsend.
 */
export class RoomMessages {
  private readonly rooms = new Map<string, Map<string, string>>();

  remember(roomId: string, messageId: string, senderId: string) {
    const room = this.rooms.get(roomId) ?? new Map<string, string>();
    room.set(messageId, senderId);
    if (room.size > MAX_TRACKED_MESSAGES) room.delete(room.keys().next().value!);
    this.rooms.set(roomId, room);
  }

  has(roomId: string, messageId: string) {
    return this.rooms.get(roomId)?.has(messageId) ?? false;
  }

  senderOf(roomId: string, messageId: string) {
    return this.rooms.get(roomId)?.get(messageId);
  }

  clear(roomId: string) {
    this.rooms.delete(roomId);
  }
}
