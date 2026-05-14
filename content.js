let popupContainer = null;
let shadowRoot = null;
let currentSelection = '';
let selectionTimer = null;
let isInteracting = false;

function initPopup() {
  if (popupContainer) return;

  popupContainer = document.createElement('div');
  popupContainer.id = 'snip-extension-popup-container';
  document.body.appendChild(popupContainer);

  shadowRoot = popupContainer.attachShadow({ mode: 'open' });

  const style = document.createElement('style');
  style.textContent = `
    .snip-popup {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 2147483647;
      background: rgba(15, 23, 42, 0.85);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 16px;
      padding: 20px;
      width: 280px;
      box-shadow: 0 10px 40px -10px rgba(0, 0, 0, 0.5), 0 0 20px rgba(99, 102, 241, 0.1);
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      gap: 16px;
      transform: translateY(120%);
      opacity: 0;
      transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.4s ease;
      pointer-events: none;
    }
    
    .snip-popup.show {
      transform: translateY(0);
      opacity: 1;
      pointer-events: auto;
    }

    .snip-header {
      font-size: 15px;
      font-weight: 600;
      margin: 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      letter-spacing: -0.01em;
    }
    
    .snip-close {
      cursor: pointer;
      color: #94a3b8;
      transition: color 0.2s, transform 0.2s;
      font-size: 20px;
      line-height: 1;
      padding: 4px;
      margin: -4px;
      border-radius: 50%;
      user-select: none;
    }
    
    .snip-close:hover {
      color: #f8fafc;
      background: rgba(255,255,255,0.1);
    }

    .snip-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .snip-input-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .snip-input-group label {
      font-size: 12px;
      color: #cbd5e1;
      font-weight: 500;
      margin-left: 2px;
    }

    .snip-popup input {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      padding: 10px 14px;
      color: #f8fafc;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
      font-family: inherit;
    }

    .snip-popup input:focus {
      border-color: #818cf8;
      background: rgba(255, 255, 255, 0.1);
      box-shadow: 0 0 0 3px rgba(129, 140, 248, 0.2);
    }

    .snip-popup input::placeholder {
      color: #64748b;
    }

    .snip-popup button {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      border: none;
      border-radius: 8px;
      padding: 12px;
      font-weight: 600;
      cursor: pointer;
      font-size: 14px;
      transition: transform 0.2s, box-shadow 0.2s, filter 0.2s;
      box-shadow: 0 4px 14px rgba(99, 102, 241, 0.4);
      margin-top: 4px;
      font-family: inherit;
    }

    .snip-popup button:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
      filter: brightness(1.1);
    }

    .snip-popup button:active {
      transform: translateY(1px);
      box-shadow: 0 2px 8px rgba(99, 102, 241, 0.4);
    }

    .snip-popup button:disabled {
      background: #475569;
      box-shadow: none;
      cursor: not-allowed;
      transform: none;
      color: #94a3b8;
    }

    .snip-success {
      display: none;
      text-align: center;
      padding: 24px 0;
      animation: fadeIn 0.3s ease;
    }

    .snip-success-icon {
      width: 48px;
      height: 48px;
      background: #10b981;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      box-shadow: 0 0 20px rgba(16, 185, 129, 0.4);
    }

    .snip-success-icon svg {
      width: 24px;
      height: 24px;
      color: white;
    }

    .snip-success-text {
      color: #f8fafc;
      font-weight: 600;
      font-size: 16px;
    }
    
    .snip-success-subtext {
      color: #94a3b8;
      font-size: 13px;
      margin-top: 6px;
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
  `;

  const popup = document.createElement('div');
  popup.className = 'snip-popup';
  popup.id = 'snip-popup';

  popup.innerHTML = `
    <div class="snip-header">
      <span>Save Snippet</span>
      <span class="snip-close" id="snip-close">&times;</span>
    </div>
    <div class="snip-form" id="snip-form">
      <div class="snip-input-group">
        <label for="snip-project">Project (Optional)</label>
        <input type="text" id="snip-project" placeholder="e.g. Research" autocomplete="off">
      </div>
      <div class="snip-input-group">
        <label for="snip-title">Title (Optional)</label>
        <input type="text" id="snip-title" placeholder="e.g. Interesting fact" autocomplete="off">
      </div>
      <button id="snip-save">Save to API</button>
    </div>
    <div class="snip-success" id="snip-success">
      <div class="snip-success-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </div>
      <div class="snip-success-text">Saved Successfully</div>
      <div class="snip-success-subtext">Sent to local API</div>
    </div>
  `;

  shadowRoot.appendChild(style);
  shadowRoot.appendChild(popup);

  shadowRoot.getElementById('snip-save').addEventListener('click', saveSnippet);
  shadowRoot.getElementById('snip-close').addEventListener('click', () => {
    isInteracting = false;
    hidePopup();
  });
}

function showPopup(text) {
  currentSelection = text;
  initPopup();
  
  const popup = shadowRoot.getElementById('snip-popup');
  
  if (!popup.classList.contains('show')) {
    const form = shadowRoot.getElementById('snip-form');
    const successMsg = shadowRoot.getElementById('snip-success');
    const saveBtn = shadowRoot.getElementById('snip-save');
    
    form.style.display = 'flex';
    successMsg.style.display = 'none';
    saveBtn.disabled = false;
    saveBtn.textContent = 'Save to API';
    shadowRoot.getElementById('snip-project').value = '';
    shadowRoot.getElementById('snip-title').value = '';
  }
  
  popup.classList.add('show');
}

function hidePopup() {
  if (!shadowRoot) return;
  const popup = shadowRoot.getElementById('snip-popup');
  if (popup) {
    popup.classList.remove('show');
  }
}

async function saveSnippet() {
  const project = shadowRoot.getElementById('snip-project').value.trim();
  const title = shadowRoot.getElementById('snip-title').value.trim();
  const saveBtn = shadowRoot.getElementById('snip-save');
  const form = shadowRoot.getElementById('snip-form');
  const successMsg = shadowRoot.getElementById('snip-success');

  saveBtn.disabled = true;
  saveBtn.textContent = 'Saving...';

  const payload = {
    content: currentSelection,
    project: project,
    title: title
  };

  try {
    const response = await fetch('http://localhost:3030/api/snippets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      form.style.display = 'none';
      successMsg.style.display = 'block';
      setTimeout(() => {
        hidePopup();
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
        }
      }, 2000);
    } else {
      throw new Error('Server returned ' + response.status);
    }
  } catch (error) {
    console.error('Snip Extension Error:', error);
    saveBtn.disabled = false;
    saveBtn.textContent = 'Error - Try Again';
    saveBtn.style.background = '#ef4444';
    setTimeout(() => {
      saveBtn.style.background = '';
      saveBtn.textContent = 'Save to API';
    }, 3000);
  }
}

document.addEventListener('selectionchange', () => {
  clearTimeout(selectionTimer);
  
  selectionTimer = setTimeout(() => {
    const selection = window.getSelection().toString().trim();
    
    if (selection.length > 0) {
      showPopup(selection);
    } else {
      let hasFocus = false;
      if (shadowRoot && shadowRoot.activeElement) {
        hasFocus = true;
      }
      
      if (!isInteracting && !hasFocus) {
        hidePopup();
      }
    }
  }, 400);
});

document.addEventListener('mousedown', (e) => {
  if (popupContainer && e.composedPath().includes(popupContainer)) {
    isInteracting = true;
  } else {
    isInteracting = false;
    
    setTimeout(() => {
      if (window.getSelection().toString().trim().length === 0) {
        hidePopup();
      }
    }, 10);
  }
});