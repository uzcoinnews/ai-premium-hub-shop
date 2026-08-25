const tg = window.Telegram?.WebApp;

const API_BASE = "https://62-60-148-147.sslip.io";

if (tg) {
    tg.ready();
    tg.expand();
    try {
        tg.setHeaderColor("#0b1220");
        tg.setBackgroundColor("#0b1220");
    } catch (_) {}
}

const state = {
    items: [],
    selected: null,
    qty: 1,
    pay: "balance",
    cart: []
};

const $ = id => document.getElementById(id);

const CART_STORAGE_KEY = "ai_premium_hub_cart";

function loadCart() {
    try {
        const saved = localStorage.getItem(CART_STORAGE_KEY);
        state.cart = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(state.cart)) state.cart = [];
    } catch (e) {
        state.cart = [];
    }
    updateCartBadge();
}

function saveCart() {
    localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(state.cart)
    );
    updateCartBadge();
}

function updateCartBadge() {
    const badge = $("cartBadge");
    if (!badge) return;

    const count = state.cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    badge.textContent = count;
    badge.hidden = count <= 0;
}

function addToCart(product, quantity) {
    const qty = Number(quantity || 1);

    const existing = state.cart.find(
        item => String(item.id) === String(product.id)
    );

    if (existing) {
        existing.quantity += qty;
    } else {
        state.cart.push({
            id: String(product.id),
            name: product.name,
            quantity: qty,
            price_cents: Number(currentPrice(product))
        });
    }

    saveCart();
}


loadCart();

const money = cents =>
    "$" + (Number(cents || 0) / 100).toFixed(2);


async 
function updateCartBadge() {
    const badge = $("cartBadge");

    if (!badge) return;

    const count = Array.isArray(state.cart)
        ? state.cart.reduce(
            (sum, item) => sum + Number(item.quantity || 1),
            0
        )
        : 0;

    badge.textContent = count;
    badge.hidden = count <= 0;
}

function loadBalance() {
    const el = document.getElementById("balance");

    if (!el) return;

    if (!tg || !tg.initData) {
        console.warn("Telegram initData mavjud emas");
        return;
    }

    try {
        const response = await fetch(
            API_BASE + "/api/v1/miniapp/balance",
            {
                method: "GET",
                headers: {
                    "X-Telegram-Init-Data": tg.initData
                },
                cache: "no-store"
            }
        );

        if (!response.ok) {
            throw new Error(
                "Balance API HTTP " + response.status
            );
        }

        const data = await response.json();

        if (!data.success) {
            throw new Error("Balance API failed");
        }

        el.textContent =
            "$" + Number(data.balance_usd || 0).toFixed(2);

        console.log(
            "Mini App balance:",
            data.balance_usd
        );

    } catch (err) {
        console.error(
            "Mini App balance error:",
            err
        );
    }
}

function icon(name) {
    const n = String(name || "").toLowerCase();

    if (n.includes("gemini")) return "✨";
    if (n.includes("canva")) return "🎨";
    if (n.includes("chatgpt")) return "🤖";
    if (n.includes("telegram")) return "✈️";
    if (n.includes("capcut")) return "🎬";
    if (n.includes("outlook") || n.includes("hotmail")) return "✉️";

    return "📦";
}

function esc(s) {
    return String(s || "").replace(/[&<>'"]/g, m => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;"
    }[m]));
}

function activeDiscount(p) {
    if (!p.discount_active) return false;

    const now = Date.now();
    const start = Date.parse(p.discount_start);
    const end = Date.parse(p.discount_end);

    return !isNaN(start) &&
           !isNaN(end) &&
           now >= start &&
           now < end;
}

function currentPrice(p) {
    return activeDiscount(p)
        ? Number(p.discount_price_cents)
        : Number(p.sell_price_cents);
}

function discountPercent(p) {
    const oldPrice = Number(p.sell_price_cents);
    const newPrice = Number(p.discount_price_cents);

    if (!oldPrice || !newPrice || newPrice >= oldPrice) {
        return 0;
    }

    return Math.round((oldPrice - newPrice) * 100 / oldPrice);
}

function countdown(end) {
    const ms = Date.parse(end) - Date.now();

    if (ms <= 0) {
        return "Tugadi";
    }

    const total = Math.floor(ms / 1000);
    const d = Math.floor(total / 86400);
    const h = Math.floor((total % 86400) / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;

    if (d > 0) {
        return `${d} kun ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function productImage(p) {
    if (p.image_url) {
        return `<img src="${esc(p.image_url)}"
                     alt=""
                     loading="lazy">`;
    }

    return `<div class="emoji-pic">${icon(p.name)}</div>`;
}

function card(p, discount = false) {
    const sale = activeDiscount(p);
    const price = currentPrice(p);
    const percent = discountPercent(p);

    const old = sale
        ? `<span class="old-price">${money(p.sell_price_cents)}</span>`
        : "";

    const badge = sale
        ? `<span class="sale-badge">-${percent}%</span>`
        : "";

    const timer = sale
        ? `<div class="timer"
                data-end="${esc(p.discount_end)}">
                ⏳ ${countdown(p.discount_end)}
           </div>`
        : "";

    return `
        <article class="${discount ? "discount-card" : "card"}"
                 data-id="${esc(p.id)}">

            <div class="pic">
                ${badge}
                ${productImage(p)}
            </div>

            <div class="card-body">
                <div class="name">${esc(p.name)}</div>

                <div class="price-row">
                    ${old}
                    <span class="${sale ? "sale-price" : "price"}">
                        ${money(price)}
                    </span>
                </div>

                ${timer}

                <div class="stock">
                    ${p.stock == null ? "∞ mavjud" :
                      p.stock > 0 ? `${p.stock} ta mavjud` : "Tugagan"}
                </div>

                <button class="buy ${p.in_stock ? "" : "disabled"}">
                    ${p.in_stock ? "Tanlash" : "Tugagan"}
                </button>
            </div>
        </article>
    `;
}

function bindCards(container) {
    container.querySelectorAll(".card,.discount-card").forEach(el => {
        const p = state.items.find(
            x => String(x.id) === String(el.dataset.id)
        );

        const btn = el.querySelector(".buy");

        if (p && btn && p.in_stock) {
            btn.onclick = () => openProduct(p);
        }
    });
}

function render() {
    const q = $("search").value.trim().toLowerCase();

    const rows = state.items.filter(p =>
        p.active !== false &&
        String(p.name || "").toLowerCase().includes(q)
    );

    const discounts = rows.filter(activeDiscount);
    const normal = rows;

    $("discountCount").textContent =
        discounts.length ? `${discounts.length} ta` : "";

    $("productCount").textContent =
        `${rows.length} ta`;

    $("discounts").innerHTML = discounts.length
        ? discounts.map(p => card(p, true)).join("")
        : `<div class="no-discount">
               Hozircha maxsus chegirma yo‘q
           </div>`;

    $("products").innerHTML =
        normal.length
        ? normal.map(p => card(p)).join("")
        : "";

    $("empty").hidden = normal.length > 0;

    bindCards($("discounts"));
    bindCards($("products"));
}

function openProduct(p) {
    state.selected = p;
    state.qty = 1;
    state.pay = "balance";

    const sale = activeDiscount(p);
    const price = currentPrice(p);
    const percent = discountPercent(p);

    $("selected").innerHTML = `
        <div class="selected-image">
            ${productImage(p)}
        </div>

        <div class="selected-name">
            ${esc(p.name)}
        </div>

        <div class="selected-price">
            ${sale
                ? `<span class="old-price">${money(p.sell_price_cents)}</span>
                   <b class="sale-price">${money(price)}</b>
                   <span class="sale-mini">-${percent}%</span>`
                : `<b>${money(price)}</b>`
            }
        </div>

        ${sale
            ? `<div class="selected-timer">
                   ⏳ Chegirma tugashiga
                   <strong>${countdown(p.discount_end)}</strong>
               </div>`
            : ""
        }
    `;

    document
        .querySelectorAll(".pay-grid button")
        .forEach(x => x.classList.toggle(
            "active",
            x.dataset.pay === "balance"
        ));

    $("sheet").hidden = false;

    update();
}

function update() {
    if (!state.selected) return;

    const max =
        state.selected.stock == null
        ? 99
        : Math.max(1, Number(state.selected.stock));

    state.qty = Math.max(
        1,
        Math.min(state.qty, max)
    );

    $("qty").textContent = state.qty;

    $("total").textContent =
        money(currentPrice(state.selected) * state.qty);
}

async function load() {
    try {
        const response = await fetch(
            "products.json?" + Date.now(),
            { cache: "no-store" }
        );

        state.items = await response.json();

    } catch (e) {
        console.error(e);
        state.items = [];
    }

    render();
}

function updateTimers() {
    document.querySelectorAll(".timer").forEach(el => {
        const end = el.dataset.end;

        if (Date.parse(end) <= Date.now()) {
            el.textContent = "⏳ Tugadi";
        } else {
            el.textContent = "⏳ " + countdown(end);
        }
    });

    if (state.selected &&
        activeDiscount(state.selected) === false &&
        state.selected.discount_active) {

        state.selected.discount_active = false;

        const selectedPrice =
            currentPrice(state.selected);

        $("selected").querySelector(".selected-timer")
            ?.remove();

        $("total").textContent =
            money(selectedPrice * state.qty);

        render();
    }
}

$("search").oninput = render;

$("close").onclick = () => {
    $("sheet").hidden = true;
};

$("minus").onclick = () => {
    state.qty--;
    update();
};

$("plus").onclick = () => {
    state.qty++;
    update();
};

document
    .querySelectorAll(".pay-grid button")
    .forEach(btn => {
        btn.onclick = () => {
            state.pay = btn.dataset.pay;

            document
                .querySelectorAll(".pay-grid button")
                .forEach(x =>
                    x.classList.toggle(
                        "active",
                        x === btn
                    )
                );
        };
    });

async function performCheckout() {
    if (!state.selected) {
        alert("Avval mahsulotni tanlang.");
        return;
    }

    if (!tg || !tg.initData) {
        alert("❌ Telegram ma'lumoti topilmadi. Mini App'ni Telegram ichidan oching.");
        return;
    }

    const button = document.getElementById("checkout");

    if (!button) {
        alert("❌ Sotib olish tugmasi topilmadi.");
        return;
    }

    button.disabled = true;
    button.textContent = "⏳ Xarid qilinmoqda...";

    try {
        console.log("CHECKOUT START");

        const payload = {
            product_id: String(state.selected.id),
            quantity: Number(state.qty),
            payment: String(state.pay || "balance")
        };

        console.log("CHECKOUT PAYLOAD:", payload);

        const response = await fetch(
            API_BASE + "/api/v1/miniapp/checkout",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Telegram-Init-Data": tg.initData
                },
                body: JSON.stringify(payload),
                cache: "no-store"
            }
        );

        console.log("CHECKOUT HTTP:", response.status);

        const data = await response.json();

        console.log("CHECKOUT RESPONSE:", data);

        if (!response.ok || !data.success) {
            let message = "Xarid amalga oshmadi.";

            if (typeof data.detail === "string") {
                message = data.detail;
            } else if (data.detail?.message) {
                message = data.detail.message;

                if (data.detail.required_usd !== undefined) {
                    message +=
                        "\n\nKerak: $" +
                        Number(data.detail.required_usd).toFixed(2);

                    message +=
                        "\nBalans: $" +
                        Number(data.detail.balance_usd).toFixed(2);
                }
            }

            throw new Error(message);
        }

        const newBalance =
            Number(data.balance_usd || 0).toFixed(2);

        const items = Array.isArray(data.items)
            ? data.items.map(item => {
                if (typeof item === "string") {
                    return item;
                }

                if (item && item.activation_link) {
                    return "🔗 " + item.activation_link;
                }

                if (item && item.key) {
                    return "🔑 " + item.key;
                }

                return JSON.stringify(item);
            }).join("\n")
            : "";

        document.getElementById("balance").textContent =
            "$" + newBalance;

        alert(
            "✅ XARID MUVAFFAQIYATLI!\n\n" +
            "📦 " + data.product_name +
            "\n" +
            "🔢 Miqdor: " + data.quantity +
            "\n" +
            "💵 Jami: $" +
            Number(data.total_usd).toFixed(2) +
            "\n\n" +
            "📩 MAHSULOT:\n" +
            items +
            "\n\n" +
            "💳 Qoldiq: $" +
            newBalance
        );

        document.getElementById("sheet").hidden = true;

        state.selected = null;
        state.qty = 1;

        await loadBalance();

    } catch (err) {
        console.error("CHECKOUT ERROR:", err);

        alert(
            "❌ XARID XATOSI\n\n" +
            (err?.message || String(err))
        );

    } finally {
        button.disabled = false;
        button.textContent = "🛒 Sotib olish";
    }
}


function bindCheckoutButton() {
    const button = document.getElementById("checkout");

    if (!button) {
        console.error("CHECKOUT BUTTON NOT FOUND");
        return;
    }

    button.onclick = performCheckout;

    console.log("CHECKOUT BUTTON READY");
}


document.addEventListener(
    "DOMContentLoaded",
    bindCheckoutButton
);

if (document.readyState !== "loading") {
    bindCheckoutButton();
}

$("cartNav").onclick = () => {
    if (!state.cart.length) {
        alert("🛒 SAVAT\n\nSavat hozircha bo‘sh.");
        return;
    }

    let text = "🛒 SAVAT\n\n";
    let total = 0;

    state.cart.forEach((item, i) => {
        const qty = Number(item.quantity || 1);
        const price =
            Number(item.price_cents || 0) / 100;

        total += price * qty;

        text +=
            (i + 1) +
            ". " +
            item.name +
            " × " +
            qty +
            " — $" +
            (price * qty).toFixed(2) +
            "\n";
    });

    text +=
        "\n💵 Jami: $" +
        total.toFixed(2);

    alert(text);
};

$("shopNav").onclick = () => {
    window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth"
    });
};

$("profileNav").onclick = async () => {
    const name =
        tg?.initDataUnsafe?.user?.first_name ||
        "Foydalanuvchi";

    const username =
        tg?.initDataUnsafe?.user?.username
            ? "@" + tg.initDataUnsafe.user.username
            : "Username mavjud emas";

    let balance = "$0.00";
    let ordersText = "";

    try {
        const headers = {
            "X-Telegram-Init-Data": tg.initData
        };

        const balanceResponse = await fetch(
            API_BASE + "/api/v1/miniapp/balance",
            {
                headers,
                cache: "no-store"
            }
        );

        if (balanceResponse.ok) {
            const data = await balanceResponse.json();

            if (data.success) {
                balance =
                    "$" +
                    Number(data.balance_usd || 0).toFixed(2);

                $("balance").textContent = balance;
            }
        }

        const ordersResponse = await fetch(
            API_BASE + "/api/v1/miniapp/orders",
            {
                headers,
                cache: "no-store"
            }
        );

        if (ordersResponse.ok) {
            const data = await ordersResponse.json();
            const orders =
                Array.isArray(data.orders)
                    ? data.orders
                    : [];

            if (orders.length) {
                ordersText =
                    "\n\n📦 XARIDLAR: " +
                    orders.length +
                    "\n\n";

                orders.slice(0, 10).forEach(
                    (o, i) => {
                        ordersText +=
                            (i + 1) +
                            ". " +
                            (o.product_name || "Mahsulot") +
                            " × " +
                            (o.quantity || 1) +
                            "\n";

                        ordersText +=
                            "💵 $" +
                            Number(o.total_usd || 0).toFixed(2) +
                            "\n";

                        ordersText +=
                            "📌 " +
                            (o.status || "") +
                            "\n\n";
                    }
                );
            } else {
                ordersText =
                    "\n\n📦 XARIDLAR: Hozircha yo‘q";
            }
        }

    } catch (e) {
        console.error("PROFILE ERROR:", e);
    }

    alert(
        "👤 PROFIL\n\n" +
        "👋 " + name +
        "\n🔹 " + username +
        "\n\n💳 Balans: " + balance +
        ordersText
    );
};

setInterval(updateTimers, 1000);

load();


// ============================================================
// MINI APP BALANCE START
// ============================================================

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        loadBalance
    );
} else {
    loadBalance();
}
