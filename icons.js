// Holiday icons for the left of each tag. Original line-and-fill drawings on a 24 x 24 grid, drawn in currentColor.
// Cutouts (gift ribbon, candy stripes) use var(--cut): the tag's background, so they read on white and on a color strip.

const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const cut = 'style="fill:var(--cut)"';

export const ICONS = {
  tree: { label: "Tree", svg: svg(`<path d="M12 1.8 17.6 9.6h-3l5.9 7.4H3.5l5.9-7.4h-3Z" fill="currentColor" stroke="currentColor" stroke-width=".8" stroke-linejoin="round"/><rect x="10.2" y="17" width="3.6" height="4.6" rx=".7" fill="currentColor"/>`) },
  star: { label: "Star", svg: svg(`<path d="M12 2 14.9 8.6 22 9.3 16.6 14 18.2 21 12 17.3 5.8 21 7.4 14 2 9.3 9.1 8.6Z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`) },
  holly: { label: "Holly", svg: svg(`<path d="M12 12C10.4 8 10.6 4.6 12 2c1.4 2.6 1.6 6 0 10Z" fill="currentColor"/><path d="M12 12.6C9.6 7.6 5 5.6 1.8 7.2 2.8 11.2 7.4 13.6 12 12.6Z" fill="currentColor"/><path d="M12 12.6c2.4-5 7-7 10.2-5.4-1 4-5.6 6.4-10.2 5.4Z" fill="currentColor"/><path d="M12 11.6V4.4M11.4 11.8 4.6 8.4M12.6 11.8l6.8-3.4" fill="none" stroke="var(--cut)" stroke-width=".8" stroke-linecap="round"/><circle cx="12" cy="16" r="2.4" fill="currentColor"/><circle cx="9.3" cy="19.6" r="2.4" fill="currentColor"/><circle cx="14.7" cy="19.6" r="2.4" fill="currentColor"/>`) },
  gift: { label: "Gift", svg: svg(`<rect x="4" y="10" width="16" height="11" rx="1.2" fill="currentColor"/><rect x="3" y="7" width="18" height="4.2" rx="1.2" fill="currentColor"/><rect x="11" y="7" width="2" height="14" ${cut}/><path d="M12 7C9 7 6.8 5.6 7.4 4 8 2.6 10.6 3 12 7Zm0 0c3 0 5.2-1.4 4.6-3C16 2.6 13.4 3 12 7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`) },
  snowflake: { label: "Snowflake", svg: svg(`<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5v19M9.4 4.8 12 7.4l2.6-2.6M9.4 19.2 12 16.6l2.6 2.6"/><g transform="rotate(60 12 12)"><path d="M12 2.5v19M9.4 4.8 12 7.4l2.6-2.6M9.4 19.2 12 16.6l2.6 2.6"/></g><g transform="rotate(120 12 12)"><path d="M12 2.5v19M9.4 4.8 12 7.4l2.6-2.6M9.4 19.2 12 16.6l2.6 2.6"/></g></g>`) },
  candy: { label: "Candy cane", svg: svg(`<path d="M16.2 22.4V8.6a4.7 4.7 0 0 0-9.4 0" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="butt"/><path d="M16.2 22.4V8.6a4.7 4.7 0 0 0-9.4 0" fill="none" stroke="var(--cut)" stroke-width="4.2" stroke-dasharray="2.1 2.6" stroke-dashoffset="-.9"/>`) },
  bell: { label: "Bell", svg: svg(`<path d="M12 2.6a1.6 1.6 0 0 1 1.6 1.6v.7c2.7.7 4.4 3 4.4 6v3.7l2.2 2.9H3.8L6 14.6v-3.7c0-3 1.7-5.3 4.4-6v-.7A1.6 1.6 0 0 1 12 2.6Z" fill="currentColor"/><circle cx="12" cy="20" r="2.2" fill="currentColor"/>`) },
};
export const ICON_KEYS = ["none", ...Object.keys(ICONS)];
