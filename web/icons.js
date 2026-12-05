const paths = {
  overview:
    '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  sliders:
    '<path d="M4 6h6m4 0h6M4 12h10m4 0h2M4 18h2m4 0h10"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3.5 7.3 12 12l8.5-4.7M12 12v10"/>',
  shield:
    '<path d="M12 2.5c2.5 2 5.2 3 8.3 3.5v5.6c0 5.1-3.1 8.5-8.3 10.6-5.2-2.1-8.3-5.5-8.3-10.6V6c3.1-.5 5.8-1.5 8.3-3.5z"/><path d="m8.5 12 2.4 2.4 4.6-5"/>',
  book: '<path d="M12 5.5C9 3.5 6 3.5 2.5 4.8v14c3.5-1.3 6.5-1.3 9.5.7 3-2 6-2 9.5-.7v-14C18 3.5 15 3.5 12 5.5zM12 5.5v14"/>',
  monitor:
    '<rect x="2.5" y="4" width="19" height="13.5" rx="2.2"/><path d="M12 18v3m-4 0h8"/>',
  folder:
    '<path d="M2.7 7V5a1.8 1.8 0 0 1 1.8-1.8H9l2.4 2.5h8.1a1.8 1.8 0 0 1 1.8 1.8v11a1.8 1.8 0 0 1-1.8 1.8h-15a1.8 1.8 0 0 1-1.8-1.8z"/>',
  chevron: '<path d="m7 10 5 5 5-5"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  download:
    '<path d="M12 3v12m-4-4 4 4 4-4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  upload:
    '<path d="M12 15V3m-4 4 4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/>',
  pencil:
    '<path d="m14 5 5 5M4 16 16.8 3.2a1.5 1.5 0 0 1 2.1 0l2 2a1.5 1.5 0 0 1 0 2.1L8 20l-5 1z"/>',
  flask:
    '<path d="M9 3h6m-5 0v6l-5.2 9.1A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.9L14 9V3M7.3 14h9.4"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="1.7"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/>',
  layers:
    '<path d="m12 2.6 9 5.2-9 5.2-9-5.2zM3 12.1l9 5.2 9-5.2M3 16.5l9 5.1 9-5.1"/>',
  bolt: '<path d="m13.8 2-10 11H11l-.9 9L21 9.3h-8.3z"/>',
  cable:
    '<path d="m4 15.8 11.7-11.7c1.4-1.4 3.9-1.2 5.1.2 1.4 1.5 1.4 3.7.1 5L9.2 21"/><ellipse cx="6.6" cy="18.4" rx="3.2" ry="4" transform="rotate(-43 6.6 18.4)"/><path d="m8.7 16 9.9-9.9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  ruler:
    '<path d="m3 15 12-12 6 6L9 21zM13 5l3 3M10 8l2 2m-5 1 3 3m-6 0 2 2"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8m-8 4h6"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  github:
    '<path d="M9 20c-4 .9-4-1.9-6-2.3m12.1 4v-3.2c.1-.9-.3-1.7-.9-2.2 3-.3 6.1-1.5 6.1-6.7a5.3 5.3 0 0 0-1.4-3.6 4.8 4.8 0 0 0-.1-3.5s-1.1-.3-3.7 1.4a12.5 12.5 0 0 0-6.7 0C5.8 2.2 4.7 2.5 4.7 2.5a4.8 4.8 0 0 0-.1 3.5 5.4 5.4 0 0 0-1.4 3.6c0 5.2 3.1 6.4 6.1 6.7a2.9 2.9 0 0 0-.9 2.2v3.2"/>',
  eye: '<path d="M2 12s3.8-6.4 10-6.4S22 12 22 12s-3.8 6.4-10 6.4S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/>',
};
export function icon(name) {
  return (
    '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (paths[name] || "") +
    "</svg>"
  );
}
