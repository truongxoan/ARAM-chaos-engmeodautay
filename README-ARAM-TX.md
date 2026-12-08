# ARAM TX — phân tích bundle & bản nâng cấp local

## Kiến trúc game gốc (đã giải mã)
- Loader `mr/ki/wz/282629762b3d2e.js`: tải 22 shard, `_unseal` (RC4-like + SHA-256 MAC, khóa suy từ `_BH/_MA/_MB`), kiểm tra SHA-256 bundle, inflate deflate-raw, JSON bundle 4.528.841 byte: `v` VFS 1.910 mục, `c` CSS, `h` HTML, `a` app config, `s` 39 classic script, `m` 54 module, `o` thứ tự module, `w` World, `u` audio, `k` kit Yasuo/Yone/Zed.
- Script giải mã: `../unpacked/unpack.py` (chạy lại được, SHA khớp). Kết quả ở `../unpacked/` (bundle.json/css/html, app.js, modules/, scripts/, deob/ bản webcrack của file chính). Không commit thư mục unpacked.
- Game: Three.js r160 (esm.sh), World ở `window.World`, Bots ở `window.Bots`, `Game/Data/Room/Online/HUD` là lexical global của classic script. Player state `Game.st`, stats `Game.s`, cast `World.cast(key, aim)`, order `World.issueOrder(point, target)`, đạn `World.projectiles` (team/vx/vy/range/target), bot `Bots.list` với `bot.D` độ khó (intro→insane), `GamePolicy.settings.defaultBotDifficulty`.
- Tướng chơi được gốc = `Object.keys(APP.championModules)` = Yasuo/Yone/Zed (kit 3D + asset thật: yasuo 491 file, yone 180, zed 94 trong VFS). Rules/HUD cho LeeSin/Ashe/Soraka/Leblanc/MasterYi có trong code nhưng asset/kit của chúng không có trong bản này (modSkins trỏ tới file 404 — đã fix bằng fallback Data Dragon trong overlay).
- `World.cast` có generic fallback: kit trả false thì game tự dùng dữ liệu chiêu thật (DDragon) để gây sát thương theo hình Q/W/E/R. Đây là đường thêm tướng mới.
- Phím gốc: Q/W/E/R chiêu, D/F bổ trợ, A attack-move, S đứng yên, P shop, Ctrl+Q/W/E/R nâng chiêu. Game đã có fullscreen + `navigator.keyboard.lock()`.

## Đã làm (lớp overlay, không repack bundle mã hoá)
- `index.html`: tên ARAM TX, loading dùng `aram-tx/loading.jpg`, icon mới, nạp `aram-tx/overlay.js` trước loader.
- `manifest.webmanifest`: ARAM TX + icon 192/512.
- `aram-tx/overlay.js`: menu Insert (tự né đạn địch theo trajectory thật, tự combo Q/W/E/R theo cd/rank/máu địch, tự đánh theo tầm/tốc đánh, bot khó hơn mặc định, nút fullscreen+Keyboard Lock cho Ctrl+W, cài phím lưu localStorage và dịch phím sang mã game, danh sách tướng thêm, gallery toàn bộ tướng Liên Minh từ Data Dragon), tiêm championModules, fix ảnh mod-skin 404, guard projectile/fx NaN, beforeunload khi đang trận.
- `aram-tx/kit.js`: kit generic cho 23 tướng thêm (Ahri, Akali, Ashe, Caitlyn, Darius, Ezreal, Garen, Jinx, Katarina, LeeSin, Leblanc, Lux, MasterYi, MissFortune, Morgana, Soraka, Teemo, Thresh, Vayne, Veigar, Volibear, Warwick, XinZhao): billboard ảnh loading thật của tướng + vòng đội + bóng, đánh thường thật (đạn nếu tầm xa), chiêu bot generic, thinkBot bổ sung. Player cast dùng generic fallback của World.
- Ảnh: `aram-tx/loading.jpg` (1280px), `logo.png`, `icon-512/192/120.png` tối ưu từ ảnh đã tạo.

## Test local
```
cd ~/workspace/aram-chaos/work
python3 -m http.server 8765
# mở http://127.0.0.1:8765/
```
`work/el|f9|g7|i0|mr|qv|ur|x0` là symlink sang `../meta/` (partial clone, mới có 22 shard + loader) nên game đầy đủ asset chỉ chạy khi các thư mục này là repo thật (trên GitHub Pages của fork thì đủ). Local đã verify: syntax overlay/kit, manifest JSON, HTTP 200 cho index/manifest/overlay/kit/loading/icon/loader/shard, và harness jsdom giả lập Game/World/Bots: menu Insert hiện, championModules 3→26, auto né ra order vuông góc, auto combo cast Q, auto đánh gọi autoAttack, bot D bị nâng, keybind Key1→KeyQ, Ctrl+W (khi phím tới được trang) nâng chiêu W. Chưa verify được trận thật trong trình duyệt headless (máy không có Chromium; asset VFS chưa tải đủ local).

## Giới hạn thật
- Ctrl+W ở tab thường: trình duyệt giữ, web không chặn được. Chỉ fullscreen + Keyboard Lock mới bắt được (đã làm nút + tự lock khi fullscreen; khi bắt được thì nâng chiêu W).
- Tất cả tướng Liên Minh chơi được với model/chiêu gốc: không thể trong phạm vi này — mỗi tướng gốc cần kit 3D/animation/asset riêng (Yasuo 491 file). Đã thêm 23 tướng chơi được dạng generic + gallery đủ tướng; không khẳng định 170+ tướng đều chơi được.
- Tướng thêm không có animation 3D gốc, dùng billboard ảnh thật; chiêu là generic theo dữ liệu chiêu, không phải cơ chế riêng từng tướng.
- Hiệu ứng lỗi: chỉ fix được lỗi xác định từ code (ảnh mod-skin 404, projectile/fx NaN). Chưa chạy trận thật để bắt lỗi hiệu ứng runtime khác.
- Auto né chỉ né đạn skillshot có vx/vy; đạn khóa mục tiêu và chiêu tức thời không né bằng cách này.

## File parent cần đẩy lên fork (đúng các file này)
- `index.html` (thay)
- `manifest.webmanifest` (thay)
- `aram-tx/overlay.js` (mới)
- `aram-tx/kit.js` (mới)
- `aram-tx/loading.jpg`, `aram-tx/logo.png`, `aram-tx/icon-512.png`, `aram-tx/icon-192.png`, `aram-tx/icon-120.png` (mới)
Không đẩy symlink `el/f9/g7/i0/mr/qv/ur/x0`, không đẩy `unpacked/`, không đẩy README này trừ khi muốn.

v20 deploy retry
