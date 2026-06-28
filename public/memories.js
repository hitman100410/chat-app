const gallery = document.getElementById('gallery');
const uploadForm = document.getElementById('uploadForm');
const fileInput = document.getElementById('fileInput');
const captionInput = document.getElementById('captionInput');

function render(photos) {
  if (!photos.length) {
    gallery.innerHTML = '<div class="empty">No photos yet. Upload some memories!</div>';
    return;
  }
  gallery.innerHTML = photos.slice().reverse().map(p => `
    <div class="photo-card" data-id="${p.id}">
      <button class="del" title="Delete">×</button>
      <img src="/uploads/${p.filename}" alt="${escapeHtml(p.caption)}" loading="lazy">
      ${p.caption ? `<div class="caption">${escapeHtml(p.caption)}</div>` : ''}
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadPhotos() {
  try {
    const res = await fetch('/api/photos');
    const data = await res.json();
    render(data);
  } catch (e) {
    console.error('Failed to load photos', e);
  }
}

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileInput.files.length) return;
  const formData = new FormData();
  for (const file of fileInput.files) formData.append('photos', file);
  formData.append('caption', captionInput.value.trim());
  try {
    await fetch('/api/photos', { method: 'POST', body: formData });
    fileInput.value = '';
    captionInput.value = '';
    loadPhotos();
  } catch (e) {
    console.error('Failed to upload photo', e);
  }
});

gallery.addEventListener('click', async (e) => {
  if (!e.target.classList.contains('del')) return;
  const card = e.target.closest('.photo-card');
  const id = card.dataset.id;
  if (!confirm('Delete this photo?')) return;
  try {
    await fetch(`/api/photos/${id}`, { method: 'DELETE' });
    loadPhotos();
  } catch (e) {
    console.error('Failed to delete photo', e);
  }
});

loadPhotos();
