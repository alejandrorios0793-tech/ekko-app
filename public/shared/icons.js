// Íconos compartidos (monocromáticos, usan currentColor)
const svg = (inner, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${inner}</svg>`;

export const NETWORKS = {
  facebook: { label: 'Facebook', color: '#1877F2', icon: svg('<path d="M14.5 8H17V4.5h-2.8C11.4 4.5 10 6.2 10 8.8V11H7.5v3.4H10V21h3.6v-6.6h2.8l.5-3.4h-3.3V9.4c0-.9.4-1.4.9-1.4z" fill="currentColor" stroke="none"/>') },
  instagram: { label: 'Instagram', color: 'linear-gradient(45deg,#f58529,#dd2a7b 55%,#8134af)', icon: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/>') },
  youtube: { label: 'YouTube', color: '#FF0033', icon: svg('<path fill-rule="evenodd" fill="currentColor" stroke="none" d="M2 9a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4zM10 8.8v6.4l5.4-3.2z"/>') },
  tiktok: { label: 'TikTok', color: '#111111', icon: svg('<path fill="currentColor" stroke="none" d="M15.3 3c.3 2.4 1.8 4 4.2 4.2v3.2a7.6 7.6 0 0 1-4.1-1.3v6.1a5.7 5.7 0 1 1-5.7-5.7l.9.1v3.2a2.6 2.6 0 1 0 1.7 2.4V3z"/>') },
  whatsapp: { label: 'WhatsApp', color: '#25D366', icon: svg('<path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/><path fill="currentColor" stroke="none" d="M8.7 7.6c.3-.3.8-.3 1 .1l.9 1.9c.1.3 0 .6-.2.8l-.6.7a6.3 6.3 0 0 0 3.1 3.1l.7-.6c.2-.2.5-.3.8-.2l1.9.9c.4.2.4.7.1 1-.6.7-1.4 1.1-2.3 1A8.3 8.3 0 0 1 7.6 9.9c-.1-.9.4-1.7 1.1-2.3z"/>') },
  x: { label: 'X', color: '#111111', icon: svg('<path fill="currentColor" stroke="none" d="M4 4h4.6l11.4 16h-4.6z"/><path d="M19.5 4l-6.3 7.1M4.5 20l6.3-7.1"/>') },
  web: { label: 'Sitio web', color: '#334155', icon: svg('<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3.5 9h17M3.5 15h17"/>') },
  spotify: { label: 'Spotify', color: '#1DB954', icon: svg('<path d="M6.5 9.2c3.8-1.2 8-.9 11.3 1M7.2 12.6c3-.9 6.3-.6 8.9.8M7.9 15.8c2.3-.6 4.6-.4 6.6.6" stroke-width="2.2"/>') },
  telegram: { label: 'Telegram', color: '#229ED9', icon: svg('<path d="M21 4.5L3.5 11.3l5.6 2 2 6.2 3.3-4.2 5 3.7z"/><path d="M9.1 13.3l8-6"/>') },
  twitch: { label: 'Twitch', color: '#9146FF', icon: svg('<path d="M4.5 3.5h15v10.5l-4 4h-4l-3 3v-3h-4z"/><path d="M11 8v4M15.5 8v4"/>') },
  email: { label: 'Correo', color: '#EA4335', icon: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>') },
};

export const ICONS = {
  megaphone: svg('<path d="M3 10v4a1 1 0 0 0 1 1h2l5 4V5L6 9H4a1 1 0 0 0-1 1z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>'),
  heart: svg('<path d="M12 20s-7.5-4.4-7.5-10A4.4 4.4 0 0 1 12 7.4 4.4 4.4 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>'),
  gift: svg('<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 3.5 8 4.5 9 8 12 8zM12 8s1.5-4.5 4-3.5S15 8 12 8z"/>'),
  calendar: svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>'),
  book: svg('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5M12 7v6M9 10h6"/>'),
  users: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.7a3.5 3.5 0 0 1 0 6.6M18 14a6.5 6.5 0 0 1 3.5 6"/>'),
  music: svg('<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  cross: svg('<path d="M12 3v18M6.5 8.5h11"/>'),
  dove: svg('<path d="M21 5c-3 0-5 1-6.5 3L13 6.5C11 4.5 8 4 5 4c1 3 2.5 5 5 6L3 13c3 2 6.5 2.5 9.5 1.5L10 20c4 0 7.5-3 8.5-7.5L21 5z"/>'),
  qr: svg('<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1"/><path d="M14 14h3v3h-3zM20.5 14v.01M17 20.5h3.5V17"/>'),
};
