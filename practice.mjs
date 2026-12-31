import { samples } from './samples.mjs';
// Practice mode replays hand-written labels. It cannot read new messages.
export const practice = (id) => ({ read: async () => samples.find((s) => s.id === id).labels, challenge: async () => new Set() });
