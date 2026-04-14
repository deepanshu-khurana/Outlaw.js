/**
 * URL Input Sanitizer
 * Validates and sanitizes the target URL before passing it to the Python scanner.
 */

const SHELL_METACHARACTERS = /[;|&$`\n\r\\!{}()\[\]<>]/;

function sanitizeUrl(input) {
  if (!input || typeof input !== "string") {
    throw new Error("URL is required and must be a string.");
  }

  const trimmed = input.trim();

  // Reject shell metacharacters
  if (SHELL_METACHARACTERS.test(trimmed)) {
    throw new Error(
      "URL contains invalid characters. Shell metacharacters are not allowed."
    );
  }

  // Validate URL format
  try {
    const parsed = new URL(
      trimmed.startsWith("http") ? trimmed : `http://${trimmed}`
    );

    // Only allow http/https schemes
    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Only HTTP and HTTPS protocols are allowed.");
    }

    return parsed.href;
  } catch (err) {
    if (err.message.includes("Only HTTP")) throw err;
    throw new Error(`Invalid URL format: ${trimmed}`);
  }
}

module.exports = { sanitizeUrl };
