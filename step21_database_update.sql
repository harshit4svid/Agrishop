USE agrishop;

-- Store the buyer's shipping destination with each order. Existing orders remain valid
-- and will show that no address was recorded at the time they were placed.
ALTER TABLE orders
    ADD COLUMN delivery_name VARCHAR(100) NULL,
    ADD COLUMN delivery_phone VARCHAR(15) NULL,
    ADD COLUMN delivery_address VARCHAR(500) NULL,
    ADD COLUMN delivery_city VARCHAR(100) NULL,
    ADD COLUMN delivery_state VARCHAR(100) NULL,
    ADD COLUMN delivery_postal_code VARCHAR(6) NULL,
    ADD COLUMN delivery_landmark VARCHAR(150) NULL;
