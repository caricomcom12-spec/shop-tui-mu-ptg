const express = require("express");
const crypto = require("crypto");
const { Pool } = require("pg");
// ===== BÁO ĐƠN QUA BOT ZALO (đặt ZALO_BOT_TOKEN, ZALO_CHAT_ID trên Render) =====
function notifyAdmin(lines) {
    const token = process.env.ZALO_BOT_TOKEN, chat_id = process.env.ZALO_CHAT_ID;
    if (!token || !chat_id) return;
    // Không chờ gửi xong: bot lỗi cũng không ảnh hưởng đơn của khách
    fetch(`https://bot-api.zaloplatforms.com/bot${token}/sendMessage`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id, text: lines.filter(Boolean).join("\n").slice(0, 2000) }),
        signal: AbortSignal.timeout(8000)
    }).then(r => r.json()).then(d => { if (!d.ok) console.error("ZALO:", d.description || d.error_code); })
      .catch(e => console.error("ZALO:", e.name));
}
const vnd = n => Number(n).toLocaleString("vi-VN") + "đ";

const wheel = (() => {
// ============ SỬA VÒNG QUAY Ở ĐÂY ============
// ten: tên quà | tyLe: số càng lớn càng dễ trúng (0 = không trúng)
// anh: file trong public/anh/ hoặc link https://... | loai: acc, money, spin, luck, none
const SLOTS = [
    { ten: "Clone Zing TTT", tyLe: 40, anh: "https://i.ytimg.com/vi/2ID2fJOK6X8/maxresdefault.jpg", loai: "acc", kho: "wheel_zing" }, // ô 1
    { ten: "Clone Cơ Khí", tyLe: 30, anh: "https://i.ytimg.com/vi/XdnE8UrWTQk/maxresdefault.jpg", loai: "acc", kho: "wheel_cokhi" }, // ô 2
    { ten: "Acc nạp to", tyLe: 1, anh: "https://cdn.phototourl.com/anon/2027-01-02-b39cc977-61de-4df2-9091-2577390bc08f.jpg", loai: "acc", kho: "wheel_napto" }, // ô 3
    { ten: "Clone Zing TTT", tyLe: 40, anh: "https://i.ytimg.com/vi/2ID2fJOK6X8/maxresdefault.jpg", loai: "acc", kho: "wheel_zing" }, // ô 4
    { ten: "Clone Zing TTT", tyLe: 40, anh: "https://i.ytimg.com/vi/2ID2fJOK6X8/maxresdefault.jpg", loai: "acc", kho: "wheel_zing" }, // ô 5
    { ten: "Clone Cần Sấm Sét", tyLe: 72, anh: "https://shopcuabap.com/uploads/31-05-2026/items/22/8c1c0fc7-1ff8-450d-bc75-ed7aa97415aa.jpg", loai: "acc", kho: "wheel_set" }, // ô 6
    { ten: "+50% may mắn", tyLe: 570, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23f4b400%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%23000%22%3E%2B50%25%3C/text%3E%3C/svg%3E", loai: "luck" }, // ô 7
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 8
    { ten: "Clone xe Rolls Royce + 20.000 KC", tyLe: 1, anh: "https://cdn.phototourl.com/anon/2027-01-02-334193fd-27d1-4444-8bcc-a8ee74b0578e.webp", loai: "acc", kho: "wheel_rolls" }, // ô 9
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 10
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 11
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 12
    { ten: "+50k vào ví", tyLe: 90, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%2316a34a%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%23fff%22%3E50K%3C/text%3E%3C/svg%3E", loai: "money", tien: 50000 }, // ô 13
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 14
    { ten: "+1 lượt quay", tyLe: 420, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%230b3d91%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%23fff%22%3E%2B1%3C/text%3E%3C/svg%3E", loai: "spin" }, // ô 15
    { ten: "Chúc may mắn lần sau", tyLe: 95, anh: "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Crect%20x%3D%226%22%20y%3D%2222%22%20width%3D%22108%22%20height%3D%2276%22%20rx%3D%2214%22%20fill%3D%22%23ffffff%22%20stroke%3D%22%23000%22%20stroke-width%3D%225%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2273%22%20font-family%3D%22Arial%22%20font-size%3D%2234%22%20font-weight%3D%22900%22%20text-anchor%3D%22middle%22%20fill%3D%22%230b1220%22%3EH%E1%BB%A5t%3C/text%3E%3C/svg%3E", loai: "none" }, // ô 16
    { ten: "Clone Cần Sét", tyLe: 72, anh: "https://shopcuabap.com/uploads/31-05-2026/items/22/8c1c0fc7-1ff8-450d-bc75-ed7aa97415aa.jpg", loai: "acc", kho: "wheel_set" }, // ô 17
    { ten: "Clone Cơ Khí", tyLe: 30, anh: "https://i.ytimg.com/vi/XdnE8UrWTQk/maxresdefault.jpg", loai: "acc", kho: "wheel_cokhi" }, // ô 18
];
// Kho acc để vòng quay tự giao: ["mã kho", "tài khoản", "mật khẩu"]
// Ví dụ: ["wheel_zing", "taikhoan01", "matkhau01"],
const ACCOUNTS = [
];
// =============================================
const TODAY = "(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date";
const PRICE = 20000;

async function init(pool) {
    await pool.query(`CREATE TABLE IF NOT EXISTS wheel_spins (
        id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(uid),
        day DATE NOT NULL, slot INT NOT NULL, prize TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
    // Nâng cấp bảng cũ: cho phép quay nhiều lần, chỉ lượt miễn phí bị giới hạn mỗi ngày
    await pool.query("ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS free BOOLEAN NOT NULL DEFAULT TRUE");
    await pool.query("ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS price BIGINT NOT NULL DEFAULT 0");
    await pool.query("ALTER TABLE wheel_spins DROP CONSTRAINT IF EXISTS wheel_spins_uid_day_key");
    await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS wheel_free_day ON wheel_spins(uid, day) WHERE free");
    await pool.query(`CREATE TABLE IF NOT EXISTS wheel_players (
        uid TEXT PRIMARY KEY REFERENCES users(uid), bonus INT NOT NULL DEFAULT 0, luck BOOLEAN NOT NULL DEFAULT FALSE)`);
    await pool.query("ALTER TABLE wheel_spins ADD COLUMN IF NOT EXISTS account JSONB");
    for (const a of ACCOUNTS)
        await pool.query("INSERT INTO stock (product, username, password) VALUES ($1,$2,$3) ON CONFLICT (product, username) DO NOTHING", a);
}

function register(app, pool, checkAdmin) {
    const fail = (res, message) => res.json({ success: false, message });
    const safe = handler => async (req, res) => {
        try { await handler(req, res); }
        catch (e) { console.error("WHEEL ERROR:", e); res.status(500).json({ success: false, message: "Lỗi máy chủ, thử lại sau." }); }
    };
    async function state(db, uid) {
        const r = await db.query(
            `SELECT u.balance, COALESCE(p.bonus,0) AS bonus, COALESCE(p.luck,FALSE) AS luck,
             NOT EXISTS (SELECT 1 FROM wheel_spins s WHERE s.uid=u.uid AND s.free AND s.day=${TODAY}) AS daily
             FROM users u LEFT JOIN wheel_players p ON p.uid=u.uid WHERE u.uid=$1`, [uid]);
        return r.rows[0] ? { ...r.rows[0], balance: Number(r.rows[0].balance) } : null;
    }
    const weights = (luck, free) => SLOTS.map(s =>
        s.tyLe * (luck && (s.loai === "acc" || s.loai === "money") ? 3 : 2) * (free && s.loai !== "acc" ? 11 : 10));
    const view = () => SLOTS.map(s => ({ name: s.ten, img: s.anh, off: s.tyLe === 0 }));

    app.get("/api/wheel", safe(async (req, res) => {
        const uid = String(req.query.uid || "");
        const history = await pool.query("SELECT prize, price, account, created_at FROM wheel_spins WHERE uid=$1 ORDER BY id DESC LIMIT 20", [uid]);
        res.json({ success: true, price: PRICE, slots: view(), me: await state(pool, uid), history: history.rows });
    }));

    app.post("/api/wheel/spin", safe(async (req, res) => {
        const uid = String(req.body.uid || "").trim();
        const paid = req.body.paid === true;
        const count = paid ? Number(req.body.count) : 1;
        if (![1, 5, 10].includes(count)) return fail(res, "Số lượt không hợp lệ.");

        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            // Khóa tài khoản để bấm liên tục hay mở nhiều tab không trừ sai
            await client.query("SELECT 1 FROM users WHERE uid=$1 FOR UPDATE", [uid]);
            const me = await state(client, uid);
            let error = !me ? "Bạn cần đăng nhập để quay."
                : paid && me.balance < PRICE * count ? "Số dư không đủ, cần " + (PRICE * count).toLocaleString("vi-VN") + "đ."
                : !paid && !me.daily && me.bonus < 1 ? "Hôm nay bạn hết lượt miễn phí rồi." : "";
            if (error) { await client.query("ROLLBACK"); return fail(res, error); }

            const daily = !paid && me.daily;
            let money = paid ? -PRICE * count : 0, bonus = me.bonus - (!paid && !daily ? 1 : 0), luck = me.luck;
            const results = [];
            for (let n = 0; n < count; n++) {
                const w = weights(luck, !paid);
                let r = crypto.randomInt(w.reduce((a, b) => a + b, 0));
                const i = w.findIndex(x => (r -= x) < 0), s = SLOTS[i];
                let account = null;
                if (s.loai === "acc") {
                    const got = await client.query(
                        `UPDATE stock SET sold=TRUE WHERE id = (SELECT id FROM stock WHERE product=$1 AND sold=FALSE ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED)
                         RETURNING username, password`, [s.kho]);
                    account = got.rows[0] || null;
                }
                luck = s.loai === "luck";
                if (s.loai === "spin") bonus++;
                if (s.loai === "money") money += s.tien;
                if (account) await client.query("INSERT INTO purchase_history (uid, product, price, account) VALUES ($1,$2,0,$3)",
                    [uid, s.kho, JSON.stringify({ quantity: 1, items: [account] })]);
                await client.query(
                    `INSERT INTO wheel_spins (uid, day, slot, prize, free, price, account) VALUES ($1, ${TODAY}, $2, $3, $4, $5, $6)`,
                    [uid, i, s.ten + (s.loai === "acc" && !account ? " (chờ shop giao)" : ""), daily, paid ? PRICE : 0, account && JSON.stringify(account)]);
                results.push({ slot: i, name: s.ten, type: s.loai, account });
            }
            await client.query("UPDATE users SET balance = balance + $1 WHERE uid=$2", [money, uid]);
            await client.query(
                `INSERT INTO wheel_players (uid, bonus, luck) VALUES ($1,$2,$3)
                 ON CONFLICT (uid) DO UPDATE SET bonus=$2, luck=$3`, [uid, bonus, luck]);
            await client.query("COMMIT");
            res.json({ success: true, results, slots: view() });

            pool.query("SELECT gmail, balance FROM users WHERE uid=$1", [uid]).then(({ rows }) => notifyAdmin([
                "🎡 VÒNG QUAY",
                "Email: " + rows[0].gmail + " (" + uid + ")",
                "Quay " + count + " lượt, " + (paid ? vnd(PRICE * count) : "miễn phí"),
                ...results.map(r => "- " + r.name + (r.type !== "acc" ? "" : r.account ? " (đã giao: " + r.account.username + ")" : " (CHỜ SHOP GIAO)")),
                "Số dư còn: " + vnd(rows[0].balance)
            ])).catch(e => console.error("ZALO:", e.message));
        } catch (e) {
            await client.query("ROLLBACK").catch(() => {});
            throw e;
        } finally { client.release(); }
    }));

    app.get("/api/admin/wheel", checkAdmin, safe(async (req, res) => {
        const history = await pool.query(
            `SELECT u.gmail, s.uid, s.prize, s.price, s.created_at FROM wheel_spins s
             JOIN users u ON u.uid=s.uid ORDER BY s.id DESC LIMIT 200`);
        res.json({ success: true, slots: SLOTS.map(s => ({ name: s.ten, weight: s.tyLe })), history: history.rows });
    }));

    app.post("/api/admin/wheel", checkAdmin, (req, res) => fail(res, "Ô quà giờ sửa trong server.js, mục SLOTS."));
}
return { init, register };
})();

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
// KHO ACC DEMO
// ==================================================

const stock = {
    bag5k: [],
    tanbinh: [
        {username:"PTG_DEMO_TB_01",password:"tb111",level:10,rarity:"Thường",info:"Acc Tân Binh mẫu"},
        {username:"PTG_DEMO_TB_02",password:"tb222",level:20,rarity:"Hiếm",info:"Acc Tân Binh mẫu"},
        {username:"PTG_DEMO_TB_03",password:"tb333",level:27,rarity:"Hiếm",info:"Acc Tân Binh mẫu"},
        {username:"PTG_DEMO_TB_04",password:"tb444",level:35,rarity:"Siêu hiếm",info:"Acc Tân Binh mẫu"},
        {username:"PTG_DEMO_TB_05",password:"tb555",level:45,rarity:"Cực hiếm",info:"Acc Tân Binh mẫu đặc biệt"}
    ],
    premium: [
        {username:"PTG_DEMO_PRE_01",password:"pre111",level:35,rarity:"Hiếm",info:"Acc Premium mẫu"},
        {username:"PTG_DEMO_PRE_02",password:"pre222",level:42,rarity:"Hiếm",info:"Acc Premium mẫu"},
        {username:"PTG_DEMO_PRE_03",password:"pre333",level:50,rarity:"Siêu hiếm",info:"Acc Premium mẫu"},
        {username:"PTG_DEMO_PRE_04",password:"pre444",level:58,rarity:"Siêu hiếm",info:"Acc Premium mẫu"},
        {username:"PTG_DEMO_PRE_05",password:"pre555",level:65,rarity:"Cực hiếm",info:"Acc Premium mẫu đặc biệt"}
    ],
    legendary: [
        {username:"PTG_DEMO_LEG_01",password:"leg111",level:50,rarity:"Hiếm",info:"Acc Legendary mẫu"},
        {username:"PTG_DEMO_LEG_02",password:"leg222",level:60,rarity:"Siêu hiếm",info:"Acc Legendary mẫu"},
        {username:"PTG_DEMO_LEG_03",password:"leg333",level:70,rarity:"Siêu hiếm",info:"Acc Legendary mẫu"},
        {username:"PTG_DEMO_LEG_04",password:"leg444",level:80,rarity:"Cực hiếm",info:"Acc Legendary mẫu"},
        {username:"PTG_DEMO_LEG_05",password:"leg555",level:90,rarity:"Huyền thoại",info:"Acc Legendary mẫu đặc biệt"}
    ],
    lucky: [
        {username:"PTG_DEMO_LUCKY_01",password:"luck111",level:80,rarity:"Cực hiếm",info:"Acc Lucky mẫu"},
        {username:"PTG_DEMO_LUCKY_02",password:"luck222",level:90,rarity:"Huyền thoại",info:"Acc Lucky mẫu"},
        {username:"PTG_DEMO_LUCKY_03",password:"luck333",level:100,rarity:"Huyền thoại",info:"Acc Lucky mẫu"},
        {username:"PTG_DEMO_LUCKY_04",password:"luck444",level:120,rarity:"Cực phẩm",info:"Acc Lucky mẫu"}
    ],
    acc1: [
        {username:"DEMO_COKHI_01",password:"demo_cokhi_001",level:50,rarity:"Hiếm",info:"Acc Cần Cơ Khí demo 01"},
        {username:"DEMO_COKHI_02",password:"demo_cokhi_002",level:60,rarity:"Cực hiếm",info:"Acc Cần Cơ Khí demo 02"},
        {username:"DEMO_COKHI_03",password:"demo_cokhi_003",level:70,rarity:"Huyền thoại",info:"Acc Cần Cơ Khí demo 03"}
    ],
    acc2: [
        {username:"DEMO_CLONE_01",password:"clone_demo_001",level:20,rarity:"Thường",info:"Acc Clone 8XX-1XXKC demo 01"},
        {username:"DEMO_CLONE_02",password:"clone_demo_002",level:25,rarity:"Thường",info:"Acc Clone 8XX-1XXKC demo 02"},
        {username:"DEMO_CLONE_03",password:"clone_demo_003",level:30,rarity:"Hiếm",info:"Acc Clone 8XX-1XXKC demo 03"},
        {username:"DEMO_CLONE_04",password:"clone_demo_004",level:35,rarity:"Hiếm",info:"Acc Clone 8XX-1XXKC demo 04"},
        {username:"DEMO_CLONE_05",password:"clone_demo_005",level:40,rarity:"Hiếm",info:"Acc Clone 8XX-1XXKC demo 05"},
        {username:"DEMO_CLONE_06",password:"clone_demo_006",level:45,rarity:"Hiếm",info:"Acc Clone 8XX-1XXKC demo 06"},
        {username:"DEMO_CLONE_07",password:"clone_demo_007",level:50,rarity:"Siêu hiếm",info:"Acc Clone 8XX-1XXKC demo 07"},
        {username:"DEMO_CLONE_08",password:"clone_demo_008",level:55,rarity:"Siêu hiếm",info:"Acc Clone 8XX-1XXKC demo 08"},
        {username:"DEMO_CLONE_09",password:"clone_demo_009",level:60,rarity:"Siêu hiếm",info:"Acc Clone 8XX-1XXKC demo 09"},
        {username:"DEMO_CLONE_10",password:"clone_demo_010",level:65,rarity:"Cực hiếm",info:"Acc Clone 8XX-1XXKC demo 10"},
        {username:"DEMO_CLONE_11",password:"clone_demo_011",level:70,rarity:"Cực hiếm",info:"Acc Clone 8XX-1XXKC demo 11"},
        {username:"DEMO_CLONE_12",password:"clone_demo_012",level:75,rarity:"Cực hiếm",info:"Acc Clone 8XX-1XXKC demo 12"}
    ],
    acc3: []
};


// ==================================================
// TÚI 5K - 28 ACC MẪU
// ==================================================

const bag5kLevels = [
    12,18,25,31,40,14,16,19,21,23,26,28,30,32,
    34,36,38,40,42,44,46,48,50,52,54,56,58,60
];

const bag5kRarities = [
    "Thường","Hiếm","Hiếm","Siêu hiếm","Cực hiếm","Thường","Thường",
    "Hiếm","Hiếm","Hiếm","Hiếm","Siêu hiếm","Siêu hiếm","Siêu hiếm",
    "Siêu hiếm","Cực hiếm","Cực hiếm","Cực hiếm","Cực hiếm","Cực hiếm",
    "Cực hiếm","Cực hiếm","Huyền thoại","Huyền thoại","Huyền thoại",
    "Huyền thoại","Cực hiếm","Cực hiếm"
];

const bag5kInfo = [
    "nhân vật cơ bản","có một số vật phẩm","nhiều trang phục","nhiều vật phẩm",
    "acc mẫu đặc biệt","tài khoản mẫu","tài khoản mẫu","có vật phẩm",
    "có vật phẩm","tài khoản mẫu","nhiều vật phẩm","tài khoản mẫu",
    "nhiều trang phục","tài khoản mẫu","nhiều vật phẩm","tài khoản mẫu",
    "nhiều trang phục","nhiều vật phẩm","nhiều vật phẩm","nhiều vật phẩm",
    "nhiều vật phẩm","tài khoản mẫu","tài khoản mẫu đặc biệt","nhiều vật phẩm",
    "tài khoản mẫu đặc biệt","nhiều trang phục","tài khoản mẫu",
    "tài khoản mẫu đặc biệt"
];

for (let i = 0; i < 28; i++) {
    const n = String(i + 1).padStart(2, "0");

    const pass = [
        "demo123","demo456","demo789","demo999","demo000"
    ][i] || "demo" + String(i + 1).padStart(3, "0");

    stock.bag5k.push({
        username: "PTG_DEMO_5K_" + n,
        password: pass,
        level: bag5kLevels[i],
        rarity: bag5kRarities[i],
        info: "Acc demo 5K - " + bag5kInfo[i]
    });
}


// ==================================================
// ACC REG QUA GAME - 48 ACC MẪU
// ==================================================

const regRarities = [
    ...Array(10).fill("Thường"),
    ...Array(14).fill("Hiếm"),
    ...Array(12).fill("Siêu hiếm"),
    ...Array(10).fill("Cực hiếm"),
    ...Array(2).fill("Huyền thoại")
];

for (let i = 1; i <= 48; i++) {
    const n = String(i).padStart(2, "0");

    stock.acc3.push({
        username: "DEMO_REG_" + n,
        password: "reg_demo_" + String(i).padStart(3, "0"),
        level: i + 9,
        rarity: regRarities[i - 1],
        info: "Acc Reg Qua Game demo " + n
    });
}


// ==================================================
// LƯỢT BÁN DEMO
// ==================================================

const demoSold = {
    bag5k:7,
    tanbinh:3,
    premium:2,
    legendary:0,
    lucky:0,
    acc1:5,
    acc2:0,
    acc3:22
};


// ==================================================
// GIÁ SẢN PHẨM
// ==================================================

const validPrices = {
    bag5k:5000,
    tanbinh:20000,
    premium:50000,
    legendary:100000,
    lucky:500000,
    acc1:40000,
    acc2:15000,
    acc3:5000,
    // Key Hack Play Together
    keyhack_1d:15000,
    keyhack_7d:80000,
    keyhack_30d:150000,
    keyhack_1y:300000,
    // Máy Ảo Gen Play
    mayao_1d:17000,
    mayao_7d:100000,
    mayao_30d:170000,
    mayao_1y:340000,
    // Dịch vụ TikTok Buff Follow (giá per 1000 follow)
    tiktok_follow_tay:25000,
    tiktok_follow_viet:27000,
    tiktok_follow_trung:39000,
    // TikTok buff tim video (giá cho mỗi 1.000 tim)
    tiktok_like_446:1273,
    tiktok_like_643:15001,
    tiktok_like_330:9991,
    tiktok_like_mr810_sv3:7951,
    tiktok_like_ad653:13998,
    tiktok_like_681sv91:7951,
    tiktok_like_782:55652,
    tiktok_like_796:9000,
    tiktok_like_6797:10460,
    tiktok_like_799:16484,
    tiktok_like_832:9488,
    // Play Together: giá gói thỏi vàng và giá mỗi kim cương (15đ = 0,015K)
    ptg_gold_54:40000,
    ptg_gold_132:60000,
    ptg_gold_164:80000,
    ptg_diamond:50,
    ptg_diamond_100:5000,
    ptg_diamond_1000:20000,
    ptg_diamond_10000:50000,
    ff_diamond_1000:50000,
    ff_diamond_5000:150000,
    ff_diamond_1m:300000,
    ff_acc_1:300000,
    ff_acc_2:250000,
    ff_acc_3:670000,
    ff_acc_4:1100000,
    lq_quanhuy_50k:50000, lq_quanhuy_100k:100000, lq_quanhuy_200k:200000,
    lq_quanhuy_500k:500000, lq_quanhuy_1m:1000000, lq_quanhuy_2m:2000000,
    ptg_heart_5k:10000, ptg_heart_10k:30000, ptg_heart_50k:55000, ptg_heart_100k:90000, ptg_heart_200k:200000, ptg_heart_500k:300000, ptg_heart_1m:450000,
    ptg_star_10k:30000, ptg_star_50k:60000, ptg_star_100k:80000, ptg_star_500k:250000, ptg_star_1m:450000
};

// Sản phẩm KEY (sinh on-demand, không giới hạn kho)
const KEY_PRODUCTS = new Set([
    "keyhack_1d", "keyhack_7d", "keyhack_30d", "keyhack_1y",
    "mayao_1d", "mayao_7d", "mayao_30d", "mayao_1y"
]);

// Sản phẩm DỊCH VỤ (nhập link + số lượng, tự tính tiền)
const SERVICE_PRODUCTS = new Set([
    "tiktok_follow_tay", "tiktok_follow_viet", "tiktok_follow_trung",
    "tiktok_like_446", "tiktok_like_643", "tiktok_like_330",
    "tiktok_like_mr810_sv3", "tiktok_like_ad653", "tiktok_like_681sv91",
    "tiktok_like_782", "tiktok_like_796", "tiktok_like_6797",
    "tiktok_like_799", "tiktok_like_832",
    "ptg_gold_54", "ptg_gold_132", "ptg_gold_164", "ptg_diamond", "ptg_diamond_100", "ptg_diamond_1000", "ptg_diamond_10000",
    "ff_diamond_1000", "ff_diamond_5000", "ff_diamond_1m", "ff_acc_1", "ff_acc_2", "ff_acc_3", "ff_acc_4",
    "lq_quanhuy_50k", "lq_quanhuy_100k", "lq_quanhuy_200k", "lq_quanhuy_500k", "lq_quanhuy_1m", "lq_quanhuy_2m",
    "ptg_heart_5k", "ptg_heart_10k", "ptg_heart_50k", "ptg_heart_100k", "ptg_heart_200k", "ptg_heart_500k", "ptg_heart_1m",
    "ptg_star_10k", "ptg_star_50k", "ptg_star_100k", "ptg_star_500k", "ptg_star_1m"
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
    mayao_1y: "Máy Ảo Gen Play 1 năm",
    tiktok_follow_tay: "TikTok Buff Follow Tây",
    tiktok_follow_viet: "TikTok Buff Follow Việt",
    tiktok_follow_trung: "TikTok Buff Follow Trung",
    tiktok_like_446: "446 - TikTok tăng thả tim Live Stream",
    tiktok_like_643: "643 - Like TikTok Việt chất lượng khá",
    tiktok_like_330: "330 - Tăng tim Việt",
    tiktok_like_mr810_sv3: "Mr810-Sv3 - Tym Kwal Đa Quốc Gia",
    tiktok_like_ad653: "Ad653 - Tăng TYM TikTok Việt siêu nhanh",
    tiktok_like_681sv91: "681Sv91 - Tym TikTok Giá Rẻ [NEW]",
    tiktok_like_782: "782 - Tăng tim Tây, tỉ lệ tụt thấp",
    tiktok_like_796: "+796 - Tăng tim Việt",
    tiktok_like_6797: "6797 - Tăng tim Tây 1K-10K/ngày",
    tiktok_like_799: "799 - Tăng tim Tây 1K-10K/ngày lên nhanh",
    tiktok_like_832: "832 - Tăng tim video TikTok",
    ptg_gold_54: "Play Together - 54 thỏi vàng",
    ptg_gold_132: "Play Together - 132 thỏi vàng",
    ptg_gold_164: "Play Together - 164 thỏi vàng",
    ptg_diamond: "Play Together - Kim cương tự chọn",
    ptg_diamond_100: "Play Together - 100 kim cương",
    ptg_diamond_1000: "Play Together - 1.000 kim cương",
    ptg_diamond_10000: "Play Together - 10.000 kim cương",
    ff_diamond_1000: "Free Fire - 1.000 kim cương",
    ff_diamond_5000: "Free Fire - 5.000 kim cương",
    ff_diamond_1m: "Free Fire - 1.000.000 kim cương",
    ff_acc_1: "Acc Free Fire 1",
    ff_acc_2: "Acc Free Fire 2",
    ff_acc_3: "Acc Free Fire 3",
    ff_acc_4: "Acc Free Fire 4",
    lq_quanhuy_50k: "Liên Quân - 1.602 Quân Huy",
    lq_quanhuy_100k: "Liên Quân - 2.804 Quân Huy",
    lq_quanhuy_200k: "Liên Quân - 4.808 Quân Huy",
    lq_quanhuy_500k: "Liên Quân - 10.020 Quân Huy",
    lq_quanhuy_1m: "Liên Quân - 20.900 Quân Huy",
    lq_quanhuy_2m: "Liên Quân - 41.800 Quân Huy",
    ptg_heart_5k:"Play Together - Buff 5K tim", ptg_heart_10k:"Play Together - Buff 10K tim", ptg_heart_50k:"Play Together - Buff 50K tim", ptg_heart_100k:"Play Together - Buff 100K tim", ptg_heart_200k:"Play Together - Buff 200K tim", ptg_heart_500k:"Play Together - Buff 500K tim", ptg_heart_1m:"Play Together - Buff 1 triệu tim",
    ptg_star_10k:"Play Together - Buff 10K sao", ptg_star_50k:"Play Together - Buff 50K sao", ptg_star_100k:"Play Together - Buff 100K sao", ptg_star_500k:"Play Together - Buff 500K sao", ptg_star_1m:"Play Together - Buff 1 triệu sao"
};

// Thời hạn gói hiển thị trên biên nhận.
const KEY_DURATIONS = {
    keyhack_1d: "1 ngày",
    keyhack_7d: "7 ngày",
    keyhack_30d: "30 ngày",
    keyhack_1y: "1 năm",
    mayao_1d: "1 ngày",
    mayao_7d: "7 ngày",
    mayao_30d: "30 ngày",
    mayao_1y: "1 năm"
};

// Sinh mã đơn hàng dạng key. Mã này chỉ là mã do shop tạo;
// muốn kích hoạt thật cần tích hợp hệ thống cấp key của nhà cung cấp.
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

    console.log("Supabase connected; demo stock checked.");
}
// ==================================================
// ĐĂNG NHẬP GMAIL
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
// MUA SẢN PHẨM - HỖ TRỢ ACC / KEY / DỊCH VỤ
// ==================================================

app.post("/api/buy", async (req, res) => {
    const uid = String(req.body.uid || "").trim();
    const product = String(req.body.product || "").trim();
    const price = Number(req.body.price);
    const isKey = KEY_PRODUCTS.has(product);
    const isService = SERVICE_PRODUCTS.has(product);

    if (
        !Object.prototype.hasOwnProperty.call(validPrices, product) ||
        validPrices[product] !== price
    ) {
        return res.json({
            success: false,
            message: "Sản phẩm không hợp lệ."
        });
    }

    let quantity;
    let link = null;
    let gameId = null;
    let totalPrice;

    if (isService) {
        quantity = Math.floor(Number(req.body.quantity || 0));
        const isGameTopup = product.startsWith("ptg_") || product.startsWith("ff_diamond_") || product.startsWith("lq_quanhuy_");
        const isDiamond = product === "ptg_diamond";
        const isFfAccount = product.startsWith("ff_acc_");
        const isLikeService = product.startsWith("tiktok_like_");

        if (isGameTopup) {
            gameId = String(req.body.gameId || "").trim();
            const gameName = product.startsWith("ff_") ? "ID Free Fire" : product.startsWith("lq_") ? "ID Liên Quân" : "UID Play Together";
            if (!gameId || gameId.length > 80) {
                return res.json({ success:false, message:`Vui lòng nhập ${gameName} hợp lệ.` });
            }
            if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > (isDiamond ? 10000000 : 100)) {
                return res.json({ success:false, message:"Số lượng không hợp lệ." });
            }
            totalPrice = isDiamond ? quantity * price : price * quantity;
        } else if (isFfAccount) {
            if (!Number.isSafeInteger(quantity) || quantity !== 1) {
                return res.json({ success:false, message:"Mỗi đơn chỉ chọn một tài khoản Free Fire." });
            }
            totalPrice = price;
        } else {
            link = String(req.body.link || "").trim();
            const invalidQuantity = isLikeService
                ? (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000000)
                : (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 1000000);
            if (invalidQuantity) {
                return res.json({ success:false, message:"Số lượng phải là số nguyên dương trong giới hạn cho phép." });
            }
            if (!link || !/^https?:\/\//i.test(link)) {
                return res.json({ success:false, message:"Link không hợp lệ. Phải bắt đầu bằng http:// hoặc https://" });
            }
            // Buff tính theo đơn giá mỗi 1.000 lượt; cho phép số lượng tùy chọn.
            totalPrice = Math.round(quantity * price / 1000);
        }
    } else {
        // Acc / Key: quantity = số gói
        quantity = Math.floor(Number(req.body.quantity || 1));

        if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
            return res.json({
                success: false,
                message: "Số lượng phải từ 1 đến 100."
            });
        }

        totalPrice = price * quantity;
    }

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

        if (isService) {
            // Tạo order dịch vụ
            items = [{
                service: true,
                product: product,
                label: productLabels[product],
                link: link,
                gameId: gameId,
                quantity: quantity,
                unitPrice: price,
                totalPrice: totalPrice
            }];
        } else if (isKey) {
            for (let i = 0; i < quantity; i++) {
                items.push({
                    key: createKey(product),
                    product: product,
                    label: productLabels[product],
                    duration: KEY_DURATIONS[product] || "Không xác định"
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
            [uid, product, totalPrice, JSON.stringify({ quantity, items, link, gameId })]
        );

        await client.query("COMMIT");

        const response = {
            success: true,
            product: product,
            label: productLabels[product],
            type: isService ? "service" : (isKey ? "key" : "account"),
            quantity: quantity,
            unitPrice: price,
            totalPrice: totalPrice,
            items: items,
            balance: newBalance,
            history: {
                product: product,
                price: totalPrice,
                account: { quantity, items, link, gameId },
                time: historyResult.rows[0].created_at
            }
        };

        if (isService) {
            response.link = link;
            response.gameId = gameId;
        }

        if (!isKey && !isService && quantity === 1) {
            response.account = items[0];
        }

        res.json(response);

        const delivered = items.map(x => x.username).filter(Boolean);
        notifyAdmin([
            "🛒 ĐƠN MỚI",
            "Email: " + userResult.rows[0].gmail + " (" + uid + ")",
            "Mua: " + (productLabels[product] || product) + " x" + quantity + ", " + vnd(totalPrice),
            gameId && "ID game: " + gameId,
            link && "Link: " + link,
            delivered.length && "Acc đã giao: " + delivered.join(", "),
            "Số dư còn: " + vnd(newBalance)
        ]);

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
            stockCount[product] = (KEY_PRODUCTS.has(product) || SERVICE_PRODUCTS.has(product)) ? -1 : 0;
        }

        for (const row of result.rows) {
            if (!KEY_PRODUCTS.has(row.product) && !SERVICE_PRODUCTS.has(row.product)) {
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
            demoSold: soldCount,
            prices: validPrices,
            labels: productLabels,
            keyProducts: Array.from(KEY_PRODUCTS),
            serviceProducts: Array.from(SERVICE_PRODUCTS)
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
// ADMIN
// ==================================================

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN;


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


app.post("/api/admin/add-money", checkAdmin, async (req, res) => {
    try {
        const uid = String(req.body.uid || "").trim();
        const amount = Number(req.body.amount);

        if (
            !Number.isSafeInteger(amount) ||
            amount === 0 ||
            Math.abs(amount) > 100000000
        ) {
            return res.json({
                success: false,
                message: "Số tiền không hợp lệ."
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET balance = balance + $1
             WHERE uid = $2 AND balance + $1 >= 0
             RETURNING balance`,
            [amount, uid]
        );

        if (result.rowCount === 0) {
            return res.json({
                success: false,
                message: "Không tìm thấy UID, hoặc số dư không đủ để trừ."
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
// VÒNG QUAY MAY MẮN
// ==================================================
wheel.register(app, pool, checkAdmin);


// TRANG ADMIN + TRANG CHỦ
// ==================================================

app.get("/admin", (req, res) => {
    res.sendFile(__dirname + "/public/admin.html");
});

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});


// ==================================================
// START SERVER
// ==================================================

initDatabase()
    .then(() => wheel.init(pool))
    .then(() => {
        app.listen(PORT, "0.0.0.0", () => {
            console.log(`PT BAG SHOP running on port ${PORT}`);
        });
    })
    .catch(error => {
        console.error("DATABASE START ERROR:", error);
        process.exit(1);
    });
