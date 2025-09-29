// modules/utils.js
class Utils {
  // Return server current date/time as a string
  static getDate() {
    return new Date().toString();
  }

  // Simple HTML escaping to avoid XSS
  static escapeHtml(input) {
    if (!input) return '';
    return String(input)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

module.exports = Utils;