// ==========================================================================
// STATE MANAGEMENT & INITIALIZATION
// ==========================================================================
const state = {
  theme: 'dark',
  apiKey: '',
  activeConfigTab: 'tab-manual',
  activePreviewTab: 'view-preview',
  uploadedFiles: [], // Array of { name, content }
  generatedMarkdown: ''
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  loadSavedSettings();
  initTheme();
  setupEventListeners();
});

// Load settings from localStorage
function loadSavedSettings() {
  state.apiKey = localStorage.getItem('gemini_api_key') || '';
  state.theme = localStorage.getItem('app_theme') || 'dark';
  
  if (state.apiKey) {
    document.getElementById('input-api-key').value = state.apiKey;
  }
}

// Initialize light/dark theme
function initTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
}

// ==========================================================================
// EVENT LISTENERS SETUP
// ==========================================================================
function setupEventListeners() {
  // Theme Toggle
  document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);

  // Settings Modal Buttons
  document.getElementById('btn-settings').addEventListener('click', showSettingsModal);
  document.getElementById('btn-close-settings').addEventListener('click', hideSettingsModal);
  document.getElementById('btn-cancel-settings').addEventListener('click', hideSettingsModal);
  document.getElementById('btn-save-settings').addEventListener('click', saveSettings);

  // Config tab switcher
  const configTabs = document.querySelectorAll('#config-tabs .tab-btn');
  configTabs.forEach(btn => {
    btn.addEventListener('click', (e) => switchTab(e, 'config-tabs', 'tab-content'));
  });

  // Preview tab switcher
  const previewTabs = document.querySelectorAll('.preview-mode-selectors .preview-tab');
  previewTabs.forEach(btn => {
    btn.addEventListener('click', (e) => switchTab(e, 'preview-mode-selectors', 'view-content'));
  });

  // File Dropzone interaction
  const dropzone = document.getElementById('file-dropzone');
  const fileInput = document.getElementById('input-file-uploader');

  dropzone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFileSelect);

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  });

  document.getElementById('btn-clear-files').addEventListener('click', clearFiles);

  // Generate Button
  document.getElementById('btn-generate').addEventListener('click', generateReadme);

  // Editor Input Listener
  const editor = document.getElementById('markdown-editor');
  editor.addEventListener('input', () => {
    state.generatedMarkdown = editor.value;
    updatePreview(state.generatedMarkdown);
  });

  // Copy and Download Buttons
  document.getElementById('btn-copy').addEventListener('click', copyToClipboard);
  document.getElementById('btn-download').addEventListener('click', downloadReadmeFile);

  // Markdown Utility Helpers
  const utilityBtns = document.querySelectorAll('.btn-utility');
  utilityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const textToInsert = btn.getAttribute('data-insert');
      insertAtCursor(editor, textToInsert);
    });
  });
}

// ==========================================================================
// UI ACTIONS & INTERACTION
// ==========================================================================
function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('app_theme', state.theme);
}

function showSettingsModal() {
  document.getElementById('modal-settings').classList.remove('hidden');
}

function hideSettingsModal() {
  document.getElementById('modal-settings').classList.add('hidden');
}

function saveSettings() {
  const newKey = document.getElementById('input-api-key').value.trim();
  state.apiKey = newKey;
  localStorage.setItem('gemini_api_key', newKey);
  hideSettingsModal();
  showToast('Settings saved successfully!');
}

function switchTab(event, parentClass, contentClass) {
  const clickedBtn = event.currentTarget;
  const targetId = clickedBtn.getAttribute('data-tab') || clickedBtn.getAttribute('data-view');
  
  // Find all sibling buttons
  const siblingBtns = clickedBtn.parentElement.querySelectorAll('button');
  siblingBtns.forEach(btn => btn.classList.remove('active'));
  clickedBtn.classList.add('active');

  // Toggle visible panels
  const isWorkspaceTab = parentClass === 'config-tabs';
  const contents = document.querySelectorAll(isWorkspaceTab ? '.tab-content' : '.view-content');
  contents.forEach(content => {
    if (content.id === targetId) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });

  if (isWorkspaceTab) {
    state.activeConfigTab = targetId;
  } else {
    state.activePreviewTab = targetId;
    // Force sync editor contents to preview when switching tabs
    if (targetId === 'view-preview') {
      updatePreview(state.generatedMarkdown);
    }
  }
}

function showToast(message) {
  const toast = document.getElementById('toast-message');
  toast.innerText = message;
  toast.classList.remove('hidden');
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 2500);
}

// ==========================================================================
// FILE HANDLERS & PROJECT SCANNING
// ==========================================================================
function handleFileSelect(e) {
  if (e.target.files.length > 0) {
    processFiles(e.target.files);
  }
}

function processFiles(filesList) {
  const filesArray = Array.from(filesList);
  const remainingSlots = 5 - state.uploadedFiles.length;
  
  if (remainingSlots <= 0) {
    alert('You have already uploaded the maximum limit of 5 files.');
    return;
  }

  const filesToProcess = filesArray.slice(0, remainingSlots);
  let filesLoaded = 0;

  filesToProcess.forEach(file => {
    // Check file size (limit to 1MB)
    if (file.size > 1024 * 1024) {
      alert(`File ${file.name} is too large (max 1MB).`);
      return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
      state.uploadedFiles.push({
        name: file.name,
        content: e.target.result
      });
      
      filesLoaded++;
      if (filesLoaded === filesToProcess.length) {
        updateFilesUI();
        // Perform auto analysis on files
        analyzeProjectCode();
      }
    };
    reader.readAsText(file);
  });
}

function updateFilesUI() {
  const fileContainer = document.getElementById('uploaded-files-container') || document.getElementById('uploaded-files-list');
  const itemsList = document.getElementById('file-list-items');
  const countLabel = document.getElementById('file-count');

  if (state.uploadedFiles.length === 0) {
    fileContainer.classList.add('hidden');
    return;
  }

  fileContainer.classList.remove('hidden');
  countLabel.innerText = state.uploadedFiles.length;
  itemsList.innerHTML = '';

  state.uploadedFiles.forEach((file, index) => {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.innerHTML = `
      <div class="file-name-info">
        <span>📄</span>
        <span class="file-name-txt" title="${file.name}">${file.name}</span>
      </div>
      <button class="file-remove-btn" data-index="${index}">&times;</button>
    `;
    
    li.querySelector('.file-remove-btn').addEventListener('click', (e) => {
      const idx = parseInt(e.currentTarget.getAttribute('data-index'));
      state.uploadedFiles.splice(idx, 1);
      updateFilesUI();
    });

    itemsList.appendChild(li);
  });
}

function clearFiles() {
  state.uploadedFiles = [];
  updateFilesUI();
  document.getElementById('analysis-summary-card').classList.add('hidden');
}

// Auto-analyze project details from file snippets using backend API
async function analyzeProjectCode() {
  if (state.uploadedFiles.length === 0) return;

  const btnGenerate = document.getElementById('btn-generate');
  const analysisCard = document.getElementById('analysis-summary-card');
  
  btnGenerate.disabled = true;
  showToast('Analyzing code files for context...');

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (state.apiKey) {
      headers['x-api-key'] = state.apiKey;
    }

    const response = await fetch('/api/analyze-files', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({ files: state.uploadedFiles })
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Server error during analysis');
    }

    const result = await response.json();
    
    // Auto populate the Manual Entry form with the AI scan results
    if (result.projectName) document.getElementById('input-project-name').value = result.projectName;
    if (result.shortDescription) document.getElementById('input-description').value = result.shortDescription;
    
    if (result.techStack) {
      document.getElementById('input-tech-stack').value = Array.isArray(result.techStack) 
        ? result.techStack.join(', ') 
        : result.techStack;
    }

    if (result.features) {
      document.getElementById('input-features').value = Array.isArray(result.features)
        ? result.features.join('\n')
        : result.features;
    }

    if (result.installation) {
      document.getElementById('input-installation').value = Array.isArray(result.installation)
        ? result.installation.join('\n')
        : result.installation;
    }

    if (result.usage) {
      document.getElementById('input-usage').value = result.usage;
    }

    analysisCard.classList.remove('hidden');
    showToast('AI analysis completed! Form auto-populated.');

  } catch (error) {
    console.error('File analysis failed:', error);
    showToast(`Scan warning: ${error.message}`);
  } finally {
    btnGenerate.disabled = false;
  }
}

// ==========================================================================
// README GENERATION & API DISPATCH
// ==========================================================================
async function generateReadme() {
  const btn = document.getElementById('btn-generate');
  const spinner = document.getElementById('generate-spinner');
  const btnText = document.getElementById('btn-generate-text');

  // Verify API key is present either locally or configured
  if (!state.apiKey) {
    showSettingsModal();
    return;
  }

  // Build prompt based on active configuration tab
  let prompt = '';
  let systemInstruction = 'You are an elite developer and copywriter. You generate README.md files that look gorgeous, clear, and professional.';

  if (state.activeConfigTab === 'tab-manual') {
    const name = document.getElementById('input-project-name').value.trim();
    const desc = document.getElementById('input-description').value.trim();
    const stack = document.getElementById('input-tech-stack').value.trim();
    const features = document.getElementById('input-features').value.trim();
    const install = document.getElementById('input-installation').value.trim();
    const usage = document.getElementById('input-usage').value.trim();
    const license = document.getElementById('select-license').value;

    if (!name || !desc) {
      alert('Project Name and Short Description are required.');
      return;
    }

    prompt = `
Generate a beautiful, modern, professional README.md file using the following project attributes:
- **Project Name:** ${name}
- **Short Description:** ${desc}
- **Tech Stack / Technologies:** ${stack}
- **Key Features:**
${features.split('\n').map(f => `  - ${f}`).join('\n')}
- **Installation Instructions:**
${install.split('\n').map(i => `  - ${i}`).join('\n')}
- **Usage:** ${usage}
- **License:** ${license}

---
Requirements:
1. Use standard Markdown headers, bold, italics, code blocks, lists, and tables.
2. Structure the README clearly with headings like # ${name}, ## Features, ## Tech Stack, ## Getting Started (Prerequisites, Installation, Running the App), ## Usage, and ## License.
3. Include visual callouts or quotes for tips or warnings if relevant using github markdown blockquotes (e.g. > [!NOTE] or > [!IMPORTANT]).
4. Do NOT wrap the entire response in raw markdown code block tags (e.g. \`\`\`markdown ... \`\`\`). Simply return the pure markdown text.
5. Create a clean Markdown table listing the core technologies and their purpose.
`;
  } else {
    // AI Scanner Tab
    const customInstructions = document.getElementById('input-custom-prompt').value.trim();
    
    if (state.uploadedFiles.length === 0 && !customInstructions) {
      alert('Please upload some files or enter custom instructions first.');
      return;
    }

    prompt = `
Generate a complete, premium, publication-ready README.md file based on the files and instructions provided.
`;

    if (customInstructions) {
      prompt += `\nAdditional user guidelines:\n${customInstructions}\n`;
    }

    if (state.uploadedFiles.length > 0) {
      prompt += `\nProject file contexts below:\n`;
      state.uploadedFiles.forEach(f => {
        prompt += `\n--- File: ${f.name} ---\n${f.content ? f.content.substring(0, 3000) : ''}\n`;
      });
    }

    prompt += `
---
Requirements:
1. Automatically detect the project details, main purpose, installation commands, features, and folder layout.
2. Structure the documentation clearly with standard headings.
3. Build a beautiful Markdown table listing the core technologies and libraries detected.
4. Include visual alerts/callouts to guide users (e.g. > [!IMPORTANT]).
5. Do NOT enclose the entire output in raw markdown code block tags (e.g., \`\`\`markdown ... \`\`\`). Simply output the pure markdown.
`;
  }

  // Set loading states
  btn.disabled = true;
  spinner.classList.remove('hidden');
  btnText.innerText = 'Analyzing & Writing...';

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (state.apiKey) {
      headers['x-api-key'] = state.apiKey;
    }

    const response = await fetch('/api/generate', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        prompt: prompt,
        systemInstruction: systemInstruction,
        model: 'gemini-2.5-flash'
      })
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || 'Server error generating documentation');
    }

    const data = await response.json();
    state.generatedMarkdown = data.text;

    // Load to editor and preview
    document.getElementById('markdown-editor').value = state.generatedMarkdown;
    updatePreview(state.generatedMarkdown);

    // Switch preview tab to Preview Mode
    const previewTabBtn = document.getElementById('tab-btn-preview');
    if (previewTabBtn) {
      previewTabBtn.click();
    }

    showToast('README successfully generated!');

  } catch (error) {
    console.error('Generation failed:', error);
    alert(`Generation Error: ${error.message}`);
  } finally {
    btn.disabled = false;
    spinner.classList.add('hidden');
    btnText.innerText = '✨ Generate README.md';
  }
}

// ==========================================================================
// CLIENT-SIDE MARKDOWN RENDER ENGINE
// ==========================================================================
function updatePreview(markdownText) {
  const previewContainer = document.getElementById('preview-output');
  if (!markdownText) {
    previewContainer.innerHTML = `
      <div class="preview-placeholder">
        <span class="placeholder-icon">📄</span>
        <h3>No README Generated Yet</h3>
        <p>Configure your project using the left panel and click <strong>Generate README.md</strong> to begin.</p>
      </div>
    `;
    return;
  }

  // Parse markdown into HTML client-side
  previewContainer.innerHTML = parseMarkdownToHTML(markdownText);
}

/**
 * A fast, customized client-side parser to translate Markdown syntax into rich HTML structure
 */
function parseMarkdownToHTML(md) {
  let html = md;

  // Escape HTML tags to prevent XSS
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Restore back escaped Markdown alerts blockquotes (need > back)
  html = html.replace(/&gt; \[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/gi, '> [!$1]');
  html = html.replace(/^&gt; (.*)$/gm, '> $1');

  // 1. Code Blocks: ```lang ... ```
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
  });

  // 2. Headings
  html = html.replace(/^# (.*)$/gm, '<h1>$1</h1>');
  html = html.replace(/^## (.*)$/gm, '<h2>$1</h2>');
  html = html.replace(/^### (.*)$/gm, '<h3>$1</h3>');
  html = html.replace(/^#### (.*)$/gm, '<h4>$1</h4>');

  // 3. Inline Code: `code`
  html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');

  // 4. Bold and Italic
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  // 5. GitHub Alert Blocks: > [!NOTE] etc.
  html = html.replace(/^&gt;\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\n([\s\S]*?)(?=\n\n|\n[^\s&gt;]|$)/gmi, (match, type, content) => {
    const cleanedContent = content.replace(/^&gt;\s*/gm, '').trim();
    return `<div class="alert-box alert-${type.toLowerCase()}"><strong>${type.toUpperCase()}:</strong> ${cleanedContent}</div>`;
  });

  // Standard blockquotes fallback
  html = html.replace(/^&gt;\s+(.*)$/gm, '<blockquote>$1</blockquote>');

  // 6. Tables
  html = html.replace(/(\n\|[^\n]+\|\r?\n)((?:\|:?---:?)+\|(?:\r?\n)?)((?:\|[^\n]+\|(?:\r?\n)?)+)/g, (match, headerLine, alignLine, bodyLines) => {
    const parseRow = (row) => row.split('|').map(cell => cell.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
    
    const headers = parseRow(headerLine);
    const bodyRows = bodyLines.trim().split('\n').map(parseRow);
    
    let tableHtml = '<table><thead><tr>';
    headers.forEach(h => {
      tableHtml += `<th>${h}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';
    
    bodyRows.forEach(row => {
      tableHtml += '<tr>';
      row.forEach(cell => {
        tableHtml += `<td>${cell}</td>`;
      });
      tableHtml += '</tr>';
    });
    tableHtml += '</tbody></table>';
    return tableHtml;
  });

  // 7. Links: [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // 8. Lists
  // Unordered list items: - item or * item
  html = html.replace(/^[\-\*]\s+(.*)$/gm, '<li>$1</li>');
  // Group separate list items into list blocks
  html = html.replace(/(<li>.*<\/li>)+/g, '<ul>$&</ul>');
  
  // Clean up nested paragraphs inside list wrappers
  html = html.replace(/<\/ul>\s*<ul>/g, '');

  // 9. Line breaks/Horizontal rules
  html = html.replace(/^---$/gm, '<hr>');

  // 10. Paragraphs: split by double newlines, wrap in <p>, ignore headings/lists/tables/pre tags
  const blocks = html.split(/\n\n+/);
  const formattedBlocks = blocks.map(block => {
    const trimmed = block.trim();
    if (!trimmed) return '';
    // Skip if it is already an HTML block tag
    if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') || trimmed.startsWith('<ol') || 
        trimmed.startsWith('<pre') || trimmed.startsWith('<table') || trimmed.startsWith('<div') || 
        trimmed.startsWith('<blockquote') || trimmed.startsWith('<hr')) {
      return trimmed;
    }
    return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
  });
  
  return formattedBlocks.join('\n');
}

// ==========================================================================
// UTILITY ACTIONS (COPY, DOWNLOAD, INSERTION)
// ==========================================================================
function copyToClipboard() {
  const text = state.generatedMarkdown;
  if (!text) {
    alert('Nothing to copy yet! Please generate a README first.');
    return;
  }

  navigator.clipboard.writeText(text)
    .then(() => {
      showToast('Copied to clipboard!');
    })
    .catch(err => {
      console.error('Failed to copy text:', err);
      // Fallback method
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      showToast('Copied to clipboard!');
    });
}

function downloadReadmeFile() {
  const text = state.generatedMarkdown;
  if (!text) {
    alert('Nothing to download yet! Please generate a README first.');
    return;
  }

  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'README.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Downloaded README.md successfully!');
}

function insertAtCursor(textarea, text) {
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const currentVal = textarea.value;
  
  textarea.value = currentVal.substring(0, start) + text + currentVal.substring(end);
  textarea.selectionStart = textarea.selectionEnd = start + text.length;
  textarea.focus();
  
  // Update state and refresh preview
  state.generatedMarkdown = textarea.value;
  updatePreview(state.generatedMarkdown);
}
