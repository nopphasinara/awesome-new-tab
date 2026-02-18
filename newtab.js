// Storage Manager
const storage = {
    get: async (key) => {
        if (typeof browser !== 'undefined' && browser.storage?.local) {
            return await browser.storage.local.get(key);
        } else if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise(r => chrome.storage.local.get(key, r));
        } else {
            const data = localStorage.getItem(key);
            return { [key]: data ? JSON.parse(data) : null };
        }
    },
    set: async (obj) => {
        if (typeof browser !== 'undefined' && browser.storage?.local) {
            return await browser.storage.local.set(obj);
        } else if (typeof chrome !== 'undefined' && chrome.storage?.local) {
            return new Promise(r => chrome.storage.local.set(obj, r));
        } else {
            for (const k in obj) localStorage.setItem(k, JSON.stringify(obj[k]));
        }
    }
};

let shortcuts = [];
let draggedItemIndex = null;
let editingShortcutId = null;
let customImageData = null; 
const gridEl = document.getElementById('shortcutGrid');

// Redirect to AI Search
function redirectToAI() {
    const input = document.getElementById('aiInput');
    const prompt = input.value.trim();
    if (prompt) {
        window.location.href = `https://www.google.com/search?q=${encodeURIComponent(prompt)}&udm=50`;
    }
}

// Load Shortcuts
async function loadShortcuts() {
    const result = await storage.get('shortcuts');
    shortcuts = result.shortcuts || [
        { id: 1, name: 'Google', url: 'https://www.google.com', customIcon: null },
        { id: 2, name: 'Gemini', url: 'https://gemini.google.com', customIcon: null },
        { id: 3, name: 'YouTube', url: 'https://www.youtube.com', customIcon: null },
        { id: 4, name: 'Gmail', url: 'https://mail.google.com', customIcon: null }
    ];
    render();
}

function render() {
    if (!gridEl) return;
    gridEl.innerHTML = '';
    
    shortcuts.forEach((item, index) => {
        let domain = "";
        try { domain = new URL(item.url).hostname; } catch (e) { domain = item.url; }
        
        // Screenshot service for fallback
        const screenshotUrl = `https://s.wordpress.com/mshots/v1/${encodeURIComponent(item.url)}?w=400`;
        const previewImg = item.customIcon || screenshotUrl;

        const container = document.createElement('div');
        container.className = 'shortcut-item-container';
        container.setAttribute('draggable', true);
        container.setAttribute('data-index', index);

        container.innerHTML = `
            <a href="${item.url}" class="shortcut-link-wrapper">
                <div class="shortcut-card-preview" style="background-image: url('${previewImg}')">
                    <div class="card-overlay-hover"></div>
                </div>
                <div class="shortcut-info-outer">
                    <img src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" class="mini-favicon" alt="">
                    <span class="site-name-outer">${item.name}</span>
                </div>
            </a>
            <div class="card-actions-outer">
                <button class="edit-btn-action" title="แก้ไข">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                </button>
                <button class="delete-btn-action" title="ลบ">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18m-2 0v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6m3 0V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                </button>
            </div>
        `;

        container.querySelector('.edit-btn-action').addEventListener('click', (e) => {
            e.preventDefault();
            openEditModal(item.id);
        });

        container.querySelector('.delete-btn-action').addEventListener('click', (e) => {
            e.preventDefault();
            removeShortcut(item.id);
        });

        container.addEventListener('dragstart', handleDragStart);
        container.addEventListener('dragover', (e) => e.preventDefault());
        container.addEventListener('drop', handleDrop);
        container.addEventListener('dragend', handleDragEnd);

        gridEl.appendChild(container);
    });
}

// Action Handlers
async function removeShortcut(id) {
    shortcuts = shortcuts.filter(s => s.id !== id);
    await storage.set({ shortcuts });
    render();
}

function openEditModal(id) {
    const shortcut = shortcuts.find(s => s.id === id);
    if (shortcut) {
        editingShortcutId = id;
        customImageData = shortcut.customIcon;
        document.getElementById('modalTitle').textContent = "แก้ไขทางลัด";
        document.getElementById('siteName').value = shortcut.name;
        document.getElementById('siteUrl').value = shortcut.url;
        document.getElementById('imagePreview').src = shortcut.customIcon || "";
        document.getElementById('imagePreviewContainer').style.display = shortcut.customIcon ? "block" : "none";
        document.getElementById('modal').classList.add('active');
    }
}

// Drag & Drop
function handleDragStart(e) {
    draggedItemIndex = parseInt(this.getAttribute('data-index'));
    this.classList.add('dragging');
}

function handleDrop(e) {
    const targetIndex = parseInt(this.getAttribute('data-index'));
    if (draggedItemIndex !== targetIndex) {
        const movedItem = shortcuts.splice(draggedItemIndex, 1)[0];
        shortcuts.splice(targetIndex, 0, movedItem);
        storage.set({ shortcuts });
        render();
    }
}

function handleDragEnd() {
    this.classList.remove('dragging');
}

// File Upload
document.getElementById('siteIcon').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            customImageData = event.target.result;
            document.getElementById('imagePreview').src = customImageData;
            document.getElementById('imagePreviewContainer').style.display = "block";
        };
        reader.readAsDataURL(file);
    }
});

// Event Listeners
document.getElementById('aiInput')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') redirectToAI();
});
document.getElementById('sendAi')?.addEventListener('click', redirectToAI);
document.getElementById('openModal').addEventListener('click', () => {
    editingShortcutId = null;
    customImageData = null;
    document.getElementById('modalTitle').textContent = "เพิ่มทางลัด";
    document.getElementById('siteName').value = "";
    document.getElementById('siteUrl').value = "";
    document.getElementById('imagePreviewContainer').style.display = "none";
    document.getElementById('modal').classList.add('active');
});
document.getElementById('closeModal').addEventListener('click', () => {
    document.getElementById('modal').classList.remove('active');
});
document.getElementById('saveShortcut').addEventListener('click', async () => {
    const name = document.getElementById('siteName').value.trim();
    let url = document.getElementById('siteUrl').value.trim();
    if (name && url) {
        if (!url.startsWith('http')) url = 'https://' + url;
        if (editingShortcutId !== null) {
            const idx = shortcuts.findIndex(s => s.id === editingShortcutId);
            if (idx !== -1) shortcuts[idx] = { ...shortcuts[idx], name, url, customIcon: customImageData };
        } else {
            shortcuts.push({ id: Date.now(), name, url, customIcon: customImageData });
        }
        await storage.set({ shortcuts });
        render();
        document.getElementById('modal').classList.remove('active');
    }
});

loadShortcuts();