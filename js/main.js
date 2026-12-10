// Show the configured shop name in the browser tab and page header.
document.title = CONFIG.shopName;
document.querySelector("#site-header h1").textContent = CONFIG.shopName;

// This message helps confirm that the JavaScript files loaded correctly.
console.log(`${CONFIG.shopName} site loaded.`);
