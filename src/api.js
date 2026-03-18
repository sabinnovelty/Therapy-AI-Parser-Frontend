/**
 * API base URL for Therapy Parser backend (vitafy-ai-v2).
 * Set VITE_API_URL in .env to override (e.g. for production).
 */
export const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
  'http://localhost:8000';

export async function getDocuments() {
  const res = await fetch(`${API_BASE}/documents`);
  if (!res.ok) throw new Error(`Failed to load documents: ${res.status}`);
  return res.json();
}

/** Upload a PDF file. Returns { file_id }. */
export async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Upload failed: ${res.status}`);
  }
  return res.json();
}

export async function getFileResult(fileId) {
  const res = await fetch(`${API_BASE}/files/${fileId}/result`);
  if (!res.ok) throw new Error(`Failed to load file: ${res.status}`);
  return res.json();
}

export async function getVisitPages(fileId, visitNumber) {
  const res = await fetch(`${API_BASE}/files/${fileId}/visit/${visitNumber}`);
  if (!res.ok) throw new Error(`Failed to load visit: ${res.status}`);
  const data = await res.json();
  console.log(data);
  return data;
}

/** Full URL for a page image (path like "pages/visit-17-page-1.png") */
export function pageImageUrl(fileId, imagePath) {
  const path = imagePath.startsWith('pages/')
    ? imagePath
    : `pages/${imagePath}`;
  return `${API_BASE}/files/${fileId}/pages/${path.replace(/^pages\//, '')}`;
}
// "/files/{file_id}/export-selected-visits"
export async function exportSelectedVisits(fileId, visits) {
  const res = await fetch(
    `${API_BASE}/files/${fileId}/export-selected-visits-pdf`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ visits }),
    },
  );

  if (!res.ok) {
    throw new Error(`Failed to export selected visits: ${res.status}`);
  }

  // Convert response to blob
  const blob = await res.blob();

  // Create a temporary download link
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;

  // Set a filename for download
  a.download = `selected-visits-${fileId}.pdf`;

  // Trigger the download
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url); // clean up
}
