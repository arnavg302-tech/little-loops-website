const PRODUCT_CURRENCY = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
let products = [];
let selectedCategory = "All";

function cleanPhoneNumber(value) {
  return String(value || "").replace(/[^\d]/g, "");
}

function makeWhatsAppUrl(message = "") {
  const number = cleanPhoneNumber(CONFIG.whatsappNumber);
  return number ? `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}` : "";
}

function setWhatsAppLinks() {
  document.querySelectorAll(".whatsapp-link").forEach((link) => {
    const url = makeWhatsAppUrl();
    if (!url) {
      link.hidden = true;
      return;
    }
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.hidden = false;
  });
}

function fillContactDetails() {
  const contact = document.querySelector("#contact-details");
  contact.replaceChildren();

  if (CONFIG.phone) {
    const phone = document.createElement("a");
    phone.href = `tel:${cleanPhoneNumber(CONFIG.phone)}`;
    phone.textContent = CONFIG.phone;
    contact.append(phone);
  }
  if (makeWhatsAppUrl()) {
    const whatsapp = document.createElement("a");
    whatsapp.className = "whatsapp-link";
    whatsapp.textContent = "Message us on WhatsApp";
    contact.append(whatsapp);
  }
  [CONFIG.delivery, CONFIG.customOrders].forEach((value) => {
    if (!value) return;
    const detail = document.createElement("span");
    detail.textContent = value;
    contact.append(detail);
  });
  if (CONFIG.instagram) {
    const instagram = document.createElement("a");
    instagram.href = /^https?:\/\//i.test(CONFIG.instagram) ? CONFIG.instagram : `https://instagram.com/${CONFIG.instagram.replace(/^@/, "")}`;
    instagram.textContent = "Follow us on Instagram";
    instagram.target = "_blank";
    instagram.rel = "noopener noreferrer";
    contact.append(instagram);
  }
  setWhatsAppLinks();
}

function fillAboutText() {
  const about = document.querySelector("#about-copy");
  about.replaceChildren();
  String(CONFIG.aboutText || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean).forEach((line) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = line;
    about.append(paragraph);
  });
}

function applySettings(rows) {
  const allowed = ["tagline", "herotext", "abouttext", "phone", "whatsappnumber", "delivery", "customorders", "instagram"];
  const configNames = { herotext: "heroText", abouttext: "aboutText", whatsappnumber: "whatsappNumber", customorders: "customOrders" };
  rows.forEach((row) => {
    const key = String(row.key || "").trim().toLowerCase();
    const value = String(row.value || "").trim();
    if (allowed.includes(key) && value) CONFIG[configNames[key] || key] = value;
  });
}

function getImageUrl(value) {
  const image = String(value || "").trim();
  if (!image) return "";
  if (/drive\.google\.com/i.test(image)) {
    let id = image.match(/\/file\/d\/([^/?]+)/i)?.[1];
    try {
      id = id || new URL(image).searchParams.get("id");
    } catch (_) {
      // If this is not a complete Drive URL, handle it like an ordinary image path.
    }
    if (id) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w800`;
  }
  if (/^https?:\/\//i.test(image)) return image;
  return `images/${image}`;
}

function makePlaceholder(name) {
  const block = document.createElement("div");
  block.className = "product-image-placeholder";
  block.setAttribute("aria-hidden", "true");
  block.textContent = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return block;
}

function makeProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  const imageUrl = getImageUrl(product.image);
  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = imageUrl;
    image.alt = product.name;
    image.loading = "lazy";
    image.addEventListener("error", () => image.replaceWith(makePlaceholder(product.name)), { once: true });
    card.append(image);
  } else {
    card.append(makePlaceholder(product.name));
  }

  const body = document.createElement("div");
  body.className = "product-card-body";
  const name = document.createElement("h3");
  name.textContent = product.name;
  const price = document.createElement("p");
  price.className = "product-price";
  const numericPrice = Number(String(product.price || "").replace(/[₹,\s]/g, ""));
  price.textContent = Number.isFinite(numericPrice) && product.price !== "" ? `₹${PRODUCT_CURRENCY.format(numericPrice)}` : product.price;
  body.append(name, price);
  if (product.description) {
    const description = document.createElement("p");
    description.className = "product-description";
    description.textContent = product.description;
    body.append(description);
  }
  const order = document.createElement("a");
  order.className = "button product-order";
  order.textContent = "Order on WhatsApp";
  order.href = makeWhatsAppUrl(`Hi ${CONFIG.shopName}, I'd like to order: ${product.name} (${price.textContent}). Is it available?`);
  order.target = "_blank";
  order.rel = "noopener noreferrer";
  if (!order.href || order.href === window.location.href) order.hidden = true;
  body.append(order);
  card.append(body);
  return card;
}

function renderProducts() {
  const grid = document.querySelector("#product-grid");
  const query = document.querySelector("#product-search").value.trim().toLowerCase();
  const matches = products.filter((product) => {
    const correctCategory = selectedCategory === "All" || product.category === selectedCategory;
    const searchable = `${product.name} ${product.description || ""}`.toLowerCase();
    return correctCategory && searchable.includes(query);
  });
  grid.replaceChildren();
  if (!matches.length) {
    grid.textContent = "No items match your search.";
    grid.className = "product-message";
    return;
  }
  grid.className = "product-grid";
  matches.forEach((product) => grid.append(makeProductCard(product)));
}

function buildFilters() {
  const filters = document.querySelector("#category-filters");
  filters.replaceChildren();
  const categories = ["All", ...new Set(products.map((product) => product.category).filter(Boolean))];
  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "filter-button";
    button.textContent = category;
    button.setAttribute("aria-pressed", String(category === selectedCategory));
    button.addEventListener("click", () => {
      selectedCategory = category;
      buildFilters();
      renderProducts();
    });
    filters.append(button);
  });
}

function showProductError() {
  const grid = document.querySelector("#product-grid");
  grid.className = "product-message";
  grid.replaceChildren(document.createTextNode("Sorry, the collection couldn't load right now. Please "));
  if (makeWhatsAppUrl()) {
    const link = document.createElement("a");
    link.className = "whatsapp-link";
    link.textContent = "message us on WhatsApp";
    grid.append(link, document.createTextNode("."));
    setWhatsAppLinks();
  } else {
    grid.append(document.createTextNode("message us on WhatsApp."));
  }
}

async function startPage() {
  document.title = CONFIG.shopName;
  document.querySelector(".brand-name").textContent = CONFIG.shopName;
  document.querySelector(".footer-name").textContent = CONFIG.shopName;
  document.querySelector("#product-grid").textContent = "Loading products…";

  // Settings are optional: if they cannot be fetched, use the CONFIG defaults.
  if (CONFIG.settingsSheetCsvUrl) {
    try {
      applySettings(await fetchSheetCsv(CONFIG.settingsSheetCsvUrl));
    } catch (_) {
      // Keep the fallback values in CONFIG without showing an error to visitors.
    }
  }

  document.querySelector("#hero-heading").textContent = CONFIG.tagline;
  document.querySelector(".hero-text").textContent = CONFIG.heroText;
  fillAboutText();
  fillContactDetails();

  try {
    const rows = await fetchSheetCsv(CONFIG.googleSheetCsvUrl);
    products = rows.filter((row) => String(row.available || "").trim().toLowerCase() === "yes" && String(row.name || "").trim()).map((row) => ({ ...row, name: row.name.trim() }));
    buildFilters();
    renderProducts();
  } catch (_) {
    showProductError();
  }

  document.querySelector("#product-search").addEventListener("input", renderProducts);
  document.querySelector("#footer-year").textContent = new Date().getFullYear();
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    });
  });
}

startPage();
