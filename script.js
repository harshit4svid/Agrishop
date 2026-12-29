let cart = [];
let total = 0;

// Add one unit of a database-backed product to the cart.
// productId is required for checkout; legacy demo cards remain view-only.
function addToCart(productName, price, productId = null, availableQuantity = null) {
    const existing = cart.find(item => item.productId === productId && productId !== null);
    if (existing) {
        if (availableQuantity !== null && existing.quantity >= Number(availableQuantity)) {
            alert("You have added all available stock of this product.");
            return;
        }
        existing.quantity += 1;
    } else {
        cart.push({
            productId: productId === null ? null : Number(productId),
            name: String(productName),
            price: Number(price),
            quantity: 1,
            availableQuantity: availableQuantity === null ? null : Number(availableQuantity)
        });
    }
    recalculateCart();
    displayCart();
    updateCartCount();
    alert(productName + " added to cart!");
}

function recalculateCart() {
    total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function displayCart() {
    const cartItems = document.getElementById("cart-items");
    if (!cartItems) return;
    cartItems.innerHTML = "";

    if (cart.length === 0) {
        cartItems.innerHTML = "<p>Your cart is empty.</p>";
    } else {
        for (let i = 0; i < cart.length; i++) {
            const item = document.createElement("div");
            item.className = "cart-item";
            const safeName = String(cart[i].name).replace(/[&<>\"']/g, ch => ({
                "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
            })[ch]);
            item.innerHTML = `
                <div>
                    <strong>${safeName}</strong>
                    <p>₹${cart[i].price.toFixed(2)} × ${cart[i].quantity}</p>
                    <p>Subtotal: ₹${(cart[i].price * cart[i].quantity).toFixed(2)}</p>
                </div>
                <button onclick="removeFromCart(${i})">Remove</button>
            `;
            cartItems.appendChild(item);
        }

        const checkoutButton = document.createElement("button");
        checkoutButton.innerText = "Proceed to Checkout";
        checkoutButton.onclick = checkout;
        checkoutButton.className = "checkout-button";
        cartItems.appendChild(checkoutButton);
    }

    const totalElement = document.getElementById("total");
    if (totalElement) totalElement.innerHTML = "Total: ₹" + total.toFixed(2);
}

function removeFromCart(index) {
    if (index < 0 || index >= cart.length) return;
    cart.splice(index, 1);
    recalculateCart();
    displayCart();
    updateCartCount();
}


// Collect the buyer's shipping address before creating an order.
function collectDeliveryAddress() {
    return new Promise(resolve => {
        const existing = document.getElementById("agrishop-address-modal");
        if (existing) existing.remove();

        const modal = document.createElement("div");
        modal.id = "agrishop-address-modal";
        modal.innerHTML = `
            <div class="agrishop-address-backdrop"></div>
            <section class="agrishop-address-dialog" role="dialog" aria-modal="true" aria-labelledby="agrishop-address-title">
                <h2 id="agrishop-address-title">Delivery Address</h2>
                <p>Enter where the seller should ship your order.</p>
                <form id="agrishop-address-form">
                    <label>Recipient name *<input name="recipientName" maxlength="100" required autocomplete="name"></label>
                    <label>Mobile number *<input name="phone" type="tel" inputmode="numeric" pattern="[0-9]{10,15}" maxlength="15" required autocomplete="tel" placeholder="10-digit mobile number"></label>
                    <label>Full address *<textarea name="addressLine" maxlength="500" required autocomplete="street-address" placeholder="House/flat, street, area"></textarea></label>
                    <div class="agrishop-address-grid">
                        <label>City *<input name="city" maxlength="100" required autocomplete="address-level2"></label>
                        <label>State *<input name="state" maxlength="100" required autocomplete="address-level1"></label>
                    </div>
                    <div class="agrishop-address-grid">
                        <label>PIN code *<input name="postalCode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required autocomplete="postal-code" placeholder="6-digit PIN"></label>
                        <label>Landmark<input name="landmark" maxlength="150" placeholder="Optional"></label>
                    </div>
                    <div class="agrishop-address-actions">
                        <button type="button" class="agrishop-address-cancel">Cancel</button>
                        <button type="submit" class="agrishop-address-submit">Continue to Place Order</button>
                    </div>
                </form>
            </section>`;

        if (!document.getElementById("agrishop-address-styles")) {
            const style = document.createElement("style");
            style.id = "agrishop-address-styles";
            style.textContent = `
                #agrishop-address-modal { position:fixed; inset:0; z-index:10000; display:grid; place-items:center; padding:16px; font-family:Arial,sans-serif; }
                .agrishop-address-backdrop { position:absolute; inset:0; background:rgba(0,0,0,.58); }
                .agrishop-address-dialog { position:relative; width:min(100%,560px); max-height:90vh; overflow:auto; background:#fff; color:#222; border-radius:14px; padding:24px; box-shadow:0 12px 45px rgba(0,0,0,.25); }
                .agrishop-address-dialog h2 { margin:0 0 8px; } .agrishop-address-dialog p { color:#555; margin:0 0 18px; }
                #agrishop-address-form { display:grid; gap:12px; }
                #agrishop-address-form label { display:grid; gap:6px; font-weight:600; font-size:14px; }
                #agrishop-address-form input,#agrishop-address-form textarea { width:100%; box-sizing:border-box; padding:11px; border:1px solid #bbb; border-radius:7px; font:inherit; }
                #agrishop-address-form textarea { min-height:76px; resize:vertical; }
                .agrishop-address-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
                .agrishop-address-actions { display:flex; justify-content:flex-end; gap:10px; margin-top:8px; }
                .agrishop-address-actions button { padding:11px 15px; border:0; border-radius:7px; cursor:pointer; }
                .agrishop-address-cancel { background:#e8e8e8; color:#222; } .agrishop-address-submit { background:#245b2a; color:white; }
                @media(max-width:480px) { .agrishop-address-grid { grid-template-columns:1fr; } .agrishop-address-dialog { padding:18px; } }
            `;
            document.head.appendChild(style);
        }
        document.body.appendChild(modal);

        const form = modal.querySelector("#agrishop-address-form");
        const finish = value => { modal.remove(); resolve(value); };
        modal.querySelector(".agrishop-address-cancel").addEventListener("click", () => finish(null));
        modal.querySelector(".agrishop-address-backdrop").addEventListener("click", () => finish(null));
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (!form.reportValidity()) return;
            const values = new FormData(form);
            finish({
                recipientName: String(values.get("recipientName")).trim(),
                phone: String(values.get("phone")).trim(),
                addressLine: String(values.get("addressLine")).trim(),
                city: String(values.get("city")).trim(),
                state: String(values.get("state")).trim(),
                postalCode: String(values.get("postalCode")).trim(),
                landmark: String(values.get("landmark") || "").trim()
            });
        });
        form.querySelector("input").focus();
    });
}

async function checkout() {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    const invalidItem = cart.find(item => !Number.isInteger(item.productId) || item.productId <= 0);
    if (invalidItem) {
        alert("\"" + invalidItem.name + "\" is a demo listing and cannot be ordered yet. Please order products from the database-backed marketplace listings.");
        return;
    }

    const deliveryAddress = await collectDeliveryAddress();
    if (!deliveryAddress) return;

    const checkoutButton = document.querySelector(".checkout-button");
    if (checkoutButton) {
        checkoutButton.disabled = true;
        checkoutButton.textContent = "Placing order...";
    }

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                items: cart.map(item => ({ productId: item.productId, quantity: item.quantity })),
                deliveryAddress
            })
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not place your order.");

        alert(
            "Order placed successfully! 🌾\n\n" +
            "Order ID: " + result.orderId + "\n" +
            "Total: ₹" + result.totalAmount + "\n" +
            "Status: " + result.status
        );

        cart = [];
        recalculateCart();
        displayCart();
        updateCartCount();
        if (typeof fetchFarmerProducts === "function") await fetchFarmerProducts();
    } catch (error) {
        console.error("Checkout error:", error);
        alert(error.message || "Could not place your order. Please try again.");
        if (checkoutButton) {
            checkoutButton.disabled = false;
            checkoutButton.textContent = "Proceed to Checkout";
        }
    }
}


// CART COUNT

function updateCartCount() {
    const countElement = document.getElementById("cart-count");
    if (countElement) countElement.innerHTML = cart.reduce((sum, item) => sum + item.quantity, 0);
}


// GO TO MARKETPLACE

function goToMarketplace() {

    document.getElementById("marketplace").scrollIntoView({
        behavior: "smooth"
    });

}


// FARMER BUTTON

function farmerMessage() {

    alert(
        "Welcome to Agrishop!\n\nFarmer registration and product listing will be available here."
    );

}


// SEARCH PRODUCTS

function searchProducts() {

    let search =
        document.getElementById("search").value.toLowerCase();

    let products =
        document.querySelectorAll(".product-card");

    for (let i = 0; i < products.length; i++) {

        let productName =
            products[i]
            .querySelector("h3")
            .innerText
            .toLowerCase();

        if (productName.includes(search)) {

            products[i].style.display = "block";

        } else {

            products[i].style.display = "none";

        }
    }
}


// FILTER PRODUCTS

function filterProducts(category) {

    let products =
        document.querySelectorAll(".product-card");

    for (let i = 0; i < products.length; i++) {

        let productCategory =
            products[i].getAttribute("data-category");

        if (category === "all" ||
            productCategory === category) {

            products[i].style.display = "block";

        } else {

            products[i].style.display = "none";

        }
    }

}

// ================================
// FARMER DASHBOARD — MySQL API
// ================================

let farmerProducts = [];

// Escape values before inserting them into HTML.
function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        return ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char];
    });
}

function categoryEmoji(category) {
    if (category === "vegetables") return "🥕";
    if (category === "fruits") return "🍎";
    return "🌾";
}

async function fetchFarmerProducts() {
    const farmerContainer = document.getElementById("farmer-products");
    const marketplaceContainer = document.getElementById("farmer-added-products");

    try {
        // Dashboard only requests products belonging to the logged-in seller.
        if (farmerContainer) {
            const response = await fetch("/api/my-products", {
                credentials: "same-origin"
            });
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Could not load your products");
            }

            farmerProducts = result;
            displayFarmerProducts();
        }

        // Marketplace requests all public product listings.
        if (marketplaceContainer) {
            const response = await fetch("/api/products");
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Could not load marketplace products");
            }

            displayMarketplaceProducts(result);
        }
    } catch (error) {
        console.error("Product loading error:", error);
        if (farmerContainer) {
            farmerContainer.innerHTML =
                `<p class="empty-products">${escapeHtml(error.message || "Could not load your products. Please log in as a seller and ensure the server is running.")}</p>`;
        }
        if (marketplaceContainer) {
            marketplaceContainer.innerHTML =
                `<p class="empty-products">${escapeHtml(error.message || "Could not load marketplace products.")}</p>`;
        }
    }
}

// SHOW PRODUCTS ON FARMER DASHBOARD
function displayFarmerProducts() {
    const container = document.getElementById("farmer-products");
    if (!container) return;

    container.innerHTML = "";

    if (farmerProducts.length === 0) {
        container.innerHTML =
            '<p class="empty-products">You haven\'t added any products yet.</p>';
    }

    farmerProducts.forEach(function (product) {
        const card = document.createElement("div");
        card.className = "farmer-product-card";
        card.innerHTML = `
            <div class="farmer-product-image">${categoryEmoji(product.category)}</div>
            <h3>${escapeHtml(product.name)}</h3>
            <p>Category: ${escapeHtml(product.category)}</p>
            <p>Price: ₹${escapeHtml(product.price)}</p>
            <p>Quantity: ${escapeHtml(product.quantity)} Quintal</p>
            <p>👨‍🌾 ${escapeHtml(product.farmer_name || "Farmer")}</p>
            <button class="delete-product" data-product-id="${Number(product.id)}">Delete</button>
        `;

        const deleteButton = card.querySelector("button");
        deleteButton.addEventListener("click", function () {
            deleteFarmerProduct(Number(product.id));
        });

        container.appendChild(card);
    });

    const count = document.getElementById("product-count");
    if (count) count.innerText = farmerProducts.length;
}

// ADD PRODUCT TO MYSQL
const productForm = document.getElementById("product-form");

if (productForm) {
    productForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const name = document.getElementById("product-name").value.trim();
        const category = document.getElementById("product-category").value;
        const price = Number(document.getElementById("product-price").value);
        const quantityText = document.getElementById("product-quantity").value.trim();
        const quantity = Number.parseInt(quantityText, 10);
        if (!name || !category ||
            !Number.isFinite(price) || price <= 0 ||
            !Number.isInteger(quantity) || quantity <= 0) {
            alert("Enter a product name, category, positive price, and whole-number quantity (e.g. 10).");
            return;
        }

        try {
            const response = await fetch("/api/products", {
                method: "POST",
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    category,
                    price,
                    quantity,
                    description: ""
                })
            });

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || "Could not save product");
            }

            productForm.reset();
            await fetchFarmerProducts();
            alert("Product saved to the AgriShop database! 🌾");
        } catch (error) {
            console.error(error);
            alert("Could not save product. Check that the backend is running, then see the VS Code terminal for details.");
        }
    });
}

// DELETE PRODUCT FROM MYSQL
async function deleteFarmerProduct(productId) {
    if (!confirm("Delete this product?")) return;

    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: "DELETE",
            credentials: "same-origin"
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not delete product");
        }

        await fetchFarmerProducts();
    } catch (error) {
        console.error(error);
        alert("Could not delete product. Check the server terminal for details.");
    }
}

// SHOW DATABASE PRODUCTS ON MARKETPLACE
function displayMarketplaceProducts(products) {
    const container = document.getElementById("farmer-added-products");
    if (!container) return;

    container.innerHTML = "";

    (Array.isArray(products) ? products : []).forEach(function (product) {
        const card = document.createElement("div");
        card.className = "product-card";
        card.dataset.category = product.category;

        const nameForCart = JSON.stringify(String(product.name)).replace(/</g, "\\u003c");
        const priceForCart = Number(product.price);

        card.innerHTML = `
            <div class="product-image">${categoryEmoji(product.category)}</div>
            <span class="category">${escapeHtml(product.category)}</span>
            <h3>${escapeHtml(product.name)}</h3>
            <p class="farmer">👨‍🌾 Farmer: ${escapeHtml(product.farmer_name || "Farmer")}</p>
            <h4>₹${escapeHtml(product.price)} / Quintal</h4>
            <p>Available: ${escapeHtml(product.quantity)} Quintal</p>
            <button class="add-db-product-to-cart">Add to Cart</button>
        `;

        card.querySelector(".add-db-product-to-cart").addEventListener("click", function () {
            addToCart(String(product.name), priceForCart, Number(product.id), Number(product.quantity));
        });

        container.appendChild(card);
    });
}


// ==========================================
// SELLER ORDER MANAGEMENT
// ==========================================

async function fetchSellerOrders() {
    const container = document.getElementById("seller-orders");
    if (!container) return;

    try {
        const response = await fetch("/api/seller-orders", {
            credentials: "same-origin"
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not load incoming orders.");
        }

        displaySellerOrders(result);
    } catch (error) {
        console.error("Seller order loading error:", error);
        container.innerHTML =
            `<p class="empty-products">${escapeHtml(error.message || "Could not load incoming orders.")}</p>`;
    }
}

function displaySellerOrders(items) {
    const container = document.getElementById("seller-orders");
    if (!container) return;

    if (!Array.isArray(items) || items.length === 0) {
        container.innerHTML = '<p class="empty-products">No orders for your products yet.</p>';
        return;
    }

    const grouped = new Map();
    items.forEach(item => {
        const key = String(item.order_id);
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(item);
    });

    container.innerHTML = "";
    grouped.forEach((orderItems, orderId) => {
        const first = orderItems[0];
        const card = document.createElement("div");
        card.className = "seller-order-card";

        const dateText = first.created_at
            ? new Date(first.created_at).toLocaleString()
            : "Date unavailable";

        const linesHtml = orderItems.map(item => {
            const status = String(item.item_status || "Pending");
            const allowed = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
            const options = allowed.map(value =>
                `<option value="${value}" ${value === status ? "selected" : ""}>${value}</option>`
            ).join("");

            return `
                <div class="seller-order-line">
                    <div>
                        <strong>${escapeHtml(item.product_name || "Product")}</strong>
                        <p class="seller-order-muted">Quantity: ${Number(item.quantity)} · ₹${Number(item.price).toFixed(2)} each</p>
                        <p><strong>Subtotal: ₹${Number(item.subtotal).toFixed(2)}</strong></p>
                        <span class="seller-order-status">Status: ${escapeHtml(status)}</span>
                    </div>
                    <div class="seller-order-controls">
                        <select aria-label="Status for ${escapeHtml(item.product_name || "product")}"
                                id="seller-order-status-${Number(item.order_item_id)}">
                            ${options}
                        </select>
                        <button type="button" data-order-item-id="${Number(item.order_item_id)}">
                            Update
                        </button>
                    </div>
                </div>
            `;
        }).join("");

        card.innerHTML = `
            <div class="seller-order-heading">
                <div>
                    <h3>Order #${Number(orderId)}</h3>
                    <p class="seller-order-muted">Buyer: ${escapeHtml(first.buyer_name || "Buyer")}</p>
                    <p class="seller-order-muted">Placed: ${escapeHtml(dateText)}</p>
                    <div class="seller-delivery-address">
                        <strong>Ship to:</strong> ${escapeHtml(first.delivery_name || first.buyer_name || "Buyer")}<br>
                        <strong>Phone:</strong> ${escapeHtml(first.delivery_phone || "Not provided")}<br>
                        <strong>Address:</strong> ${escapeHtml([first.delivery_address, first.delivery_city, first.delivery_state, first.delivery_postal_code].filter(Boolean).join(", ") || "No address on this older order")}
                        ${first.delivery_landmark ? `<br><strong>Landmark:</strong> ${escapeHtml(first.delivery_landmark)}` : ""}
                    </div>
                </div>
                <div><strong>Order total: ₹${Number(first.total_amount).toFixed(2)}</strong></div>
            </div>
            ${linesHtml}
        `;

        card.querySelectorAll("button[data-order-item-id]").forEach(button => {
            button.addEventListener("click", () => {
                const itemId = Number(button.dataset.orderItemId);
                const select = card.querySelector(`#seller-order-status-${itemId}`);
                updateSellerOrderStatus(itemId, select.value, button);
            });
        });

        container.appendChild(card);
    });
}

async function updateSellerOrderStatus(orderItemId, status, button) {
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(`/api/seller-order-items/${orderItemId}/status`, {
            method: "PATCH",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
        });
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not update order status.");
        }

        alert(result.message || "Order status updated.");
        await fetchSellerOrders();
        await fetchFarmerProducts();
    } catch (error) {
        alert(error.message || "Could not update order status.");
        button.disabled = false;
        button.textContent = originalText;
    }
}

// Load database products and seller orders when the dashboard opens.
fetchFarmerProducts();
fetchSellerOrders();

// ==========================================
// AUTHENTICATION
// ==========================================


// SELECT LOGIN USER TYPE

function selectUserType(type) {

    document.getElementById("login-user-type").value = type;

    let buyerButton =
        document.getElementById("buyer-btn");

    let sellerButton =
        document.getElementById("seller-btn");


    buyerButton.classList.remove("active");
    sellerButton.classList.remove("active");


    if (type === "buyer") {

        buyerButton.classList.add("active");

    } else {

        sellerButton.classList.add("active");

    }

}


// SELECT REGISTER USER TYPE

function selectRegisterType(type) {

    document.getElementById("register-user-type").value = type;

    let buyerButton =
        document.getElementById("register-buyer-btn");

    let sellerButton =
        document.getElementById("register-seller-btn");

    let farmField =
        document.getElementById("farm-name-field");


    buyerButton.classList.remove("active");
    sellerButton.classList.remove("active");


    if (type === "buyer") {

        buyerButton.classList.add("active");

        farmField.style.display = "none";

    } else {

        sellerButton.classList.add("active");

        farmField.style.display = "block";

    }

}


// Registration and login are handled by the page-specific forms, which call
// /api/register and /api/login. Do not store passwords or authenticate with localStorage.

// FORGOT PASSWORD

let forgotForm =
    document.getElementById("forgot-form");


if (forgotForm) {

    forgotForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();


            let phone =
                document.getElementById("forgot-phone").value;


            let users =
                JSON.parse(localStorage.getItem("agrishopUsers")) || [];


            let user =
                users.find(function(user) {

                    return user.phone === phone;

                });


            if (!user) {

                alert(
                    "No account found with this phone number."
                );

                return;
            }


            alert(
                "Reset code sent successfully! 📱\n\n" +
                "Demo OTP: 123456"
            );

        }
    );

}