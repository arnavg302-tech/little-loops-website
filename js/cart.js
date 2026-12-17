// The order cart is kept in memory and saved locally when the browser allows it.
const CART_STORAGE_KEY = "littleLoopsOrderCart";
const CART_CURRENCY = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
let orderCart = [];
let orderPanelOpen = false;
let orderClearPrompt = false;
let orderFocusReturn = null;
let orderPanelCloseTimer = null;

function loadOrderCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((item) => item && typeof item.name === "string" && Number.isFinite(Number(item.price)) && Number.isFinite(Number(item.qty))).map((item) => ({ name: item.name, price: Number(item.price), qty: Math.min(20, Math.max(1, Math.floor(Number(item.qty)))) })) : [];
  } catch (_) {
    return [];
  }
}

function saveOrderCart() {
  try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(orderCart)); } catch (_) { /* The in-memory cart still works. */ }
}

function formatCartPrice(value) { return `₹${CART_CURRENCY.format(value)}`; }
function cartTotal() { return orderCart.reduce((sum, item) => sum + item.price * item.qty, 0); }

function makeCartElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function setupOrderCart() {
  orderCart = loadOrderCart();
  const bar = makeCartElement("div", "order-bar");
  bar.id = "order-bar";
  bar.hidden = true;
  bar.setAttribute("aria-live", "polite");
  const summary = makeCartElement("p", "order-bar-summary");
  const viewButton = makeCartElement("button", "order-bar-button", "View order");
  viewButton.type = "button";
  viewButton.addEventListener("click", openOrderPanel);
  bar.append(summary, viewButton);

  const chat = makeCartElement("a", "floating-chat", "Chat");
  chat.setAttribute("aria-label", "Chat with us on WhatsApp");
  chat.target = "_blank";
  chat.rel = "noopener noreferrer";
  const overlay = makeCartElement("div", "order-overlay");
  overlay.hidden = true;
  overlay.addEventListener("click", closeOrderPanel);
  const panel = makeCartElement("section", "order-panel");
  panel.id = "order-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-labelledby", "order-heading");
  document.body.append(bar, chat, overlay, panel);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && orderPanelOpen) closeOrderPanel();
  });
  refreshOrderCart();
}

function syncOrderCartWithProducts(products) {
  const available = new Map(products.map((product) => [product.name, Number(String(product.price || "").replace(/[^\d.]/g, ""))]));
  orderCart = orderCart.filter((item) => available.has(item.name) && Number.isFinite(available.get(item.name))).map((item) => ({ ...item, price: available.get(item.name) }));
  saveOrderCart();
  refreshOrderCart();
}

function addToOrder(product) {
  const price = Number(String(product.price || "").replace(/[^\d.]/g, ""));
  if (!product.name || !Number.isFinite(price)) return false;
  const existing = orderCart.find((item) => item.name === product.name);
  if (existing) existing.qty = Math.min(20, existing.qty + 1);
  else orderCart.push({ name: product.name, price, qty: 1 });
  saveOrderCart();
  refreshOrderCart();
  return true;
}

function openOrderPanel() {
  if (!orderCart.length) return;
  window.clearTimeout(orderPanelCloseTimer);
  orderPanelOpen = true;
  orderFocusReturn = document.querySelector(".order-bar-button");
  document.querySelector(".order-overlay").hidden = false;
  const overlay = document.querySelector(".order-overlay");
  const panel = document.querySelector("#order-panel");
  panel.hidden = false;
  panel.classList.remove("is-closing");
  panel.classList.remove("is-entering");
  overlay.classList.remove("is-closing");
  overlay.classList.remove("is-entering");
  if (document.documentElement.classList.contains("motion-enabled")) {
    panel.classList.add("is-entering");
    overlay.classList.add("is-entering");
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.remove("is-entering")));
    requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.remove("is-entering")));
  }
  document.body.classList.add("order-panel-open");
  renderOrderPanel();
  document.querySelector("#order-close").focus();
}

function closeOrderPanel() {
  if (!orderPanelOpen) return;
  orderPanelOpen = false;
  const overlay = document.querySelector(".order-overlay");
  const panel = document.querySelector("#order-panel");
  if (document.documentElement.classList.contains("motion-enabled")) {
    overlay.classList.add("is-closing");
    panel.classList.add("is-closing");
    orderPanelCloseTimer = window.setTimeout(() => { overlay.hidden = true; panel.hidden = true; }, 300);
  } else { overlay.hidden = true; panel.hidden = true; }
  document.body.classList.remove("order-panel-open");
  if (orderFocusReturn && !document.querySelector("#order-bar").hidden) orderFocusReturn.focus();
}

function changeOrderQty(name, amount) {
  const item = orderCart.find((entry) => entry.name === name);
  if (!item) return;
  item.qty = Math.max(1, Math.min(20, item.qty + amount));
  saveOrderCart();
  refreshOrderCart();
}

function removeOrderItem(name) {
  orderCart = orderCart.filter((item) => item.name !== name);
  saveOrderCart();
  refreshOrderCart();
}

function sendOrderWhatsApp() {
  const sections = ["*New Order | At Little Loops By K*"];
  const items = orderCart.map((item, index) => `${index + 1}. ${item.name} \u00d7 ${item.qty} \u2014 ${formatCartPrice(item.price * item.qty)}`);
  if (items.length) sections.push(items.join("\n"));
  sections.push(`*Total: ${formatCartPrice(cartTotal())}*`);
  const name = document.querySelector("#order-name").value.trim();
  const note = document.querySelector("#order-note").value.trim();
  const details = [];
  if (name) details.push(`Name: ${name}`);
  if (note) details.push(`Note: ${note}`);
  if (details.length) sections.push(details.join("\n"));
  const number = String(CONFIG.whatsappNumber || "").replace(/[^\d]/g, "");
  if (number) window.open(`https://wa.me/${number}?text=${encodeURIComponent(sections.join("\n\n"))}`, "_blank", "noopener,noreferrer");
}

function renderOrderPanel() {
  const panel = document.querySelector("#order-panel");
  // Keep optional customer details when a cart control causes the panel to redraw.
  const previousName = panel.querySelector("#order-name")?.value || "";
  const previousNote = panel.querySelector("#order-note")?.value || "";
  panel.replaceChildren();
  const header = makeCartElement("div", "order-panel-header");
  header.append(makeCartElement("h2", "", "Your order"));
  header.querySelector("h2").id = "order-heading";
  const close = makeCartElement("button", "order-close", "×");
  close.id = "order-close";
  close.type = "button";
  close.setAttribute("aria-label", "Close order panel");
  close.addEventListener("click", closeOrderPanel);
  header.append(close);
  panel.append(header);

  const list = makeCartElement("div", "order-items");
  orderCart.forEach((item) => {
    const row = makeCartElement("article", "order-item");
    const detail = makeCartElement("div", "order-item-detail");
    detail.append(makeCartElement("h3", "", item.name), makeCartElement("p", "", `${formatCartPrice(item.price)} each`));
    const controls = makeCartElement("div", "quantity-controls");
    [["−", -1], ["+", 1]].forEach(([label, change]) => {
      const button = makeCartElement("button", "quantity-button", label);
      button.type = "button";
      button.setAttribute("aria-label", `${change < 0 ? "Decrease" : "Increase"} ${item.name} quantity`);
      button.disabled = (change < 0 && item.qty <= 1) || (change > 0 && item.qty >= 20);
      button.addEventListener("click", () => changeOrderQty(item.name, change));
      if (change < 0) controls.append(button, makeCartElement("span", "quantity-value", String(item.qty)));
      else controls.append(button);
    });
    const total = makeCartElement("div", "order-line-total");
    total.append(makeCartElement("strong", "", formatCartPrice(item.price * item.qty)));
    const remove = makeCartElement("button", "remove-order-item", "Remove");
    remove.type = "button";
    remove.addEventListener("click", () => removeOrderItem(item.name));
    total.append(remove);
    row.append(detail, controls, total);
    list.append(row);
  });
  panel.append(list);
  panel.append(makeCartElement("p", "order-total", `Total: ${formatCartPrice(cartTotal())}`));
  panel.append(makeCartElement("p", "delivery-charge-note", "Additional delivery charges will be applied."));
  const nameLabel = makeCartElement("label", "order-field", "Your name");
  const nameInput = makeCartElement("input"); nameInput.id = "order-name"; nameInput.type = "text"; nameInput.value = previousName;
  nameLabel.append(nameInput);
  const noteLabel = makeCartElement("label", "order-field", "Note (colour, custom request, city)");
  const noteInput = makeCartElement("textarea"); noteInput.id = "order-note"; noteInput.rows = 3; noteInput.value = previousNote;
  noteLabel.append(noteInput);
  panel.append(nameLabel, noteLabel, makeCartElement("p", "delivery-note", "Every item is made on request. Making time and delivery charges will be confirmed on WhatsApp."));
  const send = makeCartElement("button", "send-order-button", "Send order on WhatsApp");
  send.type = "button";
  send.addEventListener("click", sendOrderWhatsApp);
  panel.append(send);

  const clearLine = makeCartElement("div", "clear-order-line");
  const clear = makeCartElement("button", "clear-order-link", "Clear order");
  clear.type = "button";
  clear.addEventListener("click", () => { orderClearPrompt = true; renderOrderPanel(); });
  clearLine.append(clear);
  if (orderClearPrompt) {
    clearLine.append(makeCartElement("span", "clear-confirm-text", "Are you sure? "));
    [["Yes", true], ["No", false]].forEach(([label, yes]) => {
      const choice = makeCartElement("button", "clear-order-link", label);
      choice.type = "button";
      choice.addEventListener("click", () => {
        orderClearPrompt = false;
        if (yes) { orderCart = []; saveOrderCart(); refreshOrderCart(); }
        else renderOrderPanel();
      });
      clearLine.append(choice);
    });
  }
  panel.append(clearLine);
}

function refreshOrderCart() {
  const bar = document.querySelector("#order-bar");
  if (!bar) return;
  const count = orderCart.reduce((sum, item) => sum + item.qty, 0);
  const wasHidden = bar.hidden;
  bar.hidden = count === 0;
  document.body.classList.toggle("has-order-bar", count > 0);
  if (wasHidden && count > 0 && document.documentElement.classList.contains("motion-enabled")) {
    bar.classList.add("is-entering");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.classList.remove("is-entering");
      bar.classList.add("is-visible");
    }));
  }
  bar.querySelector(".order-bar-summary").textContent = `Your order · ${count} ${count === 1 ? "item" : "items"} · ${formatCartPrice(cartTotal())}`;
  document.querySelector(".floating-chat").hidden = count > 0;
  document.querySelector(".floating-chat").href = `https://wa.me/${String(CONFIG.whatsappNumber || "").replace(/[^\d]/g, "")}?text=${encodeURIComponent("Hi At Little Loops By K, I have a question.")}`;
  if (orderPanelOpen) {
    if (!orderCart.length) closeOrderPanel();
    else renderOrderPanel();
  }
}
