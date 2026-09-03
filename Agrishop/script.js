let cart = [];

let total = 0;


// ADD TO CART

function addToCart(productName, price) {

    cart.push({
        name: productName,
        price: price
    });

    total = total + price;

    displayCart();

    updateCartCount();

    alert(productName + " added to cart!");
}


// DISPLAY CART

function displayCart() {

    let cartItems = document.getElementById("cart-items");

    cartItems.innerHTML = "";

    if (cart.length === 0) {

        cartItems.innerHTML = "<p>Your cart is empty.</p>";

    } else {

        for (let i = 0; i < cart.length; i++) {

            let item = document.createElement("div");

            item.className = "cart-item";

            item.innerHTML = `
                <div>
                    <strong>${cart[i].name}</strong>
                    <p>₹${cart[i].price}</p>
                </div>

                <button onclick="removeFromCart(${i})">
                    Remove
                </button>
            `;

            cartItems.appendChild(item);
        }

        let checkoutButton = document.createElement("button");

        checkoutButton.innerText = "Proceed to Checkout";

        checkoutButton.onclick = checkout;

        checkoutButton.className = "checkout-button";

        cartItems.appendChild(checkoutButton);
    }

    document.getElementById("total").innerHTML =
        "Total: ₹" + total;
}

function removeFromCart(index) {

    total = total - cart[index].price;

    cart.splice(index, 1);

    displayCart();

    updateCartCount();
}


function checkout() {

    if (cart.length === 0) {

        alert("Your cart is empty!");

        return;
    }

    alert(
        "Order placed successfully! 🌾\n\n" +
        "Thank you for shopping with Agrishop."
    );

    cart = [];

    total = 0;

    displayCart();

    updateCartCount();
}


// CART COUNT

function updateCartCount() {

    document.getElementById("cart-count").innerHTML =
        cart.length;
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
// FARMER DASHBOARD
// ================================

let farmerProducts =
    JSON.parse(localStorage.getItem("farmerProducts")) || [];


// SHOW FARMER PRODUCTS

function displayFarmerProducts() {

    let container =
        document.getElementById("farmer-products");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    if (farmerProducts.length === 0) {

        container.innerHTML =
            '<p class="empty-products">' +
            "You haven't added any products yet." +
            "</p>";

    }


    for (let i = 0; i < farmerProducts.length; i++) {

        let product = farmerProducts[i];

        let card = document.createElement("div");

        card.className = "farmer-product-card";

        let emoji = "🌾";

        if (product.category === "vegetables") {
            emoji = "🥕";
        }

        if (product.category === "fruits") {
            emoji = "🍎";
        }

        card.innerHTML = `

            <div class="farmer-product-image">
                ${emoji}
            </div>

            <h3>
                ${product.name}
            </h3>

            <p>
                Category: ${product.category}
            </p>

            <p>
                Price: ₹${product.price}
            </p>

            <p>
                Quantity: ${product.quantity}
            </p>

            <p>
                👨‍🌾 ${product.farmer}
            </p>

            <button
                class="delete-product"
                onclick="deleteFarmerProduct(${i})">
                Delete
            </button>

        `;

        container.appendChild(card);
    }


    let count =
        document.getElementById("product-count");

    if (count) {
        count.innerText = farmerProducts.length;
    }
}


// ADD PRODUCT

let productForm =
    document.getElementById("product-form");

if (productForm) {

    productForm.addEventListener("submit", function(event) {

        event.preventDefault();


        let product = {

            name:
                document.getElementById("product-name").value,

            category:
                document.getElementById("product-category").value,

            price:
                document.getElementById("product-price").value,

            quantity:
                document.getElementById("product-quantity").value,

            farmer:
                document.getElementById("farmer-name").value

        };


        farmerProducts.push(product);


        localStorage.setItem(
            "farmerProducts",
            JSON.stringify(farmerProducts)
        );


        displayFarmerProducts();


        productForm.reset();


        alert(
            "Product added successfully! 🌾"
        );

    });

}


// DELETE PRODUCT

function deleteFarmerProduct(index) {

    farmerProducts.splice(index, 1);

    localStorage.setItem(
        "farmerProducts",
        JSON.stringify(farmerProducts)
    );

    displayFarmerProducts();

}


// LOAD PRODUCTS

displayFarmerProducts();