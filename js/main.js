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

function fillAboutImage() {
  const image = document.querySelector("#about-image");
  const imageUrl = getImageUrl(CONFIG.aboutImage);
  image.hidden = !imageUrl;
  if (!imageUrl) return;
  image.src = imageUrl;
  image.addEventListener("error", () => image.remove(), { once: true });
}

function renderReviews(rows) {
  const section = document.querySelector("#reviews");
  const list = document.querySelector("#reviews-list");
  const reviews = rows.filter((row) => String(row.show || "").trim().toLowerCase() === "yes" && String(row.review || "").trim());
  if (!reviews.length) return;

  reviews.forEach((review) => {
    const card = document.createElement("article");
    card.className = "review-card";
    const text = document.createElement("p");
    text.className = "review-text";
    text.textContent = review.review.trim();
    const name = document.createElement("p");
    name.className = "review-name";
    name.textContent = `${String(review.name || "Customer").trim()}${review.city ? `, ${review.city.trim()}` : ""}`;
    card.append(text, name);
    if (String(review.product || "").trim()) {
      const product = document.createElement("p");
      product.className = "review-product";
      product.textContent = `Bought: ${review.product.trim()}`;
      card.append(product);
    }
    list.append(card);
  });
  section.hidden = false;
  document.querySelector("#reviews-nav-link").hidden = false;
}

function applySettings(rows) {
  const allowed = ["tagline", "herotext", "abouttext", "aboutimage", "phone", "whatsappnumber", "delivery", "customorders", "instagram"];
  const configNames = { herotext: "heroText", abouttext: "aboutText", aboutimage: "aboutImage", whatsappnumber: "whatsappNumber", customorders: "customOrders" };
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
  const images = product.images || [];
  const imageUrl = images[0] || "";
  const photoButton = document.createElement("button");
  photoButton.type = "button";
  photoButton.className = "product-photo-button";
  photoButton.setAttribute("aria-label", `View ${product.name} details`);
  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = imageUrl;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => image.replaceWith(makePlaceholder(product.name)), { once: true });
    photoButton.append(image);
  } else {
    photoButton.append(makePlaceholder(product.name));
  }
  if (images.length > 1) {
    const count = document.createElement("span");
    count.className = "product-photo-count";
    count.textContent = `1/${images.length}`;
    photoButton.append(count);
  }
  photoButton.addEventListener("click", () => openProductView(product, photoButton));
  card.append(photoButton);

  const body = document.createElement("div");
  body.className = "product-card-body";
  const name = document.createElement("h3");
  const nameButton = document.createElement("button");
  nameButton.type = "button";
  nameButton.className = "product-name-button";
  nameButton.textContent = product.name;
  nameButton.addEventListener("click", () => openProductView(product, nameButton));
  name.append(nameButton);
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
  const order = document.createElement("button");
  order.type = "button";
  order.className = "button product-order";
  order.textContent = "Add to order";
  order.addEventListener("click", () => {
    if (!addToOrder(product)) return;
    order.textContent = "Added ✓";
    window.setTimeout(() => { order.textContent = "Add to order"; }, 1500);
  });
  body.append(order);
  const singleOrder = document.createElement("a");
  singleOrder.className = "single-product-order";
  singleOrder.textContent = "or order just this on WhatsApp";
  singleOrder.href = makeWhatsAppUrl(`Hi ${CONFIG.shopName}, I'd like to order: ${product.name} (${price.textContent}). Is it available?`);
  singleOrder.target = "_blank";
  singleOrder.rel = "noopener noreferrer";
  if (!singleOrder.href || singleOrder.href === window.location.href) singleOrder.hidden = true;
  body.append(singleOrder);
  card.append(body);
  return card;
}

let productViewOpen = false;
let productViewFocusReturn = null;
let activeGalleryIndex = 0;

function openProductView(product, trigger) {
  const dialog = document.querySelector("#product-view");
  const overlay = document.querySelector("#product-view-overlay");
  const content = document.querySelector("#product-view-content");
  const images = product.images || [];
  activeGalleryIndex = 0;
  productViewFocusReturn = trigger;
  content.replaceChildren();

  const gallery = document.createElement("div");
  gallery.className = "product-gallery";
  const mainPhoto = document.createElement("div");
  mainPhoto.className = "product-gallery-main";
  const mainImage = document.createElement("img");
  const failedImages = new Set();
  mainImage.alt = `${product.name}, photo 1 of ${images.length || 1}`;
  mainImage.loading = "lazy";
  mainImage.addEventListener("error", () => {
    failedImages.add(mainImage.src);
    mainImage.replaceWith(makePlaceholder(product.name));
  });
  mainPhoto.append(mainImage);
  gallery.append(mainPhoto);

  const thumbnails = document.createElement("div");
  thumbnails.className = "product-thumbnails";
  const dots = document.createElement("div");
  dots.className = "product-gallery-dots";
  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "gallery-arrow gallery-previous";
  previous.textContent = "‹";
  previous.setAttribute("aria-label", "Previous photo");
  const next = document.createElement("button");
  next.type = "button";
  next.className = "gallery-arrow gallery-next";
  next.textContent = "›";
  next.setAttribute("aria-label", "Next photo");
  if (images.length > 1) mainPhoto.append(previous, next);

  const showPhoto = (index) => {
    if (!images.length) {
      mainImage.removeAttribute("src");
      mainImage.hidden = true;
      if (!mainPhoto.querySelector(".product-image-placeholder")) mainPhoto.append(makePlaceholder(product.name));
      return;
    }
    activeGalleryIndex = (index + images.length) % images.length;
    const oldPlaceholder = mainPhoto.querySelector(".product-image-placeholder");
    if (failedImages.has(new URL(images[activeGalleryIndex], window.location.href).href)) {
      if (!oldPlaceholder) mainPhoto.append(makePlaceholder(product.name));
      mainImage.remove();
      return;
    }
    if (oldPlaceholder) oldPlaceholder.remove();
    if (!mainImage.isConnected) mainPhoto.prepend(mainImage);
    mainImage.hidden = false;
    mainImage.src = images[activeGalleryIndex];
    mainImage.alt = `${product.name}, photo ${activeGalleryIndex + 1} of ${images.length}`;
    thumbnails.querySelectorAll("button").forEach((button, i) => button.setAttribute("aria-pressed", String(i === activeGalleryIndex)));
    dots.replaceChildren();
    if (images.length > 1) images.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "gallery-dot";
      dot.setAttribute("aria-label", `Show photo ${i + 1}`);
      dot.setAttribute("aria-current", String(i === activeGalleryIndex));
      dot.addEventListener("click", () => showPhoto(i));
      dots.append(dot);
    });
  };
  images.forEach((url, i) => {
    const thumb = document.createElement("button");
    thumb.type = "button";
    thumb.className = "product-thumbnail";
    thumb.setAttribute("aria-label", `Show photo ${i + 1}`);
    thumb.setAttribute("aria-pressed", "false");
    const thumbImage = document.createElement("img");
    thumbImage.src = url;
    thumbImage.alt = `${product.name}, photo ${i + 1} of ${images.length}`;
    thumbImage.loading = "lazy";
    thumbImage.addEventListener("error", () => thumbImage.replaceWith(makePlaceholder(product.name)), { once: true });
    thumb.append(thumbImage);
    thumb.addEventListener("click", () => showPhoto(i));
    thumbnails.append(thumb);
  });
  previous.addEventListener("click", () => showPhoto(activeGalleryIndex - 1));
  next.addEventListener("click", () => showPhoto(activeGalleryIndex + 1));
  let touchStartX = null;
  mainPhoto.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  mainPhoto.addEventListener("touchend", (event) => {
    if (touchStartX === null || images.length < 2) return;
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 40) showPhoto(activeGalleryIndex + (distance < 0 ? 1 : -1));
    touchStartX = null;
  }, { passive: true });
  gallery.append(dots, thumbnails);
  showPhoto(0);

  const details = document.createElement("div");
  details.className = "product-view-details";
  const category = document.createElement("p");
  category.className = "product-view-category";
  category.textContent = product.category || "HANDMADE";
  const title = document.createElement("h2");
  title.id = "product-view-name";
  title.textContent = product.name;
  const price = document.createElement("p");
  price.className = "product-price product-view-price";
  const numericPrice = Number(String(product.price || "").replace(/[^\d.]/g, ""));
  price.textContent = Number.isFinite(numericPrice) && product.price !== "" ? `₹${PRODUCT_CURRENCY.format(numericPrice)}` : product.price;
  const description = document.createElement("p");
  description.className = "product-view-description";
  description.textContent = product.description || "";
  details.append(category, title, price, description);
  const order = document.createElement("button");
  order.type = "button";
  order.className = "button product-order";
  order.textContent = "Add to order";
  order.addEventListener("click", () => {
    if (!addToOrder(product)) return;
    order.textContent = "Added ✓";
    window.setTimeout(() => { order.textContent = "Add to order"; }, 1500);
  });
  details.append(order);
  const singleOrder = document.createElement("a");
  singleOrder.className = "single-product-order";
  singleOrder.textContent = "or order just this on WhatsApp";
  singleOrder.href = makeWhatsAppUrl(`Hi ${CONFIG.shopName}, I'd like to order: ${product.name} (${price.textContent}). Is it available?`);
  singleOrder.target = "_blank";
  singleOrder.rel = "noopener noreferrer";
  if (!singleOrder.href || singleOrder.href === window.location.href) singleOrder.hidden = true;
  details.append(singleOrder);
  content.append(gallery, details);
  dialog.hidden = false;
  overlay.hidden = false;
  productViewOpen = true;
  document.body.classList.add("product-view-open");
  dialog.focus();
}

function closeProductView() {
  if (!productViewOpen) return;
  productViewOpen = false;
  document.querySelector("#product-view").hidden = true;
  document.querySelector("#product-view-overlay").hidden = true;
  document.body.classList.remove("product-view-open");
  if (productViewFocusReturn?.isConnected) productViewFocusReturn.focus();
}

document.querySelector("#product-view-close").addEventListener("click", closeProductView);
document.querySelector("#product-view-overlay").addEventListener("click", closeProductView);
document.addEventListener("keydown", (event) => {
  if (!productViewOpen) return;
  if (event.key === "Escape") closeProductView();
  if (event.key === "ArrowLeft") document.querySelector(".gallery-previous")?.click();
  if (event.key === "ArrowRight") document.querySelector(".gallery-next")?.click();
});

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
  fillAboutImage();
  fillContactDetails();
  setupOrderCart();

  // Reviews are optional; keep the whole section hidden if the tab is unavailable.
  if (CONFIG.reviewsSheetCsvUrl) {
    try {
      renderReviews(await fetchSheetCsv(CONFIG.reviewsSheetCsvUrl));
    } catch (_) {
      // Reviews are hidden when the published tab cannot be loaded.
    }
  }

  try {
    const rows = await fetchSheetCsv(CONFIG.googleSheetCsvUrl);
    products = rows.filter((row) => String(row.available || "").trim().toLowerCase() === "yes" && String(row.name || "").trim()).map((row) => ({
      ...row,
      name: row.name.trim(),
      images: [row.image, row.image2, row.image3, row.image4].map(getImageUrl).filter(Boolean)
    }));
    syncOrderCartWithProducts(products);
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
