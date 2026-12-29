const bcrypt = require("bcryptjs");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);

const express = require("express");
const mysql = require("mysql2/promise");
const path = require("path");
require("dotenv").config();

const app = express();
app.use(express.json());

// Serve the existing AgriShop HTML, CSS and JS files from this folder.
app.use(express.static(__dirname));

const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agrishop",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const sessionStore = new MySQLStore({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "agrishop",
    createDatabaseTable: true
});

app.use(session({
    name: "agrishop.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 1000 * 60 * 60 * 24
    }
}));


/* ================================
   AUTHENTICATION API
================================ */

// Register a buyer or seller
app.post("/api/register", async (req, res) => {
    const { name, phone, password, role } = req.body;

    if (
        typeof name !== "string" || !name.trim() ||
        typeof phone !== "string" || !/^\d{10,15}$/.test(phone) ||
        typeof password !== "string" || password.length < 8 ||
        !["buyer", "seller"].includes(role)
    ) {
        return res.status(400).json({
            error: "Enter a name, valid phone number, password of at least 8 characters, and buyer or seller role."
        });
    }

    try {
        const [existing] = await pool.execute(
            "SELECT id FROM users WHERE phone = ?",
            [phone]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                error: "This phone number is already registered."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const [result] = await pool.execute(
            `INSERT INTO users (name, phone, password_hash, role)
             VALUES (?, ?, ?, ?)`,
            [name.trim(), phone, passwordHash, role]
        );

        req.session.user = {
            id: result.insertId,
            name: name.trim(),
            role
        };

        req.session.save((err) => {
            if (err) {
                console.error("Session save failed:", err);
                return res.status(500).json({
                    error: "Account created, but the session could not be started. Please log in."
                });
            }

            res.status(201).json({
                message: "Registration successful.",
                user: req.session.user
            });
        });
    } catch (error) {
        console.error("Registration failed:", error.message);
        res.status(500).json({
            error: "Registration failed. Please try again."
        });
    }
});

// Log in an existing user
app.post("/api/login", async (req, res) => {
    const { phone, password, role } = req.body;

    if (
        typeof phone !== "string" ||
        typeof password !== "string" ||
        !["buyer", "seller"].includes(role)
    ) {
        return res.status(400).json({
            error: "Enter your phone, password, and account type."
        });
    }

    try {
        const [users] = await pool.execute(
            `SELECT id, name, phone, password_hash, role
             FROM users WHERE phone = ? LIMIT 1`,
            [phone]
        );

        if (
            users.length === 0 ||
            users[0].role !== role ||
            !(await bcrypt.compare(password, users[0].password_hash))
        ) {
            return res.status(401).json({
                error: "Invalid phone number, password, or account type."
            });
        }

        const user = {
            id: users[0].id,
            name: users[0].name,
            role: users[0].role
        };

        req.session.regenerate((err) => {
            if (err) {
                console.error("Session regeneration failed:", err);
                return res.status(500).json({
                    error: "Could not start your session."
                });
            }

            req.session.user = user;

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save failed:", saveError);
                    return res.status(500).json({
                        error: "Could not save your session."
                    });
                }

                res.json({
                    message: "Login successful.",
                    user
                });
            });
        });
    } catch (error) {
        console.error("Login failed:", error.message);
        res.status(500).json({
            error: "Login failed. Please try again."
        });
    }
});

// Log out the current user
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error("Logout failed:", err);
            return res.status(500).json({
                error: "Could not log out."
            });
        }

        res.clearCookie("agrishop.sid");
        res.json({ message: "Logged out successfully." });
    });
});

// Return the currently logged-in user
app.get("/api/me", (req, res) => {
    if (!req.session.user) {
        return res.status(401).json({
            error: "You are not logged in."
        });
    }

    res.json({ user: req.session.user });
});


app.get("/api/test-db", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT DATABASE() AS db");
        res.json({
            message: "Connected to MySQL successfully!",
            database: rows[0].db
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        res.status(500).json({ error: error.message });
    }
});

app.get("/api/products", async (req, res) => {
    try {
        const [products] = await pool.execute(
            `SELECT id, name, category, price, quantity, description, farmer_name
             FROM products
             ORDER BY id DESC`
        );
        res.json(products);
    } catch (error) {
        console.error("Could not fetch products:", error.message);
        res.status(500).json({ error: "Could not fetch products. Check the products table schema." });
    }
});

app.get("/api/my-products", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "seller") {
        return res.status(401).json({
            error: "Please log in as a seller to view your products."
        });
    }

    try {
        const [products] = await pool.execute(
            `SELECT id, name, category, price, quantity, description, farmer_name
             FROM products
             WHERE seller_id = ?
             ORDER BY id DESC`,
            [req.session.user.id]
        );
        res.json(products);
    } catch (error) {
        console.error("Could not fetch seller products:", error.message);
        res.status(500).json({ error: "Could not fetch your products." });
    }
});

app.post("/api/products", async (req, res) => {
    // Only logged-in sellers can add products.
    if (!req.session.user || req.session.user.role !== "seller") {
        return res.status(403).json({
            error: "Please log in as a seller to add products."
        });
    }

    const { name, category, price, quantity, description = "" } = req.body;

    const allowedCategories = ["grains", "vegetables", "fruits"];
    const numericPrice = Number(price);
    const numericQuantity = Number(quantity);

    if (
        typeof name !== "string" || !name.trim() ||
        !allowedCategories.includes(category) ||
        price === "" || price == null ||
        !Number.isFinite(numericPrice) || numericPrice <= 0 ||
        quantity === "" || quantity == null ||
        !Number.isInteger(numericQuantity) || numericQuantity <= 0 ||
        typeof description !== "string"
    ) {
        return res.status(400).json({
            error: "Enter a valid product name, category, price, and quantity."
        });
    }

    try {
        const sellerId = req.session.user.id;
        const farmerName = req.session.user.name;

        const [result] = await pool.execute(
            `INSERT INTO products
             (seller_id, name, category, price, quantity, description, farmer_name)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                sellerId,
                name.trim(),
                category,
                numericPrice,
                numericQuantity,
                description,
                farmerName
            ]
        );

        res.status(201).json({
            message: "Product saved successfully",
            id: result.insertId
        });

    } catch (error) {
        console.error("Could not save product:", error.message);
        res.status(500).json({
            error: "Could not save product."
        });
    }
});


/* ================================
   ORDER API
================================ */

// Create an order for the currently logged-in buyer.
app.post("/api/orders", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "buyer") {
        return res.status(401).json({ error: "Please log in as a buyer to place an order." });
    }

    const rawItems = req.body && req.body.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
        return res.status(400).json({ error: "Your cart is empty." });
    }

    // Delivery address is mandatory. Validate it on the server, not only in the browser.
    const address = req.body && req.body.deliveryAddress;
    const requiredAddressFields = ["recipientName", "phone", "addressLine", "city", "state", "postalCode"];
    if (!address || requiredAddressFields.some(key => typeof address[key] !== "string" || !address[key].trim())) {
        return res.status(400).json({ error: "Please provide the recipient name, phone, full address, city, state and PIN code." });
    }
    const delivery = {
        recipientName: address.recipientName.trim(),
        phone: address.phone.trim(),
        addressLine: address.addressLine.trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        postalCode: address.postalCode.trim(),
        landmark: typeof address.landmark === "string" ? address.landmark.trim() : ""
    };
    if (delivery.recipientName.length > 100 || !/^\d{10,15}$/.test(delivery.phone) ||
        delivery.addressLine.length > 500 || delivery.city.length > 100 ||
        delivery.state.length > 100 || !/^\d{6}$/.test(delivery.postalCode) || delivery.landmark.length > 150) {
        return res.status(400).json({ error: "Please enter a valid delivery address and a 6-digit Indian PIN code." });
    }

    // Validate and combine repeated product IDs. Never trust browser prices.
    const quantities = new Map();
    for (const item of rawItems) {
        const productId = Number(item && item.productId);
        const quantity = Number(item && item.quantity);
        if (!Number.isInteger(productId) || productId <= 0 ||
            !Number.isInteger(quantity) || quantity <= 0) {
            return res.status(400).json({ error: "Cart contains an invalid product or quantity." });
        }
        quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const orderLines = [];
        let totalAmount = 0;

        // Lock each product row so concurrent orders cannot oversell stock.
        for (const [productId, quantity] of quantities.entries()) {
            const [rows] = await connection.execute(
                `SELECT id, seller_id, name, price, quantity
                 FROM products WHERE id = ? FOR UPDATE`,
                [productId]
            );

            if (rows.length === 0) {
                throw new Error(`Product ${productId} is no longer available.`);
            }

            const product = rows[0];
            if (Number(product.seller_id) === Number(req.session.user.id)) {
                throw new Error(`You cannot place an order for your own product: ${product.name}.`);
            }
            if (Number(product.quantity) < quantity) {
                throw new Error(`Not enough stock for ${product.name}. Available: ${product.quantity}.`);
            }

            const unitPrice = Number(product.price);
            const subtotal = Math.round(unitPrice * quantity * 100) / 100;
            totalAmount = Math.round((totalAmount + subtotal) * 100) / 100;
            orderLines.push({
                productId: product.id,
                sellerId: product.seller_id,
                quantity,
                unitPrice,
                subtotal
            });
        }

        const [orderResult] = await connection.execute(
            `INSERT INTO orders
             (buyer_id, total_amount, status, delivery_name, delivery_phone,
              delivery_address, delivery_city, delivery_state, delivery_postal_code, delivery_landmark)
             VALUES (?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?)`,
            [req.session.user.id, totalAmount, delivery.recipientName, delivery.phone,
             delivery.addressLine, delivery.city, delivery.state, delivery.postalCode,
             delivery.landmark || null]
        );
        const orderId = orderResult.insertId;

        for (const line of orderLines) {
            await connection.execute(
                `INSERT INTO order_items
                 (order_id, product_id, seller_id, quantity, price, subtotal, status)
                 VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
                [orderId, line.productId, line.sellerId, line.quantity, line.unitPrice, line.subtotal]
            );

            await connection.execute(
                "UPDATE products SET quantity = quantity - ? WHERE id = ?",
                [line.quantity, line.productId]
            );
        }

        await connection.commit();
        res.status(201).json({
            message: "Order placed successfully.",
            orderId,
            totalAmount: totalAmount.toFixed(2),
            status: "Pending"
        });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Order creation failed:", error.message);
        res.status(400).json({ error: error.message || "Could not place your order." });
    } finally {
        if (connection) connection.release();
    }
});


// Return order items belonging only to the logged-in seller.
app.get("/api/seller-orders", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "seller") {
        return res.status(401).json({
            error: "Please log in as a seller to view incoming orders."
        });
    }

    try {
        const [items] = await pool.execute(
            `SELECT
                oi.id AS order_item_id,
                oi.order_id,
                oi.product_id,
                p.name AS product_name,
                oi.quantity,
                oi.price,
                oi.subtotal,
                COALESCE(oi.status, o.status) AS item_status,
                o.total_amount,
                o.created_at,
                buyer.name AS buyer_name,
                o.delivery_name,
                o.delivery_phone,
                o.delivery_address,
                o.delivery_city,
                o.delivery_state,
                o.delivery_postal_code,
                o.delivery_landmark
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             INNER JOIN users buyer ON buyer.id = o.buyer_id
             LEFT JOIN products p ON p.id = oi.product_id
             WHERE oi.seller_id = ?
             ORDER BY o.id DESC, oi.id ASC`,
            [req.session.user.id]
        );

        res.json(items);
    } catch (error) {
        console.error("Could not fetch seller orders:", error.message);
        res.status(500).json({
            error: "Could not fetch incoming orders. Confirm the order_items.status column exists."
        });
    }
});

// Update one order line; a seller can update only their own line items.
// Cancellation restores the reserved stock in the same transaction.
app.patch("/api/seller-order-items/:id/status", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "seller") {
        return res.status(401).json({
            error: "Please log in as a seller to update orders."
        });
    }

    const itemId = Number(req.params.id);
    const newStatus = req.body && req.body.status;
    const validStatuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];

    if (!Number.isInteger(itemId) || itemId <= 0 || !validStatuses.includes(newStatus)) {
        return res.status(400).json({ error: "Invalid order item or status." });
    }

    const allowedNext = {
        Pending: ["Confirmed", "Cancelled"],
        Confirmed: ["Shipped", "Cancelled"],
        Shipped: ["Delivered"],
        Delivered: [],
        Cancelled: []
    };

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT id, order_id, product_id, quantity, status
             FROM order_items
             WHERE id = ? AND seller_id = ?
             FOR UPDATE`,
            [itemId, req.session.user.id]
        );

        if (rows.length === 0) {
            await connection.rollback();
            return res.status(404).json({
                error: "Order item not found or it does not belong to your account."
            });
        }

        const orderItem = rows[0];
        const currentStatus = orderItem.status || "Pending";

        if (currentStatus === newStatus) {
            await connection.rollback();
            return res.json({ message: "This order item already has that status." });
        }

        if (!allowedNext[currentStatus] || !allowedNext[currentStatus].includes(newStatus)) {
            await connection.rollback();
            return res.status(400).json({
                error: `Cannot change status from ${currentStatus} to ${newStatus}.`
            });
        }

        await connection.execute(
            `UPDATE order_items SET status = ? WHERE id = ? AND seller_id = ?`,
            [newStatus, itemId, req.session.user.id]
        );

        // Stock was deducted at checkout. Restore it only on the first valid cancellation.
        if (newStatus === "Cancelled") {
            await connection.execute(
                "UPDATE products SET quantity = quantity + ? WHERE id = ? AND seller_id = ?",
                [orderItem.quantity, orderItem.product_id, req.session.user.id]
            );
        }

        // Keep the parent order status useful while preserving per-item statuses.
        const [statusRows] = await connection.execute(
            `SELECT
                COUNT(*) AS item_count,
                SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
                SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_count,
                MIN(COALESCE(status, 'Pending')) AS min_status,
                MAX(COALESCE(status, 'Pending')) AS max_status
             FROM order_items
             WHERE order_id = ?`,
            [orderItem.order_id]
        );

        const summary = statusRows[0];
        let overallStatus = "Partially Fulfilled";
        if (Number(summary.cancelled_count) === Number(summary.item_count)) {
            overallStatus = "Cancelled";
        } else if (Number(summary.delivered_count) === Number(summary.item_count)) {
            overallStatus = "Delivered";
        } else if (summary.min_status === summary.max_status) {
            overallStatus = summary.min_status;
        }

        await connection.execute(
            "UPDATE orders SET status = ? WHERE id = ?",
            [overallStatus, orderItem.order_id]
        );

        await connection.commit();
        res.json({
            message: newStatus === "Cancelled"
                ? "Order item cancelled and stock restored."
                : `Order item status changed to ${newStatus}.`,
            itemStatus: newStatus,
            orderStatus: overallStatus
        });
    } catch (error) {
        if (connection) await connection.rollback();
        console.error("Could not update seller order status:", error.message);
        res.status(500).json({ error: "Could not update order status." });
    } finally {
        if (connection) connection.release();
    }
});

// Return order history for the logged-in buyer, including each product's own status.
app.get("/api/my-orders", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "buyer") {
        return res.status(401).json({ error: "Please log in as a buyer to view your orders." });
    }

    try {
        const [orders] = await pool.execute(
            `SELECT
                o.id,
                o.total_amount,
                o.status AS order_status,
                o.created_at,
                o.delivery_name,
                o.delivery_phone,
                o.delivery_address,
                o.delivery_city,
                o.delivery_state,
                o.delivery_postal_code,
                o.delivery_landmark,
                oi.id AS order_item_id,
                oi.product_id,
                p.name AS product_name,
                oi.seller_id,
                oi.quantity,
                oi.price,
                oi.subtotal,
                COALESCE(oi.status, 'Pending') AS item_status
             FROM orders o
             LEFT JOIN order_items oi ON oi.order_id = o.id
             LEFT JOIN products p ON p.id = oi.product_id
             WHERE o.buyer_id = ?
             ORDER BY o.id DESC, oi.id ASC`,
            [req.session.user.id]
        );
        res.json(orders);
    } catch (error) {
        console.error("Could not fetch buyer orders:", error.message);
        res.status(500).json({ error: "Could not fetch your orders." });
    }
});

app.delete("/api/products/:id", async (req, res) => {
    if (!req.session.user || req.session.user.role !== "seller") {
        return res.status(401).json({
            error: "Please log in as a seller to delete products."
        });
    }

    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ error: "Invalid product ID" });
    }

    try {
        const [result] = await pool.execute(
            "DELETE FROM products WHERE id = ? AND seller_id = ?",
            [productId, req.session.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Product not found or you do not own this product."
            });
        }

        res.json({ message: "Product deleted successfully." });
    } catch (error) {
        console.error("Could not delete product:", error.message);
        res.status(500).json({ error: "Could not delete product." });
    }
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
    console.log(`AgriShop backend running at http://localhost:${PORT}`);
});
