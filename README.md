# AI PDF Chat & Summarizer

A modern, client-side web application that allows users to upload PDF files, automatically extracts text to generate a concise AI summary, and lets users chat with the document using the Gemini API.

## 🚀 Features

- **Client-Side PDF Processing**: Upload and extract text from PDFs directly in the browser using [PDF.js](https://mozilla.github.io/pdf.js/). Your files are not uploaded to any server.
- **Auto-Summarization**: Instantly generates bullet-point summaries of the document upon upload.
- **Contextual Chat**: Ask any questions related to the PDF. The AI is instructed to answer *strictly* using the contents of the uploaded file.
- **Modern UI**: Stunning Glassmorphism design with animated gradient backgrounds, loading states, and toast notifications.
- **Dark Mode**: Fully supported dark and light themes that remember your preference.

## 🛠️ Technology Stack

- **HTML5** & **CSS3** (No UI frameworks, pure vanilla CSS)
- **Vanilla JavaScript** (ES6+)
- **PDF.js** via CDN for text extraction
- **Google Gemini API** (Gemini 1.5 Flash) for AI processing
- **FontAwesome** for icons

## 💻 How to Run Locally

Since this application utilizes ES6 modules, Fetch API, and web workers (via PDF.js), browser security features (CORS) restrict it from running perfectly just by double-clicking the `index.html` file. 

You must run it through a local web server:

### Option 1: VS Code (Easiest)
1. Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension.
2. Open the project folder in VS Code.
3. Right-click on `index.html` and select **"Open with Live Server"**.

### Option 2: Python
If you have Python installed, open your terminal/command prompt in the project folder and run:
```bash
# Python 3
python -m http.server 8000
```
Then navigate to `http://localhost:8000` in your browser.

### Option 3: Node.js
If you have Node.js installed, you can use `serve` or `http-server`:
```bash
npx serve
# or
npx http-server
```

## 🔑 API Key Note
This application has been pre-configured with the requested Gemini API Key. Ensure that your API limits and billing are appropriately configured if you intend to deploy this for public use.
