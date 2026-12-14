(function () {
  const CAFES = window.UNIFEED_CAFES;
  if (!CAFES) return;

  const CART_KEY = "unifeedCart";
  const money = (n) => `${Number(n).toLocaleString("en-US")} ETB`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function getCart() {
    try {
      const data = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCount();
  }

  function updateCount() {
    const el = document.getElementById("cart-count");
    if (el) el.textContent = getCart().reduce((sum, item) => sum + item.qty, 0);
  }

  // 1. Cafeteria Menu: Category Filtering & Add to Cart
  const foodGrid = document.getElementById("food-grid");
  const filterRow = document.getElementById("filters");
  if (foodGrid && filterRow) {
    const cafeKey = foodGrid.dataset.cafe;
    const cafeName = foodGrid.dataset.cafeName || (CAFES[cafeKey] && CAFES[cafeKey].name) || "Cafeteria";

    filterRow.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter]");
      if (!btn) return;
      const chosen = btn.dataset.filter;
      filterRow.querySelectorAll(".filter-chip").forEach((b) => b.classList.toggle("active", b === btn));
      foodGrid.querySelectorAll(".food-card").forEach((card) => {
        card.hidden = chosen !== "All" && card.dataset.category !== chosen;
      });
    });

    foodGrid.addEventListener("click", (e) => {
      const btn = e.target.closest(".add-button");
      if (!btn || btn.disabled) return;
      const card = btn.closest(".food-card");
      if (!card) return;

      const name = card.dataset.name;
      const price = Number(card.dataset.price);
      const image = card.dataset.image || "";
      const cart = getCart();
      const id = `${cafeKey}|${name}`;
      const existing = cart.find((x) => x.id === id);

      if (existing) existing.qty += 1;
      else cart.push({ id, cafe: cafeKey, cafeName, name, price, image, qty: 1 });

      saveCart(cart);
      btn.textContent = "Added to Cart ✓";
      setTimeout(() => {
        btn.textContent = "Add to Cart +";
      }, 900);
    });
  }

  // 2. Shopping Cart Page
  const cartHost = document.getElementById("cart-items");
  if (cartHost) {
    const countEl = document.getElementById("cart-items-count");
    const subtotalEl = document.getElementById("cart-subtotal");
    const totalEl = document.getElementById("cart-total");
    const clearBtn = document.getElementById("clear-cart-btn");

    function renderCart() {
      const cart = getCart();
      if (!cart.length) {
        cartHost.innerHTML =
          '<div class="empty-cart">Your cart is currently empty.<br><a class="text-link" href="menu.html">Explore cafeteria menus →</a></div>';
      } else {
        cartHost.innerHTML = cart
          .map(
            (item, i) => `
          <article class="cart-row">
            <img class="cart-thumb" src="${esc(item.image || `images/${item.cafe}-cafe.jpg`)}" alt="${esc(item.name)}" />
            <div class="cart-item-meta">
              <h3>${esc(item.name)}</h3>
              <small>${esc(item.cafeName)} · ${money(item.price)} each</small>
            </div>
            <strong class="cart-item-subtotal">${money(item.price * item.qty)}</strong>
            <div class="quantity-controls">
              <button type="button" data-minus="${i}" aria-label="Decrease quantity">−</button>
              <b>${item.qty}</b>
              <button type="button" data-plus="${i}" aria-label="Increase quantity">+</button>
              <button type="button" class="remove-button" data-remove="${i}">Remove</button>
            </div>
          </article>`
          )
          .join("");
      }

      const qtyTotal = cart.reduce((s, x) => s + x.qty, 0);
      const priceTotal = cart.reduce((s, x) => s + x.price * x.qty, 0);
      if (countEl) countEl.textContent = `${qtyTotal} ${qtyTotal === 1 ? "item" : "items"}`;
      if (subtotalEl) subtotalEl.textContent = money(priceTotal);
      if (totalEl) totalEl.textContent = money(priceTotal);
    }

    cartHost.addEventListener("click", (e) => {
      const cart = getCart();
      const plus = e.target.closest("[data-plus]");
      const minus = e.target.closest("[data-minus]");
      const rem = e.target.closest("[data-remove]");

      if (plus) cart[Number(plus.dataset.plus)].qty += 1;
      else if (minus) {
        const idx = Number(minus.dataset.minus);
        if (cart[idx].qty > 1) cart[idx].qty -= 1;
        else cart.splice(idx, 1);
      } else if (rem) {
        cart.splice(Number(rem.dataset.remove), 1);
      } else return;

      saveCart(cart);
      renderCart();
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        saveCart([]);
        renderCart();
      });
    }
    renderCart();
  }

  // 3. Checkout & Payment Page
  const checkoutItems = document.getElementById("checkout-items");
  if (checkoutItems) {
    const cafeLine = document.getElementById("checkout-cafe");
    const totalEl = document.getElementById("checkout-total");
    const copyArea = document.getElementById("checkout-copy-area");
    const detailsEl = document.getElementById("checkout-cafe-details");
    const resetBtn = document.getElementById("reset-order-btn");
    const nameInput = document.getElementById("customer-name");
    const locInput = document.getElementById("customer-location");
    const phoneInput = document.getElementById("customer-phone");

    function paymentAndContactCards(c, msg) {
      const rawPhone = (c.phone || "").replace(/\*/g, "").replace(/\s+/g, "");
      const hasFullPhone = /^\d{9,}$/.test(rawPhone);
      const waDigits = (c.whatsapp || "").replace(/\D/g, "");
      const callHref = hasFullPhone ? `tel:${rawPhone}` : `tel:${c.phone.replace(/\s+/g, "")}`;
      const tgHref = msg
        ? `https://t.me/${encodeURIComponent(c.telegram)}?text=${encodeURIComponent(msg)}`
        : `https://t.me/${encodeURIComponent(c.telegram)}`;
      const waHref = msg
        ? (waDigits.length >= 9 ? `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`)
        : (waDigits.length >= 9 ? `https://wa.me/${waDigits}` : "https://wa.me/");

      return `
        <article class="payment-card">
          <div class="payment-card-head">
            <span class="eyebrow">PAYMENT METHODS · ${esc(c.name)}</span>
            <h3>Bank &amp; Mobile Payment</h3>
          </div>
          <div class="payment-detail"><span>Commercial Bank of Ethiopia (CBE)</span><strong>${esc(c.cbe)}</strong></div>
          <div class="payment-detail"><span>CBE Account Holder</span><strong>${esc(c.owner)}</strong></div>
          <div class="payment-detail"><span>Telebirr Account / Phone</span><strong>${esc(c.tele)}</strong></div>
          <div class="payment-detail"><span>Telebirr Account Holder</span><strong>${esc(c.owner)}</strong></div>
        </article>
        <article class="payment-card">
          <div class="payment-card-head">
            <span class="eyebrow">DIRECT CONTACT · ${esc(c.name)}</span>
            <h3>Call, Telegram or WhatsApp</h3>
          </div>
          <div class="payment-detail"><span>Phone Number</span><strong>${esc(c.phone)}</strong></div>
          <div class="payment-detail"><span>Telegram</span><strong>@${esc(c.telegram)}</strong></div>
          <div class="payment-detail"><span>WhatsApp</span><strong>${esc(c.whatsapp)}</strong></div>
          <div class="contact-actions-row">
            <a class="button button-green" href="${callHref}">Call</a>
            <a class="button button-dark" href="${tgHref}" target="_blank" rel="noopener">Telegram</a>
            <a class="button button-green" href="${waHref}" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </article>`;
    }

    function renderCheckout() {
      const cart = getCart();
      const cafeKeys = [...new Set(cart.map((x) => x.cafe))];

      if (!cart.length) {
        cafeLine.textContent = "Your cart is currently blank. Browse a cafeteria menu to start an order.";
        checkoutItems.innerHTML = '<p class="empty-cart">No items in your cart. <a class="text-link" href="menu.html">Browse menus →</a></p>';
        totalEl.textContent = money(0);
        copyArea.innerHTML = '<p class="fine-print">Add food items to your cart first to generate and copy an order message.</p>';
        detailsEl.innerHTML = Object.values(CAFES)
          .map((c) => `
            <article class="payment-card">
              <div class="payment-card-head">
                <span class="eyebrow">${esc(c.name)}</span>
                <h3>Payment &amp; Contact</h3>
              </div>
              <div class="payment-detail"><span>CBE Account</span><strong>${esc(c.cbe)} (${esc(c.owner)})</strong></div>
              <div class="payment-detail"><span>Telebirr</span><strong>${esc(c.tele)} (${esc(c.owner)})</strong></div>
              <div class="payment-detail"><span>Phone</span><strong>${esc(c.phone)}</strong></div>
              <div class="payment-detail"><span>Telegram / WhatsApp</span><strong>@${esc(c.telegram)} · ${esc(c.whatsapp)}</strong></div>
            </article>`)
          .join("");
        return;
      }

      if (cafeKeys.length !== 1) {
        cafeLine.textContent = "Your cart contains items from more than one cafeteria.";
        checkoutItems.innerHTML = '<p class="empty-cart">Please keep items from one cafeteria per order. <a class="text-link" href="cart.html">Edit cart →</a></p>';
        totalEl.textContent = money(cart.reduce((s, x) => s + x.price * x.qty, 0));
        copyArea.innerHTML = "";
        detailsEl.innerHTML = "";
        return;
      }

      const c = CAFES[cafeKeys[0]];
      const total = cart.reduce((s, x) => s + x.price * x.qty, 0);
      cafeLine.textContent = `Selected Cafeteria: ${c.name} (Inside Mekelle University)`;
      checkoutItems.innerHTML = cart
        .map((x) => `<div class="payment-detail"><span>${esc(x.name)} × ${x.qty} (${money(x.price)} each)</span><strong>${money(x.price * x.qty)}</strong></div>`)
        .join("");
      totalEl.textContent = money(total);

      function buildOrderMessage() {
        const custName = nameInput ? nameInput.value.trim() : "";
        const custLoc = locInput ? locInput.value.trim() : "";
        const custPhone = phoneInput ? phoneInput.value.trim() : "";
        const lines = cart.map((x) => `- ${x.name} x ${x.qty} = ${money(x.price * x.qty)}`).join("\n");
        const info = [
          `Name: ${custName || "(not entered)"}`,
          `Location: ${custLoc || "(not entered)"}`,
          `Phone: ${custPhone || "(not entered)"}`,
        ].join("\n");
        return `Hello ${c.name}, I would like to place an order:\n\n${lines}\n\nTotal: ${money(total)}\n\nCustomer Information:\n${info}\n\nPlease confirm availability and delivery.`;
      }

      function updateMessageAndCafe() {
        const msg = buildOrderMessage();
        copyArea.innerHTML = `
          <pre class="message-preview" id="order-message-preview">${esc(msg)}</pre>
          <button class="button button-green full" type="button" id="copy-order-message" style="margin-top:12px">Copy Order &amp; Info Message</button>`;
        detailsEl.innerHTML = paymentAndContactCards(c, msg);

        const copyBtn = document.getElementById("copy-order-message");
        if (copyBtn) {
          copyBtn.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(msg).then(() => {
                copyBtn.textContent = "Copied Order & Info ✓";
                setTimeout(() => { copyBtn.textContent = "Copy Order & Info Message"; }, 1800);
              }).catch(() => {
                copyBtn.textContent = "Select & copy from box above";
              });
            }
          });
        }
      }

      [nameInput, locInput, phoneInput].forEach((inp) => {
        if (inp) inp.oninput = updateMessageAndCafe;
      });
      updateMessageAndCafe();
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        saveCart([]);
        if (nameInput) nameInput.value = "";
        if (locInput) locInput.value = "";
        if (phoneInput) phoneInput.value = "";
        renderCheckout();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    renderCheckout();
  }

  updateCount();
})();
