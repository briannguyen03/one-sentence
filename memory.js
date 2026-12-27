// Kept in this browser only. Nothing is sent anywhere.
export const memory = {
  read() { try { return JSON.parse(localStorage.getItem('sentence')) || {}; } catch { return {}; } },
  write(change) { try { localStorage.setItem('sentence', JSON.stringify({ ...memory.read(), ...change })); } catch { /* private window */ } }
};
