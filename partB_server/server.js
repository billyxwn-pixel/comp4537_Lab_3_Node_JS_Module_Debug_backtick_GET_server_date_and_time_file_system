// server.js

// Import required Node.js built-in modules
const http = require('http'); // HTTP server functionality
const url = require('url'); // URL parsing utilities
const path = require('path'); // File path utilities

// Import custom modules
const Utils = require('./modules/utils'); // Utility class with static helper methods
const messages = require('./lang/en/en.js'); // Language-specific message strings
const FileOps = require('./modules/fileOps'); // File operations module

// Main API server class definition
class APIServer {
  // Constructor method - initializes the server with specified port
  constructor(port = process.env.PORT || 5000) {
    // Set port from environment variable or default to 5000
    this.port = port;
    // Create HTTP server with bound request handler
    this.server = http.createServer(this.handleRequest.bind(this));
    // Initialize file operations instance with data directory path
    this.fileOps = new FileOps(path.join(__dirname, 'data'));
  }

  // Start the server and begin listening for requests
  start() {
    this.server.listen(this.port, () => {
      // Log server startup information
      console.log(`Server is running at http://localhost:${this.port}`);
    });
  }

  // Helper method for sending HTML responses
  sendHtmlResponse(res, statusCode, htmlString) {
    // Set HTTP headers for HTML content with UTF-8 encoding
    res.writeHead(statusCode, { 'Content-Type': 'text/html; charset=utf-8' });
    // Send the HTML response and end the connection
    res.end(htmlString);
  }

  // Helper method for sending plain text responses
  sendPlainText(res, statusCode, text) {
    // Set HTTP headers for plain text with UTF-8 encoding
    res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
    // Send the text response and end the connection
    res.end(text);
  }

  // Route handler method for writeFile endpoint
  async handleWriteFile(req, res, parsed) {
    // Extract text parameter from query string
    const textRaw = parsed.query.text;
    // Trim and validate text parameter, set to null if empty
    const text = textRaw && textRaw.trim() ? textRaw.trim() : null;
    
    // Check if text parameter is missing or empty
    if (text === null) {
      // Return 400 Bad Request error if text is missing
      this.sendPlainText(res, 400, 'Missing "text" query parameter');
      return;
    }

    // Store original text (will be escaped on output)
    const sanitizedText = text.trim();
    // Extract filename parameter or use default 'file.txt'
    const filename = parsed.query.filename ? parsed.query.filename.trim() : 'file.txt';

    // try {
    //   // Attempt to write file with provided content
    //   const result = await this.fileOps.writeFile(filename, sanitizedText);
      
    //   // Escape HTML characters for safe display in browser
    //   const safePath = Utils.escapeHtml(result.path);
    //   const safeFile = Utils.escapeHtml(filename);
      
    //   // Create HTML confirmation page
    //   const html = `
    //     <!doctype html>
    //     <html>
    //       <head><meta charset="utf-8"><title>Write File</title></head>
    //       <body>
    //         <p>File <strong>${safeFile}</strong> written successfully.</p>
    //         <p>Path: ${safePath}</p>
    //         <p>You can read it at: <code>/COMP4537/labs/3/readFile/${safeFile}</code></p>
    //       </body>
    //     </html>
    //   `;
    //   // Send success response with HTML confirmation
    //   this.sendHtmlResponse(res, 200, html);
    // } catch (err) {
    //   // Handle file write errors
    //   const safe = Utils.escapeHtml(err.message || 'Unknown error');
    //   this.sendPlainText(res, 500, `Error writing file: ${safe}`);
    // }

    try {
      const exists = await this.fileOps.exists(filename);
      let result;
      if (exists.success) {
        // File already exists: append instead of overwrite
        result = await this.fileOps.appendFile(filename, sanitizedText);
        this.sendPlainText(res, 200, `Appended text to file: ${result.path}`);
      } else {
        // File does not exist: create a new one
        result = await this.fileOps.writeFile(filename, sanitizedText);
        this.sendPlainText(res, 200, `Created new file: ${result.path}`);
    }
    } catch (err) {
        this.sendPlainText(res, 500, `Error writing file: ${err.message}`);
    }

  }

  // Route handler method for readFile endpoint
  async handleReadFile(req, res, parsed) {
    let filename = null;
    // Get pathname from parsed URL
    const pathname = parsed.pathname || '';

    // Define route prefix for case-insensitive matching
    const prefix = '/comp4537/labs/3/readfile/';
    const pathnameLower = pathname.toLowerCase();

    // Check if URL uses path-style parameter (e.g., /readFile/filename.txt)
    if (pathnameLower.startsWith(prefix)) {
      // Extract filename from path (preserving original case)
      filename = pathname.slice(prefix.length);
    } else if (parsed.query.filename) {
      // Extract filename from query parameter
      filename = String(parsed.query.filename).trim();
    }

    // Validate that filename was provided
    if (!filename) {
      this.sendPlainText(res, 400, 'Missing "filename" parameter');
      return;
    }

    try {
      // Attempt to read the specified file
      const result = await this.fileOps.readFile(filename);
      // Escape file content for safe HTML display
      const safe = Utils.escapeHtml(result.content);
      // Create HTML page displaying file contents
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Read File</title></head><body><h3>Contents of ${Utils.escapeHtml(filename)}</h3><pre>${safe}</pre></body></html>`;
      this.sendHtmlResponse(res, 200, html);
    } catch (err) {
      // Handle file not found error specifically
      if (err && (err.code === 'ENOENT' || err.code === 'ENOTFOUND')) {
        const safeFile = Utils.escapeHtml(filename);
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>404 Not Found</title></head><body><h3>404 Not Found</h3><p>File <strong>${safeFile}</strong> was not found.</p></body></html>`;
        this.sendHtmlResponse(res, 404, html);
        return;
      }
      // Handle other file read errors
      const safe = Utils.escapeHtml(err.message || 'Unknown error');
      this.sendPlainText(res, 500, `Error reading file: ${safe}`);
    }
  }

  // Main request handler - dispatches requests to appropriate route handlers
  handleRequest(req, res) {
    // Parse URL and query parameters
    const parsed = url.parse(req.url, true);
    const pathname = parsed.pathname || '/';
    // Remove trailing slash from pathname
    const pathnameNoSlash = pathname.replace(/\/$/, '');
    // Convert to lowercase for case-insensitive routing
    const normalized = pathnameNoSlash.toLowerCase();

    // Route: GET date (Part B) - handles date retrieval endpoint
    if (normalized === '/comp4537/labs/3/getdate' || normalized.endsWith('/getdate')) {
      // Extract and validate name parameter, default to 'Guest'
      const nameRaw = parsed.query.name;
      const name = nameRaw && nameRaw.trim() ? nameRaw.trim() : 'Guest';

      // Get current date from utility function
      const currentDate = Utils.getDate();
      // Get greeting template from messages, use fallback if missing
      const greetingTemplate = messages.greeting || 'Hello %1, What a beautiful day. Server current date and time is';
      // Replace placeholder with actual name
      const greetingMessage = greetingTemplate.replace('%1', name);
      // Combine greeting with date
      const combinedMessage = `${greetingMessage} ${currentDate}`;

      // Escape message for safe HTML display
      const safeMessage = Utils.escapeHtml(combinedMessage);
      // Create styled HTML response
      const htmlResponse = `
        <html>
          <head><meta charset="utf-8" /><title>Greeting</title></head>
          <body>
            <p style="color: blue; font-family: Arial, sans-serif;">
              ${safeMessage}
            </p>
          </body>
        </html>
      `;
      this.sendHtmlResponse(res, 200, htmlResponse);
      return;
    }

    // Route: writeFile (Part C.1) - handles file creation endpoint
    if (normalized === '/comp4537/labs/3/writefile') {
      // Call async handler with error catching
      this.handleWriteFile(req, res, parsed).catch(err => {
        const safe = Utils.escapeHtml(err.message || 'Server error');
        this.sendPlainText(res, 500, safe);
      });
      return;
    }

    // Route: readFile (Part C.2) - handles file reading endpoint
    if (normalized === '/comp4537/labs/3/readfile' || normalized.startsWith('/comp4537/labs/3/readfile/')) {
      this.handleReadFile(req, res, parsed).catch(err => {
        const safe = Utils.escapeHtml(err.message || 'Server error');
        this.sendPlainText(res, 500, safe);
      });
      return;
    }

    // Default 404 handler for unmatched routes
    this.sendPlainText(res, 404, '404 Not Found');
  }
}

// Start the server when this file is run directly (not required as module)
if (require.main === module) {
  const apiServer = new APIServer();
  apiServer.start();
}

// Export class for potential testing or reuse in other modules
module.exports = APIServer;