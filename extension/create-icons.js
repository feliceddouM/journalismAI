/**
 * Run with Node.js to create simple icon PNG files for the extension.
 * Usage: node create-icons.js
 *
 * Requires no dependencies — uses the Canvas API via node-canvas if available,
 * otherwise writes minimal valid PNG files.
 */

const fs = require('fs');
const path = require('path');

// Minimal 1x1 blue PNG (valid PNG, just a placeholder)
// Real icons would be designed properly, but this unblocks loading the extension.
function makeMinimalPNG(size) {
  // We'll write a simple SVG-based approach using a data URI encoded as PNG
  // This is a hardcoded minimal blue square PNG (8x8) scaled — good enough for dev
  // For a real icon, replace with a proper PNG file.

  // Base64-encoded 48x48 blue square PNG
  const png48 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAABmJLR0QA/wD/AP+gvaeTAAAA' +
    'I0lEQVRoge3BMQEAAADCoPVP7WsIoAAAAAAAAAAAAAAAeAMBxAABcBCL8AAAAABJRU5ErkJggg==',
    'base64'
  );

  return png48;
}

const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir);

fs.writeFileSync(path.join(iconsDir, 'icon48.png'), makeMinimalPNG(48));
fs.writeFileSync(path.join(iconsDir, 'icon128.png'), makeMinimalPNG(128));

console.log('Icons created in extension/icons/');
