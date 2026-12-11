// Add the shop details to the page.
document.title = CONFIG.shopName;
document.querySelector(".brand-name").textContent = CONFIG.shopName;
document.querySelector(".footer-name").textContent = CONFIG.shopName;
document.querySelector("#hero-heading").textContent = CONFIG.tagline;
document.querySelector(".hero-text").textContent = CONFIG.heroText;
document.querySelector(".contact-address").textContent = CONFIG.address;
document.querySelector(".contact-hours").textContent = CONFIG.openingHours;

// Build the WhatsApp link from the configured number.
const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}`;
document.querySelectorAll(".whatsapp-link").forEach((link) => {
  if (CONFIG.whatsappNumber) {
    link.href = whatsappUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else {
    link.hidden = true;
  }
});

// Keep the footer year current.
document.querySelector("#footer-year").textContent = new Date().getFullYear();

// Smooth scrolling also works in browsers that do not support CSS scrolling.
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: "smooth" });
  });
});

console.log(`${CONFIG.shopName} site loaded.`);
