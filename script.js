
// API Key 
const API_KEY = "AIzaSyCLR6fFCGbDN9KlttiNzpm9axvs-aCUXKs";
// Gemini Flash Endpoint
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;


// ======================== DOM ELEMENTS ========================
const themeToggleBtn = document.getElementById('theme-toggle');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const uploadContent = document.getElementById('upload-content');
const fileInfo = document.getElementById('file-info');
const fileNameDisplay = document.getElementById('file-name');
const removeFileBtn = document.getElementById('remove-file');

const summaryContent = document.getElementById('summary-content');
const summaryLoading = document.getElementById('summary-loading');

const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
const clearChatBtn = document.getElementById('clear-chat');
const toastContainer = document.getElementById('toast-container');


// ======================== STATE VARIABLES ========================
let extractedPdfText = "";
let isDarkMode = false;


// ======================== INITIALIZATION ========================
function init() {
    // Check local storage for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        isDarkMode = true;
        document.body.setAttribute('data-theme', 'dark');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }

    setupEventListeners();
}


// ======================== EVENT LISTENERS ========================
function setupEventListeners() {
    // Theme Toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // --- File Drag & Drop ---
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        if(!extractedPdfText) dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (extractedPdfText) return; // Prevent upload if file already exists
        
        if (e.dataTransfer.files.length) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    // Click to upload
    dropZone.addEventListener('click', (e) => {
        // Prevent click if clicking the remove button or if file is already uploaded
        if (e.target.closest('#remove-file') || extractedPdfText) return; 
        fileInput.click();
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFileUpload(e.target.files[0]);
            // Reset input value to allow uploading the same file again if removed
            fileInput.value = ''; 
        }
    });

    // Remove Uploaded File
    removeFileBtn.addEventListener('click', resetApplication);

    // --- Chat Input ---
    // Auto-resize textarea and manage send button state
    chatInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = (this.scrollHeight < 150 ? this.scrollHeight : 150) + 'px';
        
        if (this.value.trim() !== '') {
            sendBtn.removeAttribute('disabled');
        } else {
            sendBtn.setAttribute('disabled', 'true');
        }
    });

    // Handle Enter key (Shift+Enter for new line, Enter to send)
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!sendBtn.disabled) {
                handleSendMessage();
            }
        }
    });

    sendBtn.addEventListener('click', handleSendMessage);
    clearChatBtn.addEventListener('click', handleClearChat);
}

//theme
function toggleTheme() {
    isDarkMode = !isDarkMode;
    if (isDarkMode) {
        document.body.setAttribute('data-theme', 'dark');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        localStorage.setItem('theme', 'dark');
    } else {
        document.body.removeAttribute('data-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        localStorage.setItem('theme', 'light');
    }
}


// ======================== FILE HANDLING & PDF.JS ========================
async function handleFileUpload(file) {
    // Validation
    if (file.type !== 'application/pdf') {
        showToast('Please upload a valid PDF file.', 'error');
        return;
    }

    try {
        // UI Updates for upload state
        fileNameDisplay.textContent = file.name;
        uploadContent.classList.add('hidden');
        fileInfo.classList.remove('hidden');
        dropZone.style.cursor = 'default';
        
        summaryContent.innerHTML = '';
        summaryLoading.classList.remove('hidden');
        
        chatInput.placeholder = "Extracting text from PDF, please wait...";
        showToast('Extracting text from PDF...', 'success');

        // Extract Text using PDF.js
        extractedPdfText = await extractTextFromPDF(file);
        
        if (!extractedPdfText.trim()) {
            throw new Error("Could not extract any text. The PDF might be scanned or image-based.");
        }

        showToast('PDF processed successfully!', 'success');
        
        // Enable Chat Interface
        chatInput.removeAttribute('disabled');
        chatInput.placeholder = "Ask a question about the PDF...";
        chatInput.focus();

        // Trigger AI Summary Generation
        await generatePdfSummary();

    } catch (error) {
        console.error("PDF Processing Error:", error);
        showToast(error.message || 'Failed to process the PDF file.', 'error');
        resetApplication();
    }
}

async function extractTextFromPDF(file) {
    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Load PDF using PDF.js
    const pdf = await pdfjsLib.getDocument({data: arrayBuffer}).promise;
    let fullText = "";
    
    // Iterate through all pages and extract text
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        // Join all text items on the page
        const pageText = textContent.items.map(item => item.str).join(" ");
        fullText += pageText + "\n";
    }
    
    return fullText;
}


// API logic
async function generatePdfSummary() {
    // System instruction prompt for summary
    const prompt = `PDF Content:\n${extractedPdfText}\n\nSummarize this PDF in simple and easy-to-understand bullet points. Focus on the main concepts.`;
    
    try {
        const responseText = await fetchGeminiResponse(prompt);
        
        // Hide loader and display formatted summary
        summaryLoading.classList.add('hidden');
        summaryContent.innerHTML = formatMarkdownToHTML(responseText);
        
    } catch (error) {
        console.error("Summary Generation Error:", error);
        summaryLoading.classList.add('hidden');
        summaryContent.innerHTML = `<p class="placeholder-text" style="color: var(--error-color);">Failed to generate summary: ${error.message}</p>`;
        showToast('Failed to generate summary', 'error');
    }
}

async function handleSendMessage() {
    const question = chatInput.value.trim();
    if (!question || !extractedPdfText) return;

    // 1. Add User Message to UI
    appendMessageToChat(question, 'user');
    
    // 2. Reset Input UI
    chatInput.value = '';
    chatInput.style.height = 'auto';
    sendBtn.setAttribute('disabled', 'true');
    
    // 3. Show AI Typing Indicator
    const typingIndicatorId = showTypingIndicator();

    // 4. Construct Prompt
    const prompt = `PDF Content:\n${extractedPdfText}\n\nUser Question:\n${question}\n\nYou are an AI PDF assistant. Answer the user's question ONLY using the provided PDF content. If the answer is not available in the PDF, reply exactly with: 'Answer not found in PDF.'`;

    try {
        // 5. Fetch AI Response
        const responseText = await fetchGeminiResponse(prompt);
        
        // 6. Remove typing indicator and show AI response
        removeTypingIndicator(typingIndicatorId);
        appendMessageToChat(responseText, 'ai');
    } catch (error) {
        removeTypingIndicator(typingIndicatorId);
        appendMessageToChat(`Sorry, I encountered an error communicating with the AI: ${error.message}`, 'ai', true);
    }
}

async function fetchGeminiResponse(promptText) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: promptText }]
                }]
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `HTTP Error: ${response.status}`);
        }

        const data = await response.json();
        
        // Extract text from Gemini response structure
        if (data.candidates && data.candidates[0].content.parts[0].text) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error("Invalid response structure from API.");
        }
    } catch (error) {
        throw error;
    }
}


// ======================== UI HELPERS ========================

function appendMessageToChat(text, senderType, isError = false) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', `${senderType}-message`);
    
    const contentDiv = document.createElement('div');
    contentDiv.classList.add('message-content');
    if (isError) contentDiv.style.color = 'var(--error-color)';

    // AI messages get Markdown formatting and a copy button
    if (senderType === 'ai') {
        contentDiv.innerHTML = formatMarkdownToHTML(text);
        
        const copyBtn = document.createElement('button');
        copyBtn.classList.add('copy-btn');
        copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i>';
        copyBtn.title = "Copy response";
        copyBtn.onclick = () => copyTextToClipboard(text, copyBtn);
        contentDiv.appendChild(copyBtn);
    } else {
        // User messages are plain text
        contentDiv.textContent = text;
    }

    messageDiv.appendChild(contentDiv);

    // Add Timestamp
    const timeSpan = document.createElement('span');
    timeSpan.classList.add('timestamp');
    timeSpan.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    messageDiv.appendChild(timeSpan);

    chatMessages.appendChild(messageDiv);
    
    // Auto-scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTypingIndicator() {
    const indicatorId = 'typing-' + Date.now();
    const indicatorDiv = document.createElement('div');
    indicatorDiv.id = indicatorId;
    indicatorDiv.classList.add('message', 'ai-message');
    indicatorDiv.innerHTML = `
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    chatMessages.appendChild(indicatorDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return indicatorId;
}

function removeTypingIndicator(id) {
    const indicator = document.getElementById(id);
    if (indicator) {
        indicator.remove();
    }
}

function handleClearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        chatMessages.innerHTML = `
            <div class="message ai-message welcome-message">
                <div class="message-content">
                    <p>Chat cleared. Ask me anything about the uploaded PDF!</p>
                </div>
            </div>
        `;
    }
}

function resetApplication() {
    // Reset State
    extractedPdfText = "";
    
    // Reset Upload UI
    fileInput.value = "";
    uploadContent.classList.remove('hidden');
    fileInfo.classList.add('hidden');
    dropZone.style.cursor = 'pointer';
    
    // Reset Summary UI
    summaryContent.innerHTML = '<p class="placeholder-text">Upload a PDF to generate a summary.</p>';
    summaryLoading.classList.add('hidden');
    
    // Reset Chat UI
    chatInput.setAttribute('disabled', 'true');
    chatInput.placeholder = "Upload a PDF to start asking questions...";
    chatInput.value = '';
    chatInput.style.height = 'auto';
    sendBtn.setAttribute('disabled', 'true');
    
    chatMessages.innerHTML = `
        <div class="message ai-message welcome-message">
            <div class="message-content">
                <p>Hello! 👋 upload a PDF file on the left, and then you can ask me any questions about its content.</p>
            </div>
        </div>
    `;
    
    showToast('Application reset successfully.', 'success');
}


// ======================== UTILITIES ========================

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.classList.add('toast', type);
    
    const iconClass = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
    toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
    
    toastContainer.appendChild(toast);
    
    // Remove toast after 3 seconds
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300); // Wait for animation
    }, 3000);
}

async function copyTextToClipboard(text, buttonElement) {
    try {
        await navigator.clipboard.writeText(text);
        
        // Show success checkmark
        buttonElement.innerHTML = '<i class="fa-solid fa-check"></i>';
        buttonElement.style.color = 'var(--success-color)';
        
        // Revert back to copy icon
        setTimeout(() => {
            buttonElement.innerHTML = '<i class="fa-regular fa-copy"></i>';
            buttonElement.style.color = 'var(--text-main)';
        }, 2000);
        
    } catch (err) {
        showToast('Failed to copy text to clipboard', 'error');
    }
}

/**
 * Basic Markdown to HTML converter 
 * Handles Bold (**text**) and Unordered Lists (* item or - item)
 */
function formatMarkdownToHTML(text) {
    let html = text;
    
    // Bold parsing
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // List parsing
    const lines = html.split('\n');
    let inList = false;
    let formattedLines = [];
    
    for (let line of lines) {
        const trimmed = line.trim();
        // Check if line is a list item (* or -)
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            if (!inList) {
                formattedLines.push('<ul>');
                inList = true;
            }
            // Remove the '* ' or '- ' marker
            formattedLines.push(`<li>${trimmed.substring(2)}</li>`);
        } else {
            if (inList) {
                formattedLines.push('</ul>');
                inList = false;
            }
            formattedLines.push(line);
        }
    }
    
    // Close list if it ends on a list item
    if (inList) {
        formattedLines.push('</ul>');
    }
    
    // Rejoin lines and convert remaining linebreaks to <br> tags
    html = formattedLines.join('\n');
    // Ensure we don't break list structures with <br>
    html = html.replace(/\n<ul>/g, '<ul>').replace(/<\/ul>\n/g, '</ul>');
    html = html.replace(/\n/g, '<br>');
    
    return html;
}

// Start application
init();
