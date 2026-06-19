// Base URL for the BFF API. In dev this is empty ('') so requests stay same-origin
// and Vite's /api proxy forwards them to the BFF on :4000. In a deployed build the
// frontend and BFF are on separate Render domains, so VITE_API_BASE_URL is set at
// build time to the BFF's public URL (e.g. https://tickfit-bff.onrender.com).
export const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
