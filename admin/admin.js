const DRAFT_KEY = 'peace-notes-draft';
const THEME_KEY = 'peace-admin-theme';
const RATABLE = new Set(['movie', 'series', 'game', 'book', 'manga', 'album', 'other']);
const STAR_PATH = 'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z';
const MAX_IMAGE_SIDE = 900;

const dom = {
  categoryList: document.querySelector('.category-list'),
  search: document.querySelector('.note-search'),
  activeCount: document.querySelector('.active-count'),
  archivedCount: document.querySelector('.archived-count'),
  categoryHeading: document.querySelector('.category-heading'),
  cover: document.querySelector('.cover img'),
  count: document.querySelector('.word-count'),
  archiveButton: document.querySelector('.archive-button'),
  form: document.querySelector('.note-form'),
  emptyState: document.querySelector('.empty-state'),
  starInput: document.querySelector('.star-input'),
  ratingField: document.querySelector('.rating-field'),
  imageList: document.querySelector('.image-list'),
  pathInput: document.querySelector('.path-input'),
  fileInput: document.querySelector('.file-input'),
  bodyImageList: document.querySelector('.body-image-list'),
  bodyPathInput: document.querySelector('.body-path-input'),
  bodyFileInput: document.querySelector('.body-file-input'),
  jsonInput: document.querySelector('.json-input'),
  dirtyFlag: document.querySelector('.dirty-flag'),
  toast: document.querySelector('.toast'),
  lock: document.querySelector('.lock'),
  lockBox: document.querySelector('.lock-box'),
  lockInput: document.querySelector('.lock-input'),
  lockConfirm: document.querySelector('.lock-confirm'),
  lockSubmit: document.querySelector('.lock-submit'),
  lockError: document.querySelector('.lock-error'),
  lockMsg: document.querySelector('.lock-msg'),
  lockHint: document.querySelector('.lock-hint'),
  githubSheet: document.querySelector('.github-sheet'),
};

let state = { version: 1, categories: [], notes: [] };
let selectedId = null;
let toastTimer = null;
let listView = 'active';
const folded = new Set();
const compact = matchMedia('(max-width: 800px)');
const library = document.querySelector('.sidebar');
const toggleLibrary = document.querySelector('.library-toggle');
const LIBRARY_KEY = 'peace-admin-library';

function setLibrary(open) {
  document.body.classList.toggle('library-closed', !open);
  library.inert = !open;
  toggleLibrary.setAttribute('aria-expanded', String(open));
  toggleLibrary.title = open ? 'Collapse sidebar' : 'Show notes';
  if (compact.matches && open) controls.show('write');
}

function changeLibrary() {
  setLibrary(library.inert);
  if (!compact.matches) localStorage.setItem(LIBRARY_KEY, library.inert ? 'closed' : 'open');
  toggleLibrary.focus({ preventScroll: true });
}

function restoreLibrary() {
  setLibrary(compact.matches ? !selectedId : localStorage.getItem(LIBRARY_KEY) !== 'closed');
}

toggleLibrary.addEventListener('click', changeLibrary);
document.querySelector('.collapse-library').addEventListener('click', changeLibrary);
compact.addEventListener('change', restoreLibrary);
restoreLibrary();

/* ---------- helpers ---------- */

function starIcon(filled) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', filled ? 'currentColor' : 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.6');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', STAR_PATH);
  svg.appendChild(path);
  return svg;
}

function toast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { dom.toast.hidden = true; }, 2400);
}

function slugify(value) {
  return (value || 'note')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'note';
}

function uniqueId(base, taken) {
  let id = base;
  let n = 2;
  while (taken.includes(id)) { id = `${base}-${n}`; n += 1; }
  return id;
}

function selectedNote() {
  return state.notes.find((note) => note.id === selectedId) || null;
}

function isDataImage(src) {
  return typeof src === 'string' && src.startsWith('data:');
}

function photoNameFromPath(value) {
  const base = String(value || '').split('/').pop().split('\\').pop();
  return base.replace(/\.[^.]+$/, '').trim() || 'photo';
}

function uniquePhotoName(base, items) {
  const clean = (base || 'photo').trim() || 'photo';
  const taken = new Set((items || []).map((item) => (item.name || '').trim().toLowerCase()));
  if (!taken.has(clean.toLowerCase())) return clean;
  let n = 2;
  while (taken.has(`${clean}-${n}`.toLowerCase())) n += 1;
  return `${clean}-${n}`;
}

/* ---------- persistence ---------- */

function persist() {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
  dom.dirtyFlag.hidden = false;
}

function normalize(data) {
  return {
    version: data.version || 1,
    categories: (data.categories || []).map((category) => ({
      id: category.id || uniqueId(slugify(category.title), []),
      title: category.title || 'Untitled category',
      emptyText: category.emptyText || '',
    })),
    notes: (data.notes || []).map((note) => ({
      id: note.id || slugify(note.title),
      categoryId: note.categoryId || '',
      title: note.title || 'Untitled note',
      type: note.type || 'other',
      creator: note.creator || '',
      rating: Number(note.rating) || 0,
      images: (note.images || []).filter(Boolean),
      bodyImages: (note.bodyImages || [])
        .map((item) => {
          if (typeof item === 'string') return item ? { name: photoNameFromPath(item), src: item } : null;
          if (item && item.src) {
            return { name: String(item.name || photoNameFromPath(item.src) || 'photo').trim(), src: item.src };
          }
          return null;
        })
        .filter(Boolean),
      review: note.review || '',
      archived: note.archived === true,
    })),
  };
}

async function loadPublished() {
  const response = await fetch('../notes.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`notes.json returned ${response.status}`);
  return normalize(await response.json());
}

async function boot() {
  const draft = localStorage.getItem(DRAFT_KEY);
  if (draft) {
    try {
      state = normalize(JSON.parse(draft));
      dom.dirtyFlag.hidden = false;
      openLibrary();
      return;
    } catch (error) {
      toast('Draft was unreadable, loading published notes.');
    }
  }
  try {
    state = await loadPublished();
  } catch (error) {
    toast('Could not load ../notes.json — starting empty.');
  }
  openLibrary();
}

function openLibrary() {
  folded.clear();
  listView = 'active';
  dom.search.value = '';
  selectedId = state.notes.find(note => !note.archived)?.id ?? null;
  if (compact.matches) setLibrary(true);
  render();
}

function selectNote(note) {
  selectedId = note.id;
  folded.delete(note.categoryId);
  if (compact.matches) setLibrary(false);
  render();
  dom.form.elements.review.scrollTop = 0;
  dom.pathInput.value = '';
  dom.bodyPathInput.value = '';
  document.querySelector('.editor').scrollTop = 0;
  if (compact.matches) toggleLibrary.focus({ preventScroll: true });
  else dom.categoryList.querySelector('.is-active')?.focus({ preventScroll: true });
}

function photoUrl(src) {
  return isDataImage(src) ? src : `../${src}`;
}

function thumbnail(note) {
  if (!note.images[0]) return controls.icon('write');
  const img = document.createElement('img');
  img.alt = '';
  img.loading = 'lazy';
  img.src = photoUrl(note.images[0]);
  img.addEventListener('error', () => img.replaceWith(controls.icon('write')));
  return img;
}

/* ---------- sidebar ---------- */

function renderSidebar() {
  dom.categoryList.textContent = '';
  const archived = listView === 'archived';
  const query = dom.search.value.trim().toLocaleLowerCase();
  dom.activeCount.textContent = state.notes.filter((note) => !note.archived).length;
  dom.archivedCount.textContent = state.notes.filter((note) => note.archived).length;
  dom.categoryHeading.hidden = archived;
  document.querySelectorAll('.list-tab').forEach((tab) => {
    const active = tab.dataset.view === listView;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-pressed', String(active));
  });
  let shown = 0;
  state.categories.forEach((category, categoryIndex) => {
    const notes = state.notes.filter((note) => note.categoryId === category.id && note.archived === archived
      && (!query || `${note.title} ${note.creator} ${note.review}`.toLocaleLowerCase().includes(query)));
    if ((archived || query) && !notes.length) return;
    shown += notes.length;
    const box = document.createElement('div');
    box.className = 'category';

    const head = document.createElement('div');
    head.className = 'category-head';

    // Folding tray adapted from UI Library's Project Card (uilibrary.dev/lab/project).
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'fold-toggle';
    toggle.append(controls.icon('down'));
    const stack = document.createElement('span');
    stack.className = 'stack';
    notes.slice(0, 3).forEach(note => stack.append(thumbnail(note)));
    const fold = document.createElement('div');
    fold.className = 'fold';
    const content = document.createElement('div');
    fold.append(content);
    function setFold(closed) {
      toggle.setAttribute('aria-expanded', String(!closed));
      toggle.setAttribute('aria-label', (closed ? 'Expand ' : 'Collapse ') + category.title);
      box.classList.toggle('folded', closed);
      fold.inert = closed;
    }
    toggle.addEventListener('click', () => {
      const closed = !box.classList.contains('folded');
      if (closed) folded.add(category.id);
      else folded.delete(category.id);
      setFold(closed);
    });
    setFold(!query && folded.has(category.id));
    head.append(toggle);

    const title = archived ? document.createElement('span') : document.createElement('input');
    title.className = 'category-title';
    if (archived) title.textContent = category.title;
    else {
      title.type = 'text';
      title.value = category.title;
      title.setAttribute('aria-label', 'Category name');
      title.addEventListener('input', () => {
        category.title = title.value;
        setFold(box.classList.contains('folded'));
        const option = dom.form.elements.categoryId.options[categoryIndex];
        if (option) option.textContent = category.title;
        controls.sync();
        persist();
      });
    }
    const count = document.createElement('span');
    count.className = 'category-count';
    count.textContent = notes.length;
    head.append(title, stack, count);

    if (!archived) {
      head.appendChild(miniButton('↑', 'Move category up', categoryIndex === 0, () => {
        moveInArray(state.categories, categoryIndex, categoryIndex - 1);
        persist();
        render();
      }));
      head.appendChild(miniButton('↓', 'Move category down', categoryIndex === state.categories.length - 1, () => {
        moveInArray(state.categories, categoryIndex, categoryIndex + 1);
        persist();
        render();
      }));
      head.appendChild(miniButton('✕', 'Delete category', false, () => deleteCategory(category), 'remove'));
    }

    box.append(head, fold);

    if (!notes.length) {
      const empty = document.createElement('p');
      empty.className = 'note-empty';
      empty.textContent = query ? 'No matches.' : 'No notes yet.';
      content.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'category-notes';
      notes.forEach((note, noteIndex) => {
        const row = document.createElement('div');
        row.className = 'note-row';

        const select = document.createElement('button');
        select.type = 'button';
        select.className = note.id === selectedId ? 'note-select is-active' : 'note-select';
        const caption = document.createElement('span');
        caption.textContent = note.title || 'Untitled note';
        select.title = caption.textContent;
        select.setAttribute('aria-current', String(note.id === selectedId));
        select.append(thumbnail(note), caption);
        select.addEventListener('click', () => selectNote(note));
        row.appendChild(select);

        if (!archived && !query) {
          row.appendChild(miniButton('↑', 'Move note up', noteIndex === 0, () => {
            moveNote(note, -1);
            persist();
            render();
          }));
          row.appendChild(miniButton('↓', 'Move note down', noteIndex === notes.length - 1, () => {
            moveNote(note, 1);
            persist();
            render();
          }));
        }

        list.appendChild(row);
      });
      content.appendChild(list);
    }

    dom.categoryList.appendChild(box);
  });
  if (!shown && (archived || query)) {
    const empty = document.createElement('p');
    empty.className = 'list-empty';
    empty.textContent = query ? 'No notes match your search.' : 'No archived notes yet.';
    dom.categoryList.appendChild(empty);
  }
}

function miniButton(label, ariaLabel, disabled, onClick, extraClass = '') {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `mini ${extraClass}`.trim();
  const iconPaths = {
    '↑': 'M8 13V3m-4 4 4-4 4 4',
    '↓': 'M8 3v10m-4-4 4 4 4-4',
    '✕': 'M4 4l8 8m0-8-8 8',
  };
  if (iconPaths[label]) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', iconPaths[label]);
    svg.appendChild(path);
    button.appendChild(svg);
  } else button.textContent = label;
  button.setAttribute('aria-label', ariaLabel);
  button.title = ariaLabel;
  button.disabled = disabled;
  button.addEventListener('click', onClick);
  return button;
}

function moveInArray(array, from, to) {
  if (to < 0 || to >= array.length) return;
  const [item] = array.splice(from, 1);
  array.splice(to, 0, item);
}

function moveNote(note, direction) {
  const from = state.notes.indexOf(note);
  let to = from + direction;
  while (to >= 0 && to < state.notes.length
    && (state.notes[to].categoryId !== note.categoryId || state.notes[to].archived !== note.archived)) {
    to += direction;
  }
  if (to < 0 || to >= state.notes.length) return;
  moveInArray(state.notes, from, to);
}

function deleteCategory(category) {
  const notes = state.notes.filter((note) => note.categoryId === category.id);
  const message = notes.length
    ? `Delete "${category.title}" and its ${notes.length} note(s)?`
    : `Delete "${category.title}"?`;
  if (!confirm(message)) return;
  folded.delete(category.id);
  state.categories = state.categories.filter((item) => item !== category);
  state.notes = state.notes.filter((note) => note.categoryId !== category.id);
  if (!state.notes.some((note) => note.id === selectedId)) selectedId = null;
  persist();
  render();
}

/* ---------- editor ---------- */

function updateCount() {
  const words = dom.form.elements.review.value.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}’'-]*/gu)?.length || 0;
  dom.count.textContent = `${words} word${words === 1 ? '' : 's'}`;
}

function sizeTitle() {
  const title = dom.form.elements.title;
  if (!title.clientWidth) return;
  title.style.height = 'auto';
  title.style.height = title.scrollHeight + 'px';
}

new ResizeObserver(sizeTitle).observe(document.querySelector('.metadata'));

function renderEditor() {
  const note = selectedNote();
  if (!note && compact.matches) setLibrary(true);
  controls.show('write');
  dom.form.hidden = !note;
  dom.emptyState.hidden = Boolean(note);
  if (!note) return;

  const fields = dom.form.elements;
  fields.title.value = note.title;
  fields.creator.value = note.creator;
  fields.review.value = note.review;
  fields.type.value = note.type;
  sizeTitle();
  updateCount();
  const archiveLabel = note.archived ? 'Restore' : 'Archive';
  dom.archiveButton.querySelector('span').textContent = archiveLabel;
  dom.archiveButton.title = archiveLabel + ' note';
  dom.archiveButton.setAttribute('aria-label', dom.archiveButton.title);

  const categorySelect = fields.categoryId;
  categorySelect.textContent = '';
  state.categories.forEach((category) => {
    const option = document.createElement('option');
    option.value = category.id;
    option.textContent = category.title;
    categorySelect.appendChild(option);
  });
  categorySelect.value = note.categoryId;
  controls.sync();

  dom.ratingField.hidden = !RATABLE.has(note.type);
  renderStars(note);
  renderImages(note);
  renderBodyImages(note);
}

function renderStars(note) {
  dom.starInput.textContent = '';
  for (let value = 1; value <= 5; value += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = value <= note.rating ? 'star-button is-on' : 'star-button';
    button.setAttribute('aria-label', `${value} star${value > 1 ? 's' : ''}`);
    button.setAttribute('aria-pressed', String(value <= note.rating));
    button.appendChild(starIcon(value <= note.rating));
    button.addEventListener('click', () => {
      note.rating = note.rating === value ? 0 : value;
      persist();
      renderStars(note);
      dom.starInput.children[value - 1].focus({ preventScroll: true });
    });
    button.addEventListener('pointerenter', () => {
      dom.starInput.querySelectorAll('.star-button').forEach((el, index) => {
        el.classList.toggle('is-hover', index < value);
      });
    });
    dom.starInput.appendChild(button);
  }

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'mini star-clear';
  clear.textContent = note.rating ? `${note.rating} / 5` : 'No rating';
  clear.disabled = !note.rating;
  clear.title = 'Clear rating';
  clear.setAttribute('aria-label', 'Clear rating');
  if (note.rating) clear.append(controls.icon('close'));
  clear.addEventListener('click', () => {
    note.rating = 0;
    persist();
    renderStars(note);
    dom.starInput.firstElementChild.focus({ preventScroll: true });
  });
  dom.starInput.appendChild(clear);
}

function renderImages(note) {
  if (selectedNote() !== note) return;
  dom.cover.hidden = !note.images.length;
  dom.cover.nextElementSibling.lastChild.textContent = note.images.length ? 'Edit cover' : 'Add cover';
  dom.cover.onerror = () => { dom.cover.hidden = true; };
  if (note.images.length) dom.cover.src = photoUrl(note.images[0]);
  else dom.cover.removeAttribute('src');
  dom.imageList.textContent = '';
  note.images.forEach((src, index) => {
    const row = document.createElement('div');
    row.className = 'image-row';

    const img = document.createElement('img');
    img.src = photoUrl(src);
    img.alt = '';
    row.appendChild(img);

    const name = document.createElement('span');
    name.className = 'image-name';
    name.textContent = isDataImage(src) ? `embedded image (${Math.round(src.length / 1365)} KB)` : src;
    row.appendChild(name);

    if (index === 0) {
      const tag = document.createElement('span');
      tag.className = 'cover-tag';
      tag.textContent = 'cover';
      row.appendChild(tag);
    }

    if (isDataImage(src)) {
      row.appendChild(miniButton('save as file', 'Save this photo to disk', false, () => {
        const extension = src.slice(11, src.indexOf(';')) || 'png';
        downloadHref(src, `${slugify(note.title)}-${index + 1}.${extension}`);
      }));
    }

    row.appendChild(miniButton('↑', 'Move photo up', index === 0, () => {
      moveInArray(note.images, index, index - 1);
      persist();
      renderImages(note);
      renderSidebar();
    }));
    row.appendChild(miniButton('↓', 'Move photo down', index === note.images.length - 1, () => {
      moveInArray(note.images, index, index + 1);
      persist();
      renderImages(note);
      renderSidebar();
    }));
    row.appendChild(miniButton('✕', 'Remove photo', false, () => {
      note.images.splice(index, 1);
      persist();
      renderImages(note);
      renderSidebar();
    }, 'remove'));

    dom.imageList.appendChild(row);
  });

  if (!note.images.length) {
    const empty = document.createElement('p');
    empty.className = 'note-empty';
    empty.textContent = 'No photos yet.';
    dom.imageList.appendChild(empty);
  }
}

function insertBodyPhotoTag(note, name) {
  const tagName = (name || '').trim();
  if (!tagName) {
    toast('Give the photo a name first.');
    return;
  }
  const textarea = dom.form.elements.review;
  const tag = `\\photo[${tagName}]`;
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  const prefix = before && !before.endsWith('\n') ? '\n' : '';
  const suffix = after && !after.startsWith('\n') ? '\n' : '';
  const inserted = `${prefix}${tag}${suffix}`;
  textarea.value = `${before}${inserted}${after}`;
  note.review = textarea.value;
  const caret = before.length + inserted.length;
  updateCount();
  controls.show('write');
  textarea.focus();
  textarea.setSelectionRange(caret, caret);
  persist();
  toast(`Inserted ${tag}`);
}

function renderBodyImages(note) {
  if (selectedNote() !== note) return;
  dom.bodyImageList.textContent = '';
  note.bodyImages = note.bodyImages || [];
  note.bodyImages.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'image-row';

    const img = document.createElement('img');
    img.src = photoUrl(item.src);
    img.alt = '';
    row.appendChild(img);

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'body-image-name';
    nameInput.value = item.name || '';
    nameInput.placeholder = 'photo-name';
    nameInput.setAttribute('aria-label', 'Body photo name');
    nameInput.addEventListener('input', () => {
      item.name = nameInput.value;
      persist();
    });
    row.appendChild(nameInput);

    row.appendChild(miniButton('insert', 'Insert photo tag into review', false, () => {
      insertBodyPhotoTag(note, item.name);
    }));

    if (isDataImage(item.src)) {
      row.appendChild(miniButton('save as file', 'Save this photo to disk', false, () => {
        const extension = item.src.slice(11, item.src.indexOf(';')) || 'png';
        downloadHref(item.src, `${slugify(note.title)}-body-${slugify(item.name) || index + 1}.${extension}`);
      }));
    }

    row.appendChild(miniButton('✕', 'Remove body photo', false, () => {
      note.bodyImages.splice(index, 1);
      persist();
      renderBodyImages(note);
    }, 'remove'));

    dom.bodyImageList.appendChild(row);
  });

  if (!note.bodyImages.length) {
    const empty = document.createElement('p');
    empty.className = 'note-empty';
    empty.textContent = 'No body photos yet.';
    dom.bodyImageList.appendChild(empty);
  }
}

function render() {
  renderSidebar();
  renderEditor();
}

/* ---------- form bindings ---------- */

dom.form.addEventListener('input', (event) => {
  const note = selectedNote();
  if (!note) return;
  const { name, value } = event.target;
  if (!name) return;
  note[name] = value;
  if (name === 'title') {
    sizeTitle();
    const row = dom.categoryList.querySelector('.note-select.is-active');
    if (dom.search.value) renderSidebar();
    else if (row) {
      row.title = value || 'Untitled note';
      row.querySelector('span').textContent = row.title;
    }
  }
  if (name === 'review') updateCount();
  if (name === 'type') {
    dom.ratingField.hidden = !RATABLE.has(note.type);
    if (!RATABLE.has(note.type)) note.rating = 0;
    renderStars(note);
    controls.sync();
  }
  if (name === 'categoryId') {
    folded.delete(note.categoryId);
    renderSidebar();
  }
  persist();
});

dom.form.elements.title.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    dom.form.elements.creator.focus();
  }
});

dom.form.addEventListener('submit', (event) => event.preventDefault());

dom.starInput.addEventListener('pointerleave', () => {
  dom.starInput.querySelectorAll('.star-button').forEach((el) => el.classList.remove('is-hover'));
});

/* ---------- images ---------- */

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Could not decode image'));
      image.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL('image/webp', 0.85);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function addFiles(files) {
  const note = selectedNote();
  if (!note) return;
  for (const file of files) {
    try {
      note.images.push(await resizeImage(file));
    } catch (error) {
      toast(`${file.name}: ${error.message}`);
    }
  }
  persist();
  renderImages(note);
  renderSidebar();
  toast('Photo added.');
}

dom.fileInput.addEventListener('change', () => {
  if (dom.fileInput.files.length) addFiles([...dom.fileInput.files]);
  dom.fileInput.value = '';
});

async function addBodyFiles(files) {
  const note = selectedNote();
  if (!note) return;
  note.bodyImages = note.bodyImages || [];
  for (const file of files) {
    try {
      const src = await resizeImage(file);
      const name = uniquePhotoName(photoNameFromPath(file.name), note.bodyImages);
      note.bodyImages.push({ name, src });
    } catch (error) {
      toast(`${file.name}: ${error.message}`);
    }
  }
  persist();
  renderBodyImages(note);
  toast('Body photo added.');
}

dom.bodyFileInput.addEventListener('change', () => {
  if (dom.bodyFileInput.files.length) addBodyFiles([...dom.bodyFileInput.files]);
  dom.bodyFileInput.value = '';
});

/* ---------- import / export ---------- */

function downloadHref(href, filename) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function exportJson(data = state) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

dom.jsonInput.addEventListener('change', () => {
  const file = dom.jsonInput.files[0];
  dom.jsonInput.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = normalize(JSON.parse(reader.result));
      persist();
      openLibrary();
      toast('JSON imported.');
    } catch (error) {
      toast('That file is not valid notes JSON.');
    }
  };
  reader.readAsText(file);
});

/* ---------- pin lock ---------- */

const PIN_STORE = 'peace-admin-pin';
const PIN_SESSION = 'peace-admin-unlocked';
const PIN_FAILS = 'peace-admin-fails';
const PIN_UNTIL = 'peace-admin-locked-until';

let setupMode = false;
let booted = false;

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

function bytesToHex(buffer) {
  return [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function pinConfig() {
  const fromFile = window.ADMIN_PIN || {};
  if (fromFile.hash && fromFile.salt) return fromFile;
  try {
    const local = JSON.parse(localStorage.getItem(PIN_STORE) || 'null');
    if (local && local.hash && local.salt) return local;
  } catch (error) {
    /* ignore unreadable local pin */
  }
  return null;
}

async function derivePin(pin, salt, iterations) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: hexToBytes(salt), iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return bytesToHex(bits);
}

function lockError(message) {
  dom.lockError.textContent = message;
  dom.lockError.hidden = !message;
}

function cooldownLeft() {
  const until = Number(localStorage.getItem(PIN_UNTIL) || 0);
  return Math.max(0, Math.ceil((until - Date.now()) / 1000));
}

function showLock({ setup }) {
  setupMode = setup;
  controls.show('write');
  document.body.classList.add('is-locked');
  dom.lockConfirm.hidden = !setup;
  dom.lockConfirm.value = '';
  dom.lockInput.value = '';
  dom.lockInput.placeholder = setup ? 'New PIN' : 'PIN';
  dom.lockSubmit.textContent = setup ? 'Set PIN' : 'Unlock';
  dom.lockMsg.textContent = setup
    ? 'Choose a PIN of at least four characters. Only you should know it.'
    : 'Enter your PIN to edit.';
  dom.lockHint.textContent = setup
    ? 'The PIN is stored as a PBKDF2 hash. Anyone who reads this page’s source can bypass the screen, so treat it as a lock on the door, not a vault — your notes can only change in the repository, and that still needs your commit or token.'
    : '';
  lockError('');
  dom.lockInput.focus();
}

function unlock(config) {
  sessionStorage.setItem(PIN_SESSION, config.hash);
  localStorage.removeItem(PIN_FAILS);
  localStorage.removeItem(PIN_UNTIL);
  document.body.classList.remove('is-locked');
  if (!booted) {
    booted = true;
    boot();
  }
}

async function handleLockSubmit(event) {
  event.preventDefault();
  const pin = dom.lockInput.value;
  if (!crypto.subtle) {
    lockError('PIN needs a secure page — open the site over https or on localhost.');
    return;
  }

  if (setupMode) {
    if (pin.length < 4) {
      lockError('Use at least four characters.');
      return;
    }
    if (pin !== dom.lockConfirm.value) {
      lockError('The two PINs do not match.');
      return;
    }
    const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    const iterations = 250000;
    const config = { salt, hash: await derivePin(pin, salt, iterations), iterations };
    localStorage.setItem(PIN_STORE, JSON.stringify(config));
    downloadPinFile(config);
    unlock(config);
    toast('PIN set — replace admin/pin.js with the download and commit it.');
    return;
  }

  const wait = cooldownLeft();
  if (wait) {
    lockError(`Too many attempts. Try again in ${wait}s.`);
    return;
  }

  const config = pinConfig();
  const hash = await derivePin(pin, config.salt, config.iterations || 250000);
  if (hash === config.hash) {
    unlock(config);
    return;
  }

  const fails = Number(localStorage.getItem(PIN_FAILS) || 0) + 1;
  localStorage.setItem(PIN_FAILS, String(fails));
  if (fails >= 5) localStorage.setItem(PIN_UNTIL, String(Date.now() + (fails - 4) * 30000));
  dom.lockInput.value = '';
  lockError(fails >= 5 ? `Wrong PIN. Locked for ${(fails - 4) * 30}s.` : 'Wrong PIN.');
}

function downloadPinFile(config) {
  const body = `/* PIN for /admin. Generated by the admin screen — safe to commit, it holds no plain PIN. */\n`
    + `window.ADMIN_PIN = {\n`
    + `  salt: '${config.salt}',\n`
    + `  hash: '${config.hash}',\n`
    + `  iterations: ${config.iterations},\n`
    + `};\n`;
  const url = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }));
  downloadHref(url, 'pin.js');
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

dom.lockBox.addEventListener('submit', handleLockSubmit);

function startLock() {
  const config = pinConfig();
  if (!config) {
    showLock({ setup: true });
    return;
  }
  if (sessionStorage.getItem(PIN_SESSION) === config.hash) {
    unlock(config);
    return;
  }
  showLock({ setup: false });
}

/* ---------- github publishing ---------- */

const GH_STORE = 'peace-admin-github';

function defaultGithub() {
  const host = location.hostname;
  const owner = host.endsWith('.github.io') ? host.split('.')[0] : '';
  return { token: '', owner, repo: host.endsWith('.github.io') ? host : '', branch: 'main' };
}

function githubConfig() {
  const raw = localStorage.getItem(GH_STORE) || sessionStorage.getItem(GH_STORE);
  if (!raw) return defaultGithub();
  try {
    return { ...defaultGithub(), ...JSON.parse(raw) };
  } catch (error) {
    return defaultGithub();
  }
}

function saveGithubConfig(config, remember) {
  const raw = JSON.stringify(config);
  localStorage.removeItem(GH_STORE);
  sessionStorage.removeItem(GH_STORE);
  (remember ? localStorage : sessionStorage).setItem(GH_STORE, raw);
}

async function gh(config, path, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${config.token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) throw new Error('Token rejected — check or regenerate it.');
    if (response.status === 404) throw new Error('Repository not found, or the token lacks Contents access.');
    throw new Error(data.message || `GitHub error ${response.status}`);
  }
  return data;
}

function utf8ToBase64(text) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

async function publish() {
  const config = githubConfig();
  if (!config.token || !config.owner || !config.repo) {
    toast('Add a token first.');
    openGithubSheet();
    return;
  }

  const base = `/repos/${config.owner}/${config.repo}`;
  const branch = config.branch || 'main';
  const publishedState = {
    ...state,
    notes: state.notes.map((note) => ({
      ...note,
      images: [...note.images],
      bodyImages: (note.bodyImages || []).map((item) => ({ ...item, name: (item.name || '').trim() })),
    })),
  };
  const uploads = [];
  const stamp = Date.now().toString(36).slice(-4);

  publishedState.notes.forEach((note) => {
    note.images.forEach((src, index) => {
      if (!isDataImage(src)) return;
      const extension = src.slice(11, src.indexOf(';')) || 'png';
      const path = `assets/covers/${slugify(note.title)}-${index + 1}-${stamp}.${extension}`;
      uploads.push({ path, base64: src.slice(src.indexOf(',') + 1), note, index });
    });
    (note.bodyImages || []).forEach((item, index) => {
      if (!isDataImage(item.src)) return;
      const extension = item.src.slice(11, item.src.indexOf(';')) || 'png';
      const label = slugify(item.name) || String(index + 1);
      const path = `assets/covers/${slugify(note.title)}-body-${label}-${stamp}.${extension}`;
      uploads.push({ path, base64: item.src.slice(item.src.indexOf(',') + 1), target: item });
    });
  });

  toast(uploads.length ? `Publishing ${uploads.length} photo(s) and notes.json…` : 'Publishing notes.json…');

  try {
    const ref = await gh(config, `${base}/git/ref/heads/${branch}`);
    const parent = ref.object.sha;
    const parentCommit = await gh(config, `${base}/git/commits/${parent}`);

    const tree = [];
    for (const upload of uploads) {
      const blob = await gh(config, `${base}/git/blobs`, {
        method: 'POST',
        body: JSON.stringify({ content: upload.base64, encoding: 'base64' }),
      });
      tree.push({ path: upload.path, mode: '100644', type: 'blob', sha: blob.sha });
      if (upload.target) upload.target.src = upload.path;
      else upload.note.images[upload.index] = upload.path;
    }

    tree.push({ path: 'notes.json', mode: '100644', type: 'blob', content: exportJson(publishedState) });

    const newTree = await gh(config, `${base}/git/trees`, {
      method: 'POST',
      body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree }),
    });
    const commit = await gh(config, `${base}/git/commits`, {
      method: 'POST',
      body: JSON.stringify({
        message: uploads.length ? `Update notes and ${uploads.length} photo(s)` : 'Update notes',
        tree: newTree.sha,
        parents: [parent],
      }),
    });
    await gh(config, `${base}/git/refs/heads/${branch}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha }),
    });

    state = publishedState;
    persist();
    render();
    dom.dirtyFlag.hidden = true;
    toast('Published. GitHub Pages rebuilds in about a minute.');
  } catch (error) {
    const message = /fast forward/i.test(error.message)
      ? 'The branch moved on GitHub. Use “Reload published”, redo the edit, then publish again.'
      : error.message;
    toast(message);
  }
}

function openGithubSheet() {
  const config = githubConfig();
  const fields = dom.githubSheet.querySelector('form').elements;
  fields.token.value = config.token;
  fields.owner.value = config.owner;
  fields.repo.value = config.repo;
  fields.branch.value = config.branch || 'main';
  fields.remember.checked = Boolean(localStorage.getItem(GH_STORE));
  dom.githubSheet.showModal();
}

/* ---------- toolbar ---------- */

const actions = {
  covers: () => controls.show('covers', true),
  'archive-note': () => {
    const note = selectedNote();
    if (!note) return;
    note.archived = !note.archived;
    const restored = !note.archived;
    selectedId = null;
    persist();
    render();
    toast(restored ? 'Note restored. Publish to show it on the site.' : 'Note archived. Publish to hide it from the site.');
  },
  'add-category': () => {
    const title = 'New category';
    state.categories.push({
      id: uniqueId(slugify(title), state.categories.map((category) => category.id)),
      title,
      emptyText: '',
    });
    dom.search.value = '';
    persist();
    render();
    const field = dom.categoryList.querySelector('.category:last-child .category-title');
    field?.focus();
    field?.select();
  },
  'add-note': () => {
    if (!state.categories.length) {
      toast('Create a category first.');
      return;
    }
    const current = selectedNote();
    listView = 'active';
    dom.search.value = '';
    const note = {
      id: uniqueId('untitled-note', state.notes.map((item) => item.id)),
      categoryId: current ? current.categoryId : state.categories[0].id,
      title: 'Untitled note',
      type: 'movie',
      creator: '',
      rating: 0,
      images: [],
      bodyImages: [],
      review: '',
      archived: false,
    };
    state.notes.push(note);
    persist();
    selectNote(note);
    dom.form.elements.title.focus();
    dom.form.elements.title.select();
  },
  'delete-note': () => {
    const note = selectedNote();
    if (!note || !confirm(`Delete "${note.title}"?`)) return;
    state.notes = state.notes.filter((item) => item !== note);
    selectedId = null;
    persist();
    render();
  },
  'add-path': () => {
    const note = selectedNote();
    const value = dom.pathInput.value.trim();
    if (!note || !value) return;
    note.images.push(value.replace(/^\.?\//, ''));
    dom.pathInput.value = '';
    persist();
    renderImages(note);
    renderSidebar();
  },
  'add-file': () => dom.fileInput.click(),
  'add-body-path': () => {
    const note = selectedNote();
    const value = dom.bodyPathInput.value.trim();
    if (!note || !value) return;
    note.bodyImages = note.bodyImages || [];
    const src = value.replace(/^\.?\//, '');
    const name = uniquePhotoName(photoNameFromPath(src), note.bodyImages);
    note.bodyImages.push({ name, src });
    dom.bodyPathInput.value = '';
    persist();
    renderBodyImages(note);
  },
  'add-body-file': () => dom.bodyFileInput.click(),
  import: () => dom.jsonInput.click(),
  reload: async () => {
    if (!confirm('Discard the local draft and reload the published notes.json?')) return;
    try {
      state = await loadPublished();
      localStorage.removeItem(DRAFT_KEY);
      dom.dirtyFlag.hidden = true;
      openLibrary();
      toast('Published notes reloaded.');
    } catch (error) {
      toast(error.message);
    }
  },
  copy: async () => {
    try {
      await navigator.clipboard.writeText(exportJson());
      toast('JSON copied to clipboard.');
    } catch (error) {
      toast('Clipboard blocked — use Download instead.');
    }
  },
  download: () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    downloadHref(url, 'notes.json');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Downloaded — replace notes.json at the repo root and commit.');
  },
  theme: () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, dark ? 'light' : 'dark');
  },
  lock: () => {
    sessionStorage.removeItem(PIN_SESSION);
    showLock({ setup: false });
  },
  pin: () => {
    sessionStorage.removeItem(PIN_SESSION);
    showLock({ setup: true });
  },
  publish,
  github: openGithubSheet,
  'github-cancel': () => dom.githubSheet.close(),
  'github-save': () => {
    const fields = dom.githubSheet.querySelector('form').elements;
    saveGithubConfig({
      token: fields.token.value.trim(),
      owner: fields.owner.value.trim(),
      repo: fields.repo.value.trim(),
      branch: fields.branch.value.trim() || 'main',
    }, fields.remember.checked);
    dom.githubSheet.close();
    toast('Token saved in this browser.');
  },
  'github-clear': () => {
    localStorage.removeItem(GH_STORE);
    sessionStorage.removeItem(GH_STORE);
    dom.githubSheet.close();
    toast('Token forgotten.');
  },
};

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const action = actions[trigger.dataset.action];
  if (action) action();
});

document.querySelectorAll('.list-tab').forEach((tab) => tab.addEventListener('click', () => {
  listView = tab.dataset.view;
  selectedId = state.notes.find(note => note.archived === (listView === 'archived'))?.id ?? null;
  render();
}));
dom.search.addEventListener('input', renderSidebar);

dom.pathInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    actions['add-path']();
  }
});

dom.bodyPathInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    actions['add-body-path']();
  }
});

const storedTheme = localStorage.getItem(THEME_KEY);
document.documentElement.dataset.theme = storedTheme
  || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

startLock();
