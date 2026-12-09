import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

const PLAYER_ID_KEY = 'outlier_player_id';
const PLAYER_NAME_KEY = 'outlier_player_name';
const PLAYER_AVATAR_KEY = 'outlier_player_avatar';
const ACTIVE_ROOM_KEY = 'outlier_active_room';

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io({
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 4000,
    });
  }
  return socketInstance;
}

export function getOrCreatePlayerId(): string {
  try {
    // sessionStorage keeps refreshes in the same seat while allowing multiple tabs to act as separate players
    let id = sessionStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(PLAYER_ID_KEY, id);
    }
    return id;
  } catch {
    return `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getSavedName(): string {
  try {
    return sessionStorage.getItem(PLAYER_NAME_KEY) || localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerProfile(name: string, avatarIndex: number) {
  try {
    sessionStorage.setItem(PLAYER_NAME_KEY, name);
    localStorage.setItem(PLAYER_NAME_KEY, name);
    sessionStorage.setItem(PLAYER_AVATAR_KEY, String(avatarIndex));
  } catch {
    // ignore
  }
}

export function getSavedAvatar(): number {
  try {
    const raw = sessionStorage.getItem(PLAYER_AVATAR_KEY);
    if (raw !== null) return Number(raw) % 8;
    return Math.floor(Math.random() * 8);
  } catch {
    return 0;
  }
}

export function getSavedActiveRoom(): string | null {
  try {
    return sessionStorage.getItem(ACTIVE_ROOM_KEY);
  } catch {
    return null;
  }
}

export function setSavedActiveRoom(code: string | null) {
  try {
    if (code) {
      sessionStorage.setItem(ACTIVE_ROOM_KEY, code);
    } else {
      sessionStorage.removeItem(ACTIVE_ROOM_KEY);
    }
  } catch {
    // ignore
  }
}

export function buildRoomInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `/?room=${code}`;
  const url = new URL(window.location.href);
  url.search = `?room=${encodeURIComponent(code)}`;
  url.hash = '';
  return url.toString();
}
