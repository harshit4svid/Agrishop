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
// ======================================
// SHOW FARMER PRODUCTS IN MARKETPLACE
// ======================================

function displayMarketplaceProducts() {

    let container =
        document.getElementById("farmer-added-products");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    let products =
        JSON.parse(localStorage.getItem("farmerProducts")) || [];


    for (let i = 0; i < products.length; i++) {

        let product = products[i];

        let emoji = "🌾";

        if (product.category === "vegetables") {
            emoji = "🥕";
        }

        if (product.category === "fruits") {
            emoji = "🍎";
        }


        let card = document.createElement("div");

        card.className = "product-card";

        card.innerHTML = `

            <div class="product-image">
                ${emoji}
            </div>

            <span class="category">
                ${product.category}
            </span>

            <h3>
                ${product.name}
            </h3>

            <p class="farmer">
                👨‍🌾 Farmer: ${product.farmer}
            </p>

            <h4>
                ₹${product.price} / Quintal
            </h4>

            <p>
                Available: ${product.quantity}
            </p>

            <button onclick="addToCart('${product.name}', ${product.price})">
                Add to Cart
            </button>

        `;

        container.appendChild(card);
    }
}


// DISPLAY PRODUCTS WHEN PAGE LOADS

displayMarketplaceProducts();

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


// REGISTER

let registerForm =
    document.getElementById("register-form");


if (registerForm) {

    registerForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();


            let name =
                document.getElementById("register-name").value;

            let phone =
                document.getElementById("register-phone").value;

            let password =
                document.getElementById("register-password").value;

            let confirmPassword =
                document.getElementById("register-confirm-password").value;

            let type =
                document.getElementById("register-user-type").value;

            let farmName =
                document.getElementById("farm-name").value;


            // PHONE VALIDATION

            if (!/^[0-9]{10}$/.test(phone)) {

                alert(
                    "Please enter a valid 10-digit phone number."
                );

                return;
            }


            // PASSWORD MATCH

            if (password !== confirmPassword) {

                alert(
                    "Passwords do not match."
                );

                return;
            }


            // SELLER FARM NAME

            if (type === "seller" && farmName === "") {

                alert(
                    "Please enter your farm name."
                );

                return;
            }


            let users =
                JSON.parse(localStorage.getItem("agrishopUsers")) || [];


            // CHECK EXISTING PHONE

            let existingUser =
                users.find(function(user) {

                    return user.phone === phone;

                });


            if (existingUser) {

                alert(
                    "An account with this phone number already exists."
                );

                return;
            }


            // CREATE USER

            let newUser = {

                name: name,

                phone: phone,

                password: password,

                type: type,

                farmName: farmName

            };


            users.push(newUser);


            localStorage.setItem(
                "agrishopUsers",
                JSON.stringify(users)
            );


            alert(
                "Account created successfully! 🌾"
            );


            window.location.href =
                "login.html";

        }
    );

}


// LOGIN

let loginForm =
    document.getElementById("login-form");


if (loginForm) {

    loginForm.addEventListener(
        "submit",
        function(event) {

            event.preventDefault();


            let phone =
                document.getElementById("login-phone").value;

            let password =
                document.getElementById("login-password").value;

            let type =
                document.getElementById("login-user-type").value;


            let users =
                JSON.parse(localStorage.getItem("agrishopUsers")) || [];


            let user =
                users.find(function(user) {

                    return (
                        user.phone === phone &&
                        user.password === password &&
                        user.type === type
                    );

                });


            if (!user) {

                alert(
                    "Invalid phone number or password."
                );

                return;
            }


            localStorage.setItem(
                "loggedInUser",
                JSON.stringify(user)
            );


            alert(
                "Login successful! Welcome " +
                user.name +
                " 🌾"
            );


            if (user.type === "seller") {

                window.location.href =
                    "farmer.html";

            } else {

                window.location.href =
                    "index.html";

            }

        }
    );

}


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