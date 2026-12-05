const express = require("express");
const crypto = require("crypto");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static("public"));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL
        ? { rejectUnauthorized: false }
        : false,
    max: 5
});

function createUID() {
    return "PT-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}


// ==================================================
// SINH ACC DEMO GIỐNG ACC THẬT (DETERMINISTIC)
// ==================================================

function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

function mulberry32(seed) {
    return function () {
        seed |= 0;
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

const NAME_POOL = [
    "msiuwe", "gpt", "linhnguyen", "qweasd", "hoangnam", "minhtu",
    "tuananh", "phuonglinh", "quanghuy", "thaovy", "ducanh", "maikhoi",
    "nhattan", "baongoc", "khanhvy", "trongnghia", "thanhtruc", "vietdung",
    "huonggiang", "minhquan", "ngocha", "tienphat", "kimngan", "ductri",
    "baovy", "anhnhat", "thuylinh", "hoangphuc", "ngocdiep", "vankhanh"
];

const SPECIAL_CHARS = "@#$%&*!?";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";

const INFO_POOL = [
    "Nhiều skin, có pet hiếm",
    "Acc cày lâu, item phong phú",
    "Có vài skin event cũ",
    "Nhiều vật phẩm, level cao",
    "Acc sạch, chưa từng bị ban",
    "Có pet hiếm, nhiều outfit",
    "Nhiều trang phục, nhà đẹp",
    "Acc cày chăm, item đa dạng",
    "Có skin giới hạn, pet quý",
    "Nhiều item, đang cày level",
    "Acc lâu năm, kho đồ khủng",
    "Có nhiều skin, item event",
    "Acc đẹp, nhiều pet hiếm",
    "Nhiều vật phẩm, sạch sẽ",
    "Acc cày ổn, item đầy đủ"
];

function generateAccount(product, index) {
    const rng = mulberry32(hashString(product + ":" + index));
    const pick = (arr) => arr[Math.floor(rng() * arr.length)];
    const randInt = (min, max) => min + Math.floor(rng() * (max - min + 1));

    const name = pick(NAME_POOL);
    const digits = String(randInt(100000, 999999));
    const username = name + digits;

    const len = randInt(8, 11);
    let password = "";
    password += pick(UPPER.split(""));
    password += pick(LOWER.split(""));
    password += pick(SPECIAL_CHARS.split(""));
    password += pick(DIGITS.split(""));
    const all = UPPER + LOWER + DIGITS + SPECIAL_CHARS;
    for (let i = 4; i < len; i++) {
        password += all[Math.floor(rng() * all.length)];
    }
    password = password.split("").sort(() => rng() - 0.5).join("");

    let level, rarity;
    if (product === "bag5k") {
        level = randInt(10, 60);
        rarity = pick(["Thường", "Hiếm", "Hiếm", "Siêu hiếm", "Cực hiếm"]);
    } else if (product === "tanbinh") {
        level = randInt(10, 45);
        rarity = pick(["Thường", "Hiếm", "Siêu hiếm"]);
    } else if (product === "premium") {
        level = randInt(35, 65);
        rarity = pick(["Hiếm", "Siêu hiếm", "Cực hiếm"]);
    } else if (product === "legendary") {
        level = randInt(50, 90);
        rarity = pick(["Siêu hiếm", "Cực hiếm", "Huyền thoại"]);
    } else if (product === "lucky") {
        level = randInt(80, 120);
        rarity = pick(["Cực hiếm", "Huyền thoại", "Cực phẩm"]);
    } else if (product === "acc1") {
        level = randInt(50, 70);
        rarity = pick(["Hiếm", "Cực hiếm", "Huyền thoại"]);
    } else if (product === "acc2") {
        level = randInt(20, 75);
        rarity = pick(["Thường", "Hiếm", "Siêu hiếm", "Cực hiếm"]);
    } else if (product === "acc3") {
        level = randInt(10, 60);
        rarity = pick(["Thường", "Hiếm", "Siêu hiếm", "Cực hiếm", "Huyền thoại"]);
    } else {
        level = randInt(10, 50);
        rarity = "Hiếm";
    }

    const info = pick(INFO_POOL);

    return { username, password, level, rarity, info };
}

// Số lượng acc mỗi product
const STOCK_COUNTS = {
    bag5k: 28,
    tanbinh: 5,
    premium: 5,
    legendary: 5,
    lucky: 4,
    acc1: 3,
    acc2: 12,
    acc3: 48
};

// Sinh kho demo
const stock = {};
for (const [product, count] of Object.entries(STOCK_COUNTS)) {
    stock[product] = [];
    for (let i = 0; i < count; i++) {
        stock[product].push(generateAccount(product, i));
    }
}


// ==================================================
// GIÁ SẢN PHẨM
// ==================================================

const validPrices = {
    bag5k: 5000,
    tanbinh: 20000,
    premium: 50000,
    legendary: 100000,
    lucky: 500000,
    acc1: 40000,
    acc2: 13000,
    acc3: 4000,
    // Key Hack Play Together
    keyhack_1d: 15000,
    keyhack_7d: 80000,
    keyhack_30d: 150000,
    keyhack_1y: 300000,
    // Máy Ảo Gen Play
    mayao_1d: 17000,
    mayao_7d: 100000,
    mayao_30d: 170000,
    mayao_1y: 340000
};

// Sản phẩm KEY (sinh on-demand, không giới hạn kho)
const KEY_PRODUCTS = new Set([
    "keyhack_1d", "keyhack_7d", "keyhack_30d", "keyhack_1y",
    "mayao_1d", "mayao_7d", "mayao_30d", "mayao_1y"
]);

// Nhãn hiển thị
const productLabels = {
    bag5k: "Túi 5K",
    tanbinh: "Acc Tân Binh",
    premium: "Acc Premium",
    legendary: "Acc Legendary",
    lucky: "Acc Lucky",
    acc1: "Acc Cần Cơ Khí",
    acc2: "Acc Clone 8XX-1XXKC",
    acc3: "Acc Reg Qua Game",
    keyhack_1d: "Key Hack Play Together 1 ngày",
    keyhack_7d: "Key Hack Play Together 7 ngày",
    keyhack_30d: "Key Hack Play Together 30 ngày",
    keyhack_1y: "Key Hack Play Together 1 năm",
    mayao_1d: "Máy Ảo Gen Play 1 ngày",
    mayao_7d: "Máy Ảo Gen Play 7 ngày",
    mayao_30d: "Máy Ảo Gen Play 30 ngày",
    mayao_1y: "Máy Ảo Gen Play 1 năm"
};

// Sinh key ngẫu nhiên
function createKey(product) {
    const prefix = product.startsWith("keyhack") ? "KH" : "MV";
    const part = () => crypto.randomBytes(2).toString("hex").toUpperCase();
    return `${prefix}-${part()}-${part()}-${part()}`;
}


// ==================================================
// KẾT NỐI SUPABASE VÀ TẠO BẢNG NẾU CHƯA CÓ
// ==================================================

async function initDatabase() {
    if (!process.env.DATABASE_URL) {
        throw new Error("Thiếu biến DATABASE_URL trong Render Environment.");
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            gmail TEXT UNIQUE NOT NULL,
            uid TEXT UNIQUE NOT NULL,
            balance BIGINT NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS stock (
            id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            product TEXT NOT NULL,
            username TEXT NOT NULL,
            password TEXT NOT NULL,
            level INTEGER DEFAULT 0,
            rarity TEXT DEFAULT '',
            info TEXT DEFAULT '',
            sold BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS purchase_history (
            id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
            uid TEXT NOT NULL REFERENCES users(uid),
            product TEXT NOT NULL,
            price BIGINT NOT NULL,
            account JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS stock_product_username_uidx
        ON stock(product, username)
    `);

    await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_purchase_uid
        ON purchase_history(uid, created_at DESC)
    `);

    // Xoá acc demo cũ chưa bán (từ code cũ)
    await pool.query(`
        DELETE FROM stock
        WHERE sold = FALSE
        AND (username LIKE 'PTG_DEMO_%' OR username LIKE 'DEMO_%')
    `);

    // Seed acc mới
    for (const [product, accounts] of Object.entries(stock)) {
        for (const account of accounts) {
            await pool.query(
                `INSERT INTO stock
                (product, username, password, level, rarity, info)
                VALUES ($1,$2,$3,$4,$5,$6)
                ON CONFLICT (product, username) DO NOTHING`,
                [
                    product,
                    account.username,
                    account.password,
                    account.level,
                    account.rarity,
                    account.info
                ]
            );
        }
    }

    console.log("Supabase connected; stock seeded.");
}


// ==================================================
// ĐĂNG NHẬP GMAIL - GIỮ UID VÀ SỐ DƯ CŨ
// ==================================================

app.post("/api/login", async (req, res) => {
    try {
        const gmail = String(req.body.gmail || "")
            .trim()
            .toLowerCase();

        if (!/^[^\s@]+@gmail\.com$/.test(gmail)) {
            return res.json({
                success: false,
                message: "Gmail không hợp lệ."
            });
        }

        await pool.query(
            `INSERT INTO users (gmail, uid, balance)
             VALUES ($1, $2, 0)
             ON CONFLICT (gmail) DO NOTHING`,
            [gmail, createUID()]
        );

        const result = await pool.query(
            `SELECT gmail, uid, balance
             FROM users
             WHERE gmail = $1`,
            [gmail]
        );

        const user = result.rows[0];

        res.json({
            success: true,
            user: {
                gmail: user.gmail,
                uid: user.uid,
                balance: Number(user.balance)
            }
        });

    } catch (error) {
        console.error("LOGIN ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không thể đăng nhập."
        });
    }
});


// ==================================================
// LẤY LẠI UID VÀ SỐ DƯ THEO UID
// ==================================================

app.get("/api/user/:uid", async (req, res) => {
    try {
        const uid = String(req.params.uid || "").trim();

        const result = await pool.query(
            `SELECT gmail, uid, balance
             FROM users
             WHERE uid = $1`,
            [uid]
        );

        if (result.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy tài khoản."
            });
        }

        const user = result.rows[0];

        res.json({
            success: true,
            user: {
                gmail: user.gmail,
                uid: user.uid,
                balance: Number(user.balance)
            }
        });

    } catch (error) {
        console.error("GET USER ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không thể lấy thông tin tài khoản."
        });
    }
});


// ==================================================
// MUA SẢN PHẨM - HỖ TRỢ SỐ LƯỢNG + KEY
// ==================================================

app.post("/api/buy", async (req, res) => {
    const uid = String(req.body.uid || "").trim();
    const product = String(req.body.product || "").trim();
    const price = Number(req.body.price);
    const quantity = Math.floor(Number(req.body.quantity || 1));

    if (
        !Object.prototype.hasOwnProperty.call(validPrices, product) ||
        validPrices[product] !== price
    ) {
        return res.json({
            success: false,
            message: "Sản phẩm không hợp lệ."
        });
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
        return res.json({
            success: false,
            message: "Số lượng phải từ 1 đến 100."
        });
    }

    const totalPrice = price * quantity;
    const isKey = KEY_PRODUCTS.has(product);

    let client;

    try {
        client = await pool.connect();

        await client.query("BEGIN");

        const userResult = await client.query(
            `SELECT gmail, uid, balance
             FROM users
             WHERE uid = $1
             FOR UPDATE`,
            [uid]
        );

        if (userResult.rowCount === 0) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                message: "Phiên đăng nhập không hợp lệ."
            });
        }

        const balance = Number(userResult.rows[0].balance);

        if (balance < totalPrice) {
            await client.query("ROLLBACK");

            return res.json({
                success: false,
                code: "NOT_ENOUGH",
                balance: balance,
                totalPrice: totalPrice,
                message: "Số dư không đủ."
            });
        }

        let items = [];

        if (isKey) {
            for (let i = 0; i < quantity; i++) {
                items.push({
                    key: createKey(product),
                    product: product,
                    label: productLabels[product]
                });
            }
        } else {
            const stockResult = await client.query(
                `SELECT id, username, password, level, rarity, info
                 FROM stock
                 WHERE product = $1 AND sold = FALSE
                 ORDER BY id
                 LIMIT $2
                 FOR UPDATE SKIP LOCKED`,
                [product, quantity]
            );

            if (stockResult.rowCount < quantity) {
                await client.query("ROLLBACK");

                return res.json({
                    success: false,
                    code: "OUT_OF_STOCK",
                    available: stockResult.rowCount,
                    message: `Chỉ còn ${stockResult.rowCount} acc, không đủ ${quantity}.`
                });
            }

            const ids = stockResult.rows.map(r => r.id);

            await client.query(
                `UPDATE stock SET sold = TRUE WHERE id = ANY($1::bigint[])`,
                [ids]
            );

            items = stockResult.rows.map(r => ({
                username: r.username,
                password: r.password,
                level: r.level,
                rarity: r.rarity,
                info: r.info
            }));
        }

        const newBalance = balance - totalPrice;

        await client.query(
            "UPDATE users SET balance = $1 WHERE uid = $2",
            [newBalance, uid]
        );

        const historyResult = await client.query(
            `INSERT INTO purchase_history
             (uid, product, price, account)
             VALUES ($1, $2, $3, $4)
             RETURNING created_at`,
            [uid, product, totalPrice, JSON.stringify({ quantity, items })]
        );

        await client.query("COMMIT");

        const response = {
            success: true,
            product: product,
            label: productLabels[product],
            type: isKey ? "key" : "account",
            quantity: quantity,
            unitPrice: price,
            totalPrice: totalPrice,
            items: items,
            balance: newBalance,
            history: {
                product: product,
                price: totalPrice,
                account: { quantity, items },
                time: historyResult.rows[0].created_at
            }
        };

        // Backward compat: mua 1 acc thì trả thêm field account
        if (!isKey && quantity === 1) {
            response.account = items[0];
        }

        res.json(response);

    } catch (error) {
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (_) {}
        }

        console.error("BUY ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Có lỗi khi mua sản phẩm."
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});


// ==================================================
// LỊCH SỬ MUA
// ==================================================

app.get("/api/history", async (req, res) => {
    try {
        const uid = String(req.query.uid || "").trim();

        const user = await pool.query(
            "SELECT gmail, uid FROM users WHERE uid = $1",
            [uid]
        );

        if (user.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy UID."
            });
        }

        const history = await pool.query(
            `SELECT product, price, account, created_at AS time
             FROM purchase_history
             WHERE uid = $1
             ORDER BY created_at DESC`,
            [uid]
        );

        res.json({
            success: true,
            uid: user.rows[0].uid,
            gmail: user.rows[0].gmail,
            history: history.rows
        });

    } catch (error) {
        console.error("HISTORY ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không tải được lịch sử."
        });
    }
});


// ==================================================
// SHOP STATUS
// ==================================================

app.get("/api/status", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT product, COUNT(*)::int AS total
             FROM stock
             WHERE sold = FALSE
             GROUP BY product`
        );

        const stockCount = {};

        for (const product of Object.keys(validPrices)) {
            stockCount[product] = KEY_PRODUCTS.has(product) ? -1 : 0;
        }

        for (const row of result.rows) {
            if (!KEY_PRODUCTS.has(row.product)) {
                stockCount[row.product] = row.total;
            }
        }

        const soldResult = await pool.query(
            `SELECT product, COUNT(*)::int AS total
             FROM stock
             WHERE sold = TRUE
             GROUP BY product`
        );

        const soldCount = {};
        for (const p of Object.keys(validPrices)) soldCount[p] = 0;
        for (const r of soldResult.rows) soldCount[r.product] = r.total;

        const userCount = await pool.query(
            "SELECT COUNT(*)::int AS total FROM users"
        );

        res.json({
            success: true,
            message: "PT BAG SHOP đang hoạt động.",
            users: userCount.rows[0].total,
            stock: stockCount,
            sold: soldCount,
            demoSold: soldCount, // backward compat với index.html cũ
            prices: validPrices,
            labels: productLabels,
            keyProducts: Array.from(KEY_PRODUCTS)
        });

    } catch (error) {
        console.error("STATUS ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không tải được trạng thái shop."
        });
    }
});


// ==================================================
// ADMIN - DÙNG BIẾN MÔI TRƯỜNG RENDER
// ==================================================

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;


// ==================================================
// ADMIN LOGIN
// ==================================================

app.post("/api/admin/login", (req, res) => {
    if (!ADMIN_PASSWORD || !ADMIN_TOKEN) {
        return res.status(503).json({
            success: false,
            message: "Admin chưa được cấu hình trên Render."
        });
    }

    const password = String(req.body.password || "");

    if (password !== ADMIN_PASSWORD) {
        return res.json({
            success: false,
            message: "Sai mật khẩu Admin."
        });
    }

    res.json({
        success: true,
        token: ADMIN_TOKEN
    });
});


// ==================================================
// KIỂM TRA ADMIN
// ==================================================

function checkAdmin(req, res, next) {
    const token = req.headers["x-admin-token"];

    if (!ADMIN_TOKEN || token !== ADMIN_TOKEN) {
        return res.status(401).json({
            success: false,
            message: "Bạn không có quyền Admin."
        });
    }

    next();
}


// ==================================================
// ADMIN XEM USER
// ==================================================

app.get("/api/admin/user", checkAdmin, async (req, res) => {
    try {
        const uid = String(req.query.uid || "").trim();

        const result = await pool.query(
            `SELECT gmail, uid, balance
             FROM users
             WHERE uid = $1`,
            [uid]
        );

        if (result.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy UID."
            });
        }

        const user = result.rows[0];

        res.json({
            success: true,
            user: {
                gmail: user.gmail,
                uid: user.uid,
                balance: Number(user.balance)
            }
        });

    } catch (error) {
        console.error("ADMIN USER ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Lỗi máy chủ."
        });
    }
});


// ==================================================
// ADMIN CỘNG TIỀN
// ==================================================

app.post("/api/admin/add-money", checkAdmin, async (req, res) => {
    try {
        const uid = String(req.body.uid || "").trim();
        const amount = Number(req.body.amount);

        if (
            !Number.isSafeInteger(amount) ||
            amount <= 0 ||
            amount > 100000000
        ) {
            return res.json({
                success: false,
                message: "Số tiền không hợp lệ."
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET balance = balance + $1
             WHERE uid = $2
             RETURNING balance`,
            [amount, uid]
        );

        if (result.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy UID."
            });
        }

        res.json({
            success: true,
            balance: Number(result.rows[0].balance)
        });

    } catch (error) {
        console.error("ADMIN ADD MONEY ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không thể cộng tiền."
        });
    }
});


// ==================================================
// ADMIN XEM LỊCH SỬ
// ==================================================

app.get("/api/admin/history", checkAdmin, async (req, res) => {
    try {
        const uid = String(req.query.uid || "").trim();

        const user = await pool.query(
            "SELECT gmail, uid FROM users WHERE uid = $1",
            [uid]
        );

        if (user.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy UID."
            });
        }

        const history = await pool.query(
            `SELECT product, price, account, created_at AS time
             FROM purchase_history
             WHERE uid = $1
             ORDER BY created_at DESC`,
            [uid]
        );

        res.json({
            success: true,
            gmail: user.rows[0].gmail,
            uid: user.rows[0].uid,
            history: history.rows
        });

    } catch (error) {
        console.error("ADMIN HISTORY ERROR:", error);

        res.status(500).json({
            success: false,
            message: "Không tải được lịch sử Admin."
        });
    }
});


// ==================================================
// TRANG ADMIN
// ==================================================

app.get("/admin", (req, res) => {
    res.sendFile(__dirname + "/public/admin.html");
});


// ==================================================
// TRANG CHỦ
// ==================================================

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});


// ==================================================
// START SERVER
// ==================================================

initDatabase()
    .then(() => {
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`PT BAG SHOP running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("DATABASE START ERROR:", error);
        process.exit(1);
    });
