"""材质打包：python3 tools/materials.py <源图目录> [材质名...]
源图目录里每套三张：名_diff.jpg（颜色）、名_nor.jpg（法线，OpenGL）、名_arm.jpg（R=AO G=粗糙度 B=金属度）。
想换图：改下面 RECIPE 里的源名，或把同名文件替换掉，再跑一遍。代码不用动。
产出：
  village/matidx.js              平铺倍数和平均色，进村前就要
  village/matlib.js              网页用，base64，进村后才读。颜色一张；法线 XY＋粗糙度并一张（石灰的 B 通道是剥落遮罩）
  unity/Village/Textures/*       材质_颜色 / 材质_法线（OpenGL） / 材质_遮罩（R=AO G=粗糙度 B=剥落或 0 A 不用）
  unity/Village/Textures/材质清单.json
"""
import sys, io, json, base64, os
import numpy as np
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); SRC = sys.argv[1]; ONLY = sys.argv[2:]
N = 2048; rng = np.random.default_rng(7)
lin = lambda a: np.power(np.clip(a, 0, 1), 2.2); srgb = lambda a: np.power(np.clip(a, 0, 1), 1 / 2.2)
def load(n, k):
    a = np.asarray(Image.open(f'{SRC}/{n}_{k}.jpg').convert('RGB').resize((N, N), Image.LANCZOS), np.float32) / 255
    return lin(a) if k == 'diff' else a * 2 - 1 if k == 'nor' else a
lum = lambda c: c @ np.array([.3, .59, .11], np.float32)
def blur(a, s):                                            # 可平铺高斯
    f = np.fft.fftfreq(N); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + np.fft.rfftfreq(N)[None] ** 2)).astype(np.float32)
    if a.ndim == 3: return np.stack([blur(a[..., i], s) for i in range(a.shape[2])], -1)
    return np.fft.irfft2(np.fft.rfft2(a) * g, (N, N)).astype(np.float32)
def noise(px, py=None, seed=0, oct=4):                     # 可平铺分形噪声，px/py 是最大一层的波长（像素）
    r = np.random.default_rng(seed).normal(size=(N, N)).astype(np.float32); R = np.fft.rfft2(r); fy = np.fft.fftfreq(N)[:, None] * (py or px); fx = np.fft.rfftfreq(N)[None] * px
    d = np.sqrt(fx ** 2 + fy ** 2); w = np.where((d > .4) & (d < 2 ** oct), 1 / np.maximum(d, .4) ** 1.7, 0); a = np.fft.irfft2(R * w, (N, N)); a = (a - a.mean()) / a.std(); return a.astype(np.float32)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mixv = lambda a, b, t: a + (b - a) * (t[..., None] if a.ndim == 3 and t.ndim == 2 else t)
def nor_of(h, k):                                          # 高度（像素）推法线，OpenGL：绿朝上
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * .5 * k; return np.stack([-dx, -dy, np.ones_like(h)], -1)
def nadd(a, b, k=1):                                       # 两张法线相叠
    r = np.stack([a[..., 0] / np.maximum(a[..., 2], .2) + k * b[..., 0] / np.maximum(b[..., 2], .2), a[..., 1] / np.maximum(a[..., 2], .2) + k * b[..., 1] / np.maximum(b[..., 2], .2), np.ones((N, N), np.float32)], -1); return r / np.linalg.norm(r, axis=-1, keepdims=True)
def grade(c, target, chroma=.4, gain=1., flat=0, top=9):           # 压到原版的平均色：亮度起伏保留，彩度只留一部分
    if flat: c = c / blur(lum(c), flat)[..., None] * lum(c).mean()
    L = lum(c); m = L.mean(); t = lin(np.array(target, np.float32) / 255) * np.array([.975, 1, 1.03], np.float32); hue = c / np.maximum(L[..., None], 1e-4); hue = 1 + (hue / hue.reshape(-1, 3).mean(0) - 1) * chroma
    k = np.power(L / m, gain); k = np.where(k > top * .6, top * .6 + (1 - np.exp(-(k - top * .6) / (top * .4))) * top * .4, k); k /= k.mean(); r = k[..., None] * t * hue; return r * lum(t) / lum(r).mean()

def earth():
    c, n, a = load('clay_block_wall', 'diff'), load('clay_block_wall', 'nor'), load('clay_block_wall', 'arm'); m, mn, ma = load('brown_mud_dry', 'diff'), load('brown_mud_dry', 'nor'), load('brown_mud_dry', 'arm')
    y = np.arange(N, dtype=np.float32)[:, None] / N; wob = noise(700, 260, 3, 5) * .008 + noise(90, 40, 4, 4) * .0025; t = (1 - y + wob) * 5 % 5; i = np.floor(t).astype(int) % 5; f = t - np.floor(t)   # 五版，一版 0.4 米
    tone = np.array([.9, 1.08, .96, 1.13, .93], np.float32)[i]; brk = sm(-.7, .3, noise(260, 120, 5, 4)); d = np.minimum(f, 1 - f); seam = (1 - sm(.004, .035, d)) * brk
    sub = np.abs((t * 4 + noise(300, 100, 9, 4) * .12) % 1 - .5) * 2; fine = 1 - (1 - sm(0, .12, sub)) * .16 * sm(-.3, .8, noise(240, 100, 10, 3))   # 一版里还有四道浅夯窝层
    peb = np.clip(sm(.55, .05, f) * .65 + sm(.3, 1.4, noise(180, 90, 6, 4)) * .4, 0, .85)                      # 石子沉在每一版的下半截
    md = m / blur(lum(m), 60)[..., None] * lum(m).mean(); cc = c / lum(c).mean(); mm = md / lum(m).mean(); col = mixv(cc, mm, peb) * (tone * fine * (1 - .52 * seam))[..., None]
    run = sm(.7, 1.9, noise(150, 1500, 8, 4)); col = col * (1 - .3 * run)[..., None]
    h = -9 * seam + 1.6 * noise(300, 80, 12, 4); nn = nadd(nadd(n, mn, .0) * 1, mn * np.array([1, 1, 1], np.float32), 0); nn = nadd(mixv(n * np.array([1.3, 1.3, 1]), mn, peb), nor_of(blur(h, 1.5), .55))
    return grade(col, (111, 101, 85), .45, 1.15), nn, np.clip(mixv(a[..., 0], ma[..., 0], peb) * (1 - .55 * seam), 0, 1), np.clip(mixv(a[..., 1], ma[..., 1], peb) * .3 + .66, 0, 1), None

def floor():                                               # 屋里的地：踩实的三合土，几道干裂，浮土积在低处，走得多的地方磨出暗光
    c, n, a = load('clay_block_wall', 'diff'), load('clay_block_wall', 'nor'), load('clay_block_wall', 'arm'); m, mn = load('brown_mud_dry', 'diff'), load('brown_mud_dry', 'nor'); c, n, a = c.transpose(1, 0, 2), n.transpose(1, 0, 2)[..., [1, 0, 2]] * np.array([-1, -1, 1], np.float32), a.transpose(1, 0, 2)
    cc = c / blur(lum(c), 220)[..., None]; mm = m / blur(lum(m), 60)[..., None]; g = sm(.2, 1.5, noise(420, 420, 81, 5)); wear = sm(-.4, 1.1, noise(900, 900, 82, 4)); col = mixv(cc, mm * .95, g * .5) * (1 + .13 * noise(700, 700, 83, 5) - .1 * wear + .12 * g)[..., None]
    nn = nadd(mixv(n * np.array([.55, .55, 1], np.float32), mn * np.array([.6, .6, 1], np.float32), g * .6), nor_of(5 * noise(520, 520, 84, 3), .5)); return grade(col, (84, 78, 68), .4, .8, 0, 2.2), nn, np.clip(a[..., 0], .5, 1), np.clip(.9 - .22 * wear + .08 * g, 0, 1), None

def plaster():                                             # 石灰面；B 通道给剥落的先后（越大越先掉），露出的夯土由着色器取 earth
    c, n, a = load('worn_mossy_plasterwall', 'diff'), load('worn_mossy_plasterwall', 'nor'), load('worn_mossy_plasterwall', 'arm'); p = load('worn_plaster_wall', 'diff')
    warm = p[..., 0] / np.maximum(p[..., 2], .01); q = sm(np.percentile(warm, 50), np.percentile(warm, 93), blur(warm, 4)); x = np.arange(N) / N; q *= (1 - sm(.62, .645, x) * sm(.76, .735, x))[None]   # 去掉原图里那条竖棱
    big = blur(q, 40); f = big + .06 * q + .13 * noise(760, 700, 21, 6) + .008 * noise(60, 60, 22, 4); f = blur(f.astype(np.float32), 3.5); s = np.sort(f.ravel()[::16]); f = np.interp(f, s, np.linspace(0, 1, len(s))).astype(np.float32)
    g = grade(c, (150, 147, 136), .32, .85, 260); return g, nadd(n, nor_of(blur(noise(200, 120, 23, 5), 2), 1.2)), a[..., 0], np.clip(a[..., 1], .72, 1), f

def cells(nx, ny, seed, jit=.8, warp=.02, brick=0):        # 可平铺的石块：返回到石缝的距离（以块高为 1）、每块两个随机数、块内坐标
    g = np.random.default_rng(seed); jx, jy, r1, r2 = (g.random((ny, nx)).astype(np.float32) for _ in range(4)); y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; asp = ny / nx
    x = x + warp * noise(260, 260, seed + 1, 2); y = y + warp * .7 * noise(260, 260, seed + 2, 2); u, v = x * nx, y * ny; iu, iv = np.floor(u).astype(int), np.floor(v).astype(int); P = []
    for b in range(-2, 3):
        for a in range(-2, 3):
            q, r = iu + a, iv + b; k = (r % ny, q % nx); dx = (q + .5 + (jx[k] - .5) * jit + (brick * .5 * (r % 2)) - u) * asp; dy = r + .5 + (jy[k] - .5) * jit - v; P.append((dx, dy, r1[k], r2[k]))
    D = np.stack([p[0] ** 2 + p[1] ** 2 for p in P]); m = D.argmin(0); T = lambda i: np.take_along_axis(np.stack([p[i] for p in P]), m[None], 0)[0]; mx, my, a1, a2 = (T(i) for i in range(4)); e = np.full((N, N), 9, np.float32)
    for dx, dy, *_ in P:
        ex, ey = dx - mx, dy - my; l = np.sqrt(ex * ex + ey * ey); d = np.where(l > 1e-3, ((mx + dx) * ex + (my + dy) * ey) * .5 / np.maximum(l, 1e-3), 9); e = np.where(d < e + .06, np.where(e - d > .06, d, np.minimum(e, d) - .015 * np.clip(1 - np.abs(e - d) / .06, 0, 1)), e)      # 转角收圆一点
    return e.astype(np.float32), a1, a2, mx, my

def stonework(nx, ny, seed, gap, bulge, jc, target, sg, gain):       # 石面颗粒取自实拍崖岩，每块从不同地方取；块形、石缝由脚本排
    e, a1, a2, mx, my = cells(nx, ny, seed, .78, .012, 1); c, n, a = load('rock_face_04', 'diff'), load('rock_face_04', 'nor'), load('rock_face_04', 'arm'); L = lum(c); L = np.clip(L / blur(L, 60), .45, 1.7); y, x = np.mgrid[0:N, 0:N]; ox, oy = (a1 * 9973).astype(int), (a2 * 7919).astype(int); I = ((y + oy) % N, (x + ox) % N); L, n = L[I], n[I]
    w = gap * np.clip(1 + .3 * noise(260, 260, seed + 5, 2), .4, 1.9); top = sm(w * .55, w * 1.5, e); dome = np.clip(e / .5, 0, 1) ** .55; tone = .74 + .5 * a1; wear = 1 + .12 * noise(260, 260, seed + 6, 3); hue = np.stack([1 + .1 * (a2 - .5), np.ones_like(a2), 1 - .16 * (a2 - .5)], -1)
    face = (tone * wear * L ** gain * (.8 + .28 * dome))[..., None] * hue; jo = jc * (1 + .5 * noise(22, 22, seed + 7, 4))[..., None] * np.array([1.04, 1, .86], np.float32); col = mixv(jo, face, top).clip(.03, 3)
    h = bulge * dome * top + 7 * top + (a2 - .5) * mx * 10 * top + 2.2 * noise(26, 26, seed + 8, 3) * (1 - top); nn = nadd(n * np.stack([sg * top, sg * top, np.ones_like(top)], -1), nor_of(blur(h.astype(np.float32), 2.2), .85))
    return grade(col, target, 1, 1.0), nn, np.clip(.3 + .7 * sm(0, w * 3.2, e), 0, 1), np.clip(.74 + .2 * (1 - top) + .1 * (a[..., 1] - .5), 0, 1), None

def rubble(seed, wide=2.6):                                # 干砌毛石的排法：大致成层，每层里大石、叠两块、叠三块混着来，缝里塞小石。返回到石边的距离（米）、石号随机数、块内坐标
    g = np.random.default_rng(seed); y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N * wide; x = x + .012 * noise(170, 170, seed + 1, 2) + .003 * noise(30, 30, seed + 2, 2); y = y + .012 * noise(170, 170, seed + 3, 2) + .003 * noise(30, 30, seed + 4, 2)
    H = g.uniform(.34, .52, 6); H *= wide / H.sum(); Y = np.concatenate([[0], np.cumsum(H)]); W1 = [.03 * noise(520, 520, seed + 10 + k, 2)[0] for k in range(6)]; W1.append(W1[0]); gap = lambda: .0008 if g.random() < .28 else g.uniform(.002, .012)
    GB = [gap() for _ in range(6)]; GB.append(GB[0]); e = np.full((N, N), -1, np.float32); ids = np.zeros((4, N, N), np.float32); off = np.zeros((2, N, N), np.float32); ch = []
    def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
    for wrap in (0, wide, -wide):
        st = g.bit_generator.state if wrap == 0 else st0
        if wrap == 0: st0 = st
        g.bit_generator.state = st0; ch = []; sp = lambda a, b: slice(max(0, int(a / wide * N)), max(0, min(N, int(b / wide * N) + 1)))
        for b in range(6):
            ys = sp(Y[b] - wrap - .2, Y[b + 1] - wrap + .2); w = []
            while sum(w) < wide - .2: w.append(g.uniform(.24, .52))
            w = np.array(w) * wide / sum(w); X = np.cumsum(np.concatenate([[g.uniform(0, .3)], w])); n = len(w); sl = g.uniform(-.28, .28, n); GX = [gap() for _ in range(n)]; ym = (Y[b] + Y[b + 1]) / 2
            for c in range(n):
                kind = g.random(); f1, f2 = g.uniform(.38, .62), g.uniform(-.16, .16); cuts = [0, 1] if kind < .4 and w[c] > .33 else [0, f1, 1] if kind < .86 else [0, .33 + f2 * .4, .68 + f2 * .3, 1]; GC = [gap() for _ in cuts]; tl = g.uniform(-.14, .14)
                if g.random() < .7: ch.append((X[c], Y[b + 1] if g.random() < .5 else Y[b] + (Y[b + 1] - Y[b]) * f1, g.uniform(.042, .075), g.uniform(.028, .048), g.uniform(-.6, .6)))
                rs = g.random((len(cuts), 4))
                for px in (0, -wide, wide):
                    S = (ys, sp(X[c] - px - .2, X[c + 1] - px + .2))
                    if S[0].start >= S[0].stop or S[1].start >= S[1].stop: continue
                    xx = x[S] + px; yy = y[S] + wrap; t0, t1 = Y[b] + W1[b][S[1]], Y[b + 1] + W1[b + 1][S[1]]; dT, dB = yy - t0 - GB[b], t1 - yy - GB[b + 1]; L = xx - (X[c] + sl[c] * (yy - ym)) - GX[c]; R = X[c + 1] + sl[(c + 1) % n] * (yy - ym) - xx - GX[(c + 1) % n]; m0 = (L + GX[c] >= 0) & (R + GX[(c + 1) % n] > 0) & (yy >= t0) & (yy < t1)
                    if not m0.any(): continue
                    cm = (X[c] + X[c + 1]) / 2; q = lambda t: t0 + (t1 - t0) * t + tl * (xx - cm)
                    for k in range(len(cuts) - 1):
                        a = dT if k == 0 else yy - q(cuts[k]) - GC[k]; z = dB if k == len(cuts) - 2 else q(cuts[k + 1]) - yy - GC[k + 1]; m = m0 & (True if k == 0 else yy >= q(cuts[k])) & (True if k == len(cuts) - 2 else yy < q(cuts[k + 1]))
                        d = smin(smin(L, R, .045), smin(a, z, .045), .05); e[S][m] = d[m]; ids[(slice(None),) + S][:, m] = rs[k][:, None]; off[0][S][m] = (xx - cm)[m]; off[1][S][m] = (yy - ym)[m]
    for cx, cy, ra, rb, an in ch:                          # 塞缝的小石
        dx = (x - cx + wide * 1.5) % wide - wide / 2; dy = (y - cy + wide * 1.5) % wide - wide / 2; u = dx * np.cos(an) + dy * np.sin(an); v = dy * np.cos(an) - dx * np.sin(an); d = (1 - (np.abs(u / ra) ** 2.6 + np.abs(v / rb) ** 2.6) ** (1 / 2.6)) * rb; r = g.random(4); np.minimum(e, -d - .004, out=e, where=d > -.03); m = d > 0; e[m] = d[m]; ids[:, m] = r[:, None]; off[0][m] = dx[m]; off[1][m] = dy[m]
    return e, ids, off

def stone():                                               # 毛石墙：2.6 米宽。石面颗粒取自实拍崖岩，每块取自不同地方
    e, (a1, a2, a3, a4), (mx, my) = rubble(231); c, n, a = load('rock_face_04', 'diff'), load('rock_face_04', 'nor'), load('rock_face_04', 'arm'); L0 = lum(c); L = np.clip(L0 / blur(L0, 110), .4, 1.42); y, x = np.mgrid[0:N, 0:N]; I = ((y + (a2 * 7919).astype(int)) % N, (x + (a1 * 9973).astype(int)) % N); L, n = L[I], n[I]
    top = sm(-.0015, .0045, e); dome = np.clip(e / .075, 0, 1) ** .5; tone = .66 + .62 * a3 + (a4 - .5) * .5 * np.clip(my / .2, -1, 1) * .5; warm = (a1 * 7.3 % 1)[..., None]; hue = mixv(np.array([.93, 1, 1.09], np.float32) * np.ones((N, N, 3), np.float32), np.broadcast_to(np.array([1.12, 1, .8], np.float32), (N, N, 3)), warm[..., 0]); blot = 1 + .13 * noise(300, 300, 238, 4)
    face = (tone * blot * L * (.86 + .18 * dome))[..., None] * hue; jo = (.33 + .1 * noise(24, 24, 239, 4)).clip(.14, .6)[..., None] * np.array([1.06, 1, .84], np.float32); col = mixv(jo, face, top).clip(.05, 3)
    h = 11 * dome * top + 5 * top + ((a2 - .5) * mx + (a4 - .5) * my) * 60 * top + 2.4 * noise(24, 24, 240, 3) * (1 - top); nn = nadd(n * np.stack([1.05 * top, 1.05 * top, np.ones_like(top)], -1), nor_of(blur(h.astype(np.float32), 2.4), .85))
    return grade(col, (108, 106, 98), .85, 1.0), nn, np.clip(.45 + .55 * sm(-.004, .014, e), 0, 1), np.clip(.74 + .18 * (1 - top) + .12 * (a[..., 1] - .5), 0, 1), None

def cobble(): return stonework(15, 15, 141, .1, 20, .3, (92, 91, 85), .5, .5)         # 河卵石：2.4 米宽，每颗约 16 厘米

def pave():                                                # 整块青石的石面：从石板路照片里取石心，拼成没有缝的一张（村里的石板是一块块几何，缝不能画在图上）
    c, n, a = load('grey_stone_path', 'diff'), load('grey_stone_path', 'nor'), load('grey_stone_path', 'arm'); C = np.zeros((N, N, 3), np.float32); M = np.zeros((N, N, 3), np.float32); A = np.zeros((N, N, 2), np.float32); W = np.zeros((N, N), np.float32); W2 = W.copy()
    seeds = [(995, 535), (936, 960), (234, 1500), (1053, 1770)]; hp = c / blur(lum(c), 90)[..., None] * lum(c).mean(); P = 300
    yy, xx = np.mgrid[-P // 2:P // 2, -P // 2:P // 2].astype(np.float32); wm = np.clip(1 - np.hypot(xx, yy) / (P / 2), 0, 1) ** 1.5
    for j in range(256):
        cx, cy = seeds[rng.integers(0, 4)]; cx += rng.integers(-40, 40); cy += rng.integers(-24, 24); u, v = j % 16 * 128 + rng.integers(-40, 40), j // 16 * 128 + rng.integers(-40, 40); sl = np.ix_((np.arange(P) + cy - P // 2) % N, (np.arange(P) + cx - P // 2) % N); q = rng.integers(0, 2); ds = np.ix_((np.arange(P) + v) % N, (np.arange(P) + u) % N)
        pc, pn, pa = hp[sl], n[sl], a[sl][..., :2]
        if q: pc, pa, pn = pc[::-1, ::-1], pa[::-1, ::-1], pn[::-1, ::-1] * np.array([-1, -1, 1], np.float32)
        C[ds] += pc * wm[..., None]; M[ds] += pn * wm[..., None]; A[ds] += pa * wm[..., None]; W[ds] += wm; W2[ds] += wm ** 2
    k = np.sqrt(W2); W = np.maximum(W, 1e-3); av = lambda X: X / W[..., None]; C = av(C); mu = C.reshape(-1, 3).mean(0); C = mu + (C - mu) * (W / k)[..., None] * .8; C = np.maximum(C, mu * .12); M = av(M); M[..., :2] *= (W / k)[..., None] * .8; M /= np.linalg.norm(M, axis=-1, keepdims=True); A = av(A)
    xs = np.arange(N)[None] / N; ys = np.arange(N)[:, None] / N; ch = np.sin((xs * 34 + ys * 22 + .25 * noise(500, 500, 41, 3)) * 2 * np.pi); ch = np.clip(ch, .2, 1) * sm(-.4, 1.0, noise(330, 330, 42, 3)); und = noise(420, 420, 43, 4)      # 錾痕：斜着一道道，磨掉一半；石面高低差
    C *= (1 + .1 * und - .1 * ch)[..., None]; M = nadd(M * np.array([1.2, 1.2, 1], np.float32), nor_of(4.5 * und - 1.6 * blur(ch.astype(np.float32), 2), .8)); return grade(C, (107, 109, 106), .3, 1.25), M, np.clip(A[..., 0], .6, 1), np.clip(.62 - .07 * und + .1 * ch, .35, .9), None

def wood():
    c, n, a = load('old_planks_02', 'diff'), load('old_planks_02', 'nor'), load('old_planks_02', 'arm'); p = lum(c).mean(0); p = p / np.convolve(np.r_[p[-60:], p, p[:60]], np.ones(121) / 121, 'same')[60:-60]; g = []
    for x in (15, 108, 217, 318, 417, 517, 612): x = int(x / 700 * N); w = np.arange(x - 34, x + 34) % N; g.append(int(w[np.argmin(p[w])]))
    g = np.sort(np.array(g)); print('板缝', g); src = np.interp(np.arange(N), np.arange(8) * N / 7, np.r_[g, g[0] + N]); i0 = np.floor(src).astype(int); f = (src - i0)[None, :, None].astype(np.float32); R = lambda A: A[:, i0 % N] * (1 - f) + A[:, (i0 + 1) % N] * f; c, n, a = R(c), R(n), R(a)     # 七块板拉到等宽，好让细长木件各取一块
    i = (np.arange(N) * 7 // N); e = np.abs((np.arange(N) * 7 / N) % 1 - .5) * 2; gap = np.repeat(sm(.955, .985, e.astype(np.float32))[None], N, 0); tone = np.array([.84, 1.1, .97, 1.2, .9, 1.04, .94], np.float32)[i][None, :, None]
    gr = noise(26, 900, 51, 4); ck = sm(1.75, 2.1, noise(20, 1300, 52, 3)) * sm(0, 1, noise(400, 700, 53, 2)); c = c / blur(lum(c), 300)[..., None] * tone * (1 + .1 * gr - .5 * ck)[..., None] * (1 - .8 * gap)[..., None]      # 干裂：顺纹细黑缝
    h = 1.1 * gr - 5 * ck - 9 * gap; return grade(c, (85, 78, 68), .4, 1.2), nadd(n * np.array([1.4, 1.4, 1], np.float32), nor_of(blur(h.astype(np.float32), 1.2), .7)), np.clip(a[..., 0] * (1 - .6 * gap - .3 * ck), 0, 1), np.clip(a[..., 1] * .4 + .5, 0, 1), None

def tile():                                                # 小青瓦：瓦形全由代码画，照片只借苔斑和颗粒，不带欧式瓦形
    c = load('grey_roof_tiles', 'diff'); r = load('rock_face_04', 'diff'); g = lum(r) / blur(lum(r), 14); st = blur(c, 34); moss = st[..., 0] / np.maximum(st[..., 2], .01); moss = (moss - moss.mean()) / moss.std(); dirt = lum(st) / lum(st).mean()
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; v = 1 - y; X = x * 16; ci = np.floor(X).astype(int) % 16; fx = X - np.floor(X); arc = 1 - (fx * 2 - 1) ** 2; H = np.random.default_rng(61); T = lambda lo, hi: H.uniform(lo, hi, (18, 16)).astype(np.float32)
    off = T(-.12, .12)[0][ci]; q = v * 18 + off + .16 * arc + .012 * noise(60, 60, 62, 3); ri = np.floor(q).astype(int) % 18; f = q - np.floor(q); tone, tl, chip = T(.72, 1.22)[ri, ci], T(-.35, .35)[ri, ci], T(0, 1)[ri, ci]; ck = (chip > .86) * sm(.012, .0, np.abs(fx - .3 - .4 * (chip * 53 % 1) + .03 * noise(120, 120, 63, 3))) * (f > .25)
    edge = sm(.90, .985, f); sh = sm(0, .16, f); side = sm(0, .07, np.minimum(fx, 1 - fx)); col = tone * (.42 + .58 * sh) * (.5 + .5 * side) * (1 + .22 * edge) * (.75 + .25 * g) * (.55 + .45 * dirt) * (1 - .6 * ck); mo = sm(.5, 1.7, moss + .8 * noise(170, 170, 64, 4) - .8 * f + .4)
    C = np.repeat(col[..., None], 3, 2) * np.array([1, 1.02, 1.03], np.float32); C = mixv(C, np.array([.62, .7, .46], np.float32) * (.45 + .7 * g)[..., None], mo * .62); h = 16 * f * (1 + tl * (fx - .5)) + 7 * arc + 1.2 * (g - 1) * 3 + 3 * mo * g - 4 * ck
    return grade(C, (66, 69, 68), .8, 1.1), nor_of(blur(h, 1.1), .5) / np.linalg.norm(nor_of(blur(h, 1.1), .5), axis=-1, keepdims=True), np.clip((.35 + .65 * sh) * (.6 + .4 * side), 0, 1), np.clip(.66 + .2 * mo - .08 * tone + .06 * g, .4, 1), None

def plain(src, target, ch=.4, gain=1., nk=1., flat=0, r0=.3, r1=.65, top=9):
    def f():
        c, n, a = (load(src, k) for k in ('diff', 'nor', 'arm')); return grade(c, target, ch, gain, flat, top), nadd(n * np.array([nk, nk, 1], np.float32), nor_of(np.zeros((N, N), np.float32), 1)), a[..., 0], np.clip(a[..., 1] * r0 + r1, 0, 1), None
    return f

def brick():                                               # 青砖：八块一皮、二十皮高，和原来的排法一致；棱角磕掉、灰缝内收、每块深浅不一
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; r = np.random.default_rng(91); w = noise(700, 500, 91, 3) * .0012; Y = (1 - y + w) * 20; ri = np.floor(Y).astype(int) % 20; fy = Y - np.floor(Y); off = r.uniform(0, .12, 20).astype(np.float32); X = x * 8 + (ri % 2) * .5 + off[ri] + w * 5; ci = np.floor(X).astype(int) % 8; fx = X - np.floor(X)
    T = lambda a, b: r.uniform(a, b, (20, 8)).astype(np.float32)[ri, ci]; e = np.minimum(np.minimum(fx, 1 - fx) * .375, np.minimum(fy, 1 - fy) * .15) / .15 + .035 * noise(90, 90, 92, 5) + .03 * noise(24, 24, 93, 4); face = sm(.07, .17, e); chip = sm(1.6, 2.2, noise(110, 80, 94, 4)); face2 = face * (1 - .75 * chip)
    g = noise(14, 14, 95, 3); pit = sm(1.7, 2.4, noise(18, 18, 96, 3)); salt = sm(.9, 2.0, noise(420, 260, 97, 5)); run = sm(.6, 1.8, noise(160, 1500, 98, 4)); c = T(.68, 1.3) * (1 + .07 * g + .1 * noise(200, 120, 99, 4)) * (1 - .35 * pit) * (1 + .3 * salt) * (1 - .3 * run); mor = .62 * (1 + .12 * noise(16, 16, 100, 3)); c = c * face + mor * (1 - face); c *= 1 - .3 * chip * face
    C = np.stack([c * (1 + .05 * T(-1, 1)), c, c * (1 - .04 * T(-1, 1))], -1); h = 10 * face2 + 1.6 * g * face + .9 * noise(20, 20, 101, 3) * (1 - face) - 4 * pit * face + 4 * T(-1, 1) * (fy - .5) * face; n = nor_of(blur(h.astype(np.float32), 1.2), .55); return grade(C, (104, 104, 100), .8, 1), n / np.linalg.norm(n, axis=-1, keepdims=True), np.clip(.45 + .55 * face2, 0, 1), np.clip(.86 + .05 * g - .06 * face, 0, 1), None

def cloth():                                               # 旧布：粗纱平纹，起毛、有折痕和水渍
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N; j = noise(120, 120, 111, 3) * .12; a, b = np.sin((x * 128 + j) * 2 * np.pi), np.sin((y * 128 + j) * 2 * np.pi); ov = np.sign(np.sin((x * 64) * 2 * np.pi) * np.sin((y * 64) * 2 * np.pi)); wv = np.where(ov > 0, a ** 2, b ** 2).astype(np.float32); fold = noise(700, 240, 112, 4); st = sm(.7, 1.6, noise(500, 500, 113, 5)); c = (.72 + .28 * wv) * (1 + .1 * noise(30, 30, 114, 3) + .06 * fold) * (1 - .28 * st)
    n = nor_of(blur(3 * wv + 22 * fold, 1), .5); return np.stack([c, c, c * (1 - .08 * st)], -1) * .5, n / np.linalg.norm(n, axis=-1, keepdims=True), .6 + .4 * wv, np.full((N, N), .92, np.float32), None

def film():                                                # 喜宴的红塑料膜：起皱、有积水印，光滑
    f = noise(420, 300, 121, 5); r = np.abs(noise(300, 220, 122, 4)); h = 12 * f + 14 * np.exp(-r * 7); n = nor_of(blur(h.astype(np.float32), 2), .6); st = sm(.5, 1.6, noise(380, 380, 123, 5)); t = np.array([.075, .012, .010], np.float32); c = t * (1 + .18 * f - .3 * st)[..., None]; return c, n / np.linalg.norm(n, axis=-1, keepdims=True), np.clip(.9 + .1 * f, .6, 1), np.clip(.3 + .25 * st, .2, .7), None

def crag():                                                # 崖：照片只管岩面，横向岩层、断口由脚本加，不然远看是一团
    c, n, a = load('rock_face_04', 'diff'), load('rock_face_04', 'nor'), load('rock_face_04', 'arm'); y = np.arange(N, dtype=np.float32)[:, None] / N; w = noise(900, 500, 71, 5) * .022 + noise(130, 90, 72, 4) * .006; t = (1 - y + w) % 1; BD = np.array([0, .11, .19, .37, .46, .6, .83, 1], np.float32); i = np.clip(np.searchsorted(BD, t, 'right') - 1, 0, 6); d = np.minimum(t - BD[i], BD[i + 1] - t)
    brk = sm(-.9, .2, noise(420, 160, 73, 4)); cr = (1 - sm(.0015, .013, d)) * brk; tone = np.array([.86, 1.1, .97, 1.18, .88, 1.05, .93], np.float32)[i]; f = (t - BD[i]) / (BD[i + 1] - BD[i]); vj = sm(1.55, 2.0, noise(60, 420, 74, 4)); run = sm(.6, 1.8, noise(170, 1500, 75, 4))
    c = c * (tone * (.86 + .28 * f) * (1 - .72 * cr) * (1 - .5 * vj) * (1 - .3 * run))[..., None]; h = -26 * cr + 14 * f - 9 * vj + 5 * noise(500, 260, 76, 4); return grade(c, (108, 104, 94), .35, .85, 0, 2.4), nadd(n * np.array([1.2, 1.2, 1], np.float32), nor_of(blur(h.astype(np.float32), 3), .8)), np.clip(a[..., 0] * (1 - .5 * cr), 0, 1), np.clip(a[..., 1] * .3 + .65, 0, 1), None

# 名: (中文名, 做法, 网页边长, 横向平铺, 竖向平铺, 一张贴图宽几米, 源, 说明)。平铺是在模型现有 UV 上再乘的倍数
RECIPE = {
    'earth': ('夯土', earth, 1024, 1.5, 1.5, 2.0, ['clay_block_wall', 'brown_mud_dry'], '横缝、夯层色差由脚本画'),
    'plaster': ('石灰墙', plaster, 1024, 1.5, 1.5, 2.0, ['worn_mossy_plasterwall', 'worn_plaster_wall'], '遮罩 B 是剥落先后，越大越先掉；掉了露夯土'),
    'stone': ('块石墙', stone, 1024, .85, .85, 2.6, ['rock_face_04'], '大小石混砌、塞缝小石由脚本排，石面颗粒取自照片'),
    'pave': ('青石板', pave, 1024, .95, .95, 1.8, ['grey_stone_path'], '取石心重拼，錾痕由脚本画'),
    'wood': ('老木板', wood, 1024, 1, 1.3, 2.1, ['old_planks_02'], '七块板拉成等宽，裂缝由脚本画'),
    'tile': ('小青瓦', tile, 1024, 1, 1, 3.7, ['grey_roof_tiles', 'rock_face_04'], '瓦形由脚本画，照片只借苔斑和颗粒'),
    'brick': ('青砖、土坯', brick, 1024, 1, 1, 3.0, [], '全由脚本画，没有合适的实拍'),
    'cobble': ('卵石', cobble, 1024, .73, .73, 2.4, ['rock_face_04'], '石子由脚本排，颗粒取自照片'),
    'crag': ('崖岩', crag, 1024, 1, 1, 4.2, ['rock_face_04'], ''),
    'gravel': ('机耕路碎石土', plain('brown_mud_dry', (95, 84, 65), .55, .95, 1.2, 200, top=2.2), 1024, 1.6, 1.6, 1.55, ['brown_mud_dry'], ''),
    'field': ('草坡、收过的田', plain('grass_path_3', (94, 85, 62), .7, 1.0, 1.2, 260, top=2.4), 512, 2, 2, 1.5, ['grass_path_3'], ''),
    'ground': ('林地、泥', plain('mud_forest', (66, 61, 47), .5, .6, 1.0, 260, top=2.2), 512, 1.28, 1.28, 2.35, ['mud_forest'], ''),
    'floor': ('屋内夯土地', floor, 1024, 1, 1, 2.2, ['clay_block_wall', 'brown_mud_dry'], '踩实的三合土；网页里屋内朝上的石板面自动换成它，按世界坐标铺'),
    'bark': ('树皮、原木', plain('japanese_camphor_bark', (83, 77, 67), .4, 1.3, 1.4), 512, 1, .6, 1.7, ['japanese_camphor_bark'], ''),
    'cloth': ('旧布', cloth, 0, 1, 1, 1.0, [], '灰度，颜色由材质的 Base Color 给；全由脚本画'),
    'film': ('红塑料膜', film, 0, 1, 1, 1.5, [], '喜宴桌布；全由脚本画'),
    'rust': ('锈铁', plain('rusty_metal_04', (70, 62, 55), .7, 1.0, 1.2), 0, 1, 1, 2.0, ['rusty_metal_04'], '模型里还没有单独的铁件材质，留给本机替换铁栅、锁扣时用'),
}
def enc(a, size, fmt, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((size, size), Image.LANCZOS); b = io.BytesIO()
    im.save(b, 'WEBP', quality=q, method=6) if fmt == 'webp' else im.save(b, 'JPEG', quality=q, subsampling=0 if fmt == 'j444' else 2, optimize=True); return b.getvalue()
def main():
    TD = f'{ROOT}/unity/Village/Textures'; os.makedirs(TD, exist_ok=True); cache = os.environ.get('MATCACHE', '/tmp/matcache'); os.makedirs(cache, exist_ok=True); src = json.load(open(f'{SRC}/来源.json')); man, lib = [], {}
    for k, (cn, fn, sz, ku, kv, wide, ss, note) in RECIPE.items():
        cf = f'{cache}/{k}.json'
        if not ONLY or k in ONLY or not os.path.exists(cf):
            c, n, ao, ro, x = fn(); n = n / np.linalg.norm(n, axis=-1, keepdims=True); B = np.zeros((N, N), np.float32) if x is None else x
            c8 = srgb(c * (.72 + .28 * ao)[..., None]); nb = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, ro if x is None else x], -1)
            d = {'k': 1} if not sz else {'c': 'data:image/webp;base64,' + base64.b64encode(enc(c8, sz, 'webp', 80)).decode(), 'n': 'data:image/jpeg;base64,' + base64.b64encode(enc(nb, sz, 'j444', 78)).decode()}
            json.dump(d, open(cf, 'w'))
            if k == 'plaster':                                 # Unity 那份没有着色器混合，直接把剥落露土烤进去；遮罩 B 照给，想做动态混合时用
                ec, en, ea, er, _ = earth(); en = en / np.linalg.norm(en, axis=-1, keepdims=True); kp = sm(.632, .648, x); rim = sm(.59, .63, x) * (1 - kp); c = mixv(c * (1 + .14 * rim)[..., None], ec * (.42 + .58 * sm(.64, .71, x))[..., None], kp); n = nadd(mixv(n, en, kp), nor_of(blur(-9 * kp, 1.6), .9)); ao, ro = mixv(ao, ea, kp), mixv(ro, er, kp)
            for nm, a, f, q in (('颜色', srgb(c), 'jpg', 88), ('法线', n * .5 + .5, 'j444', 88), ('遮罩', np.stack([ao, ro, B], -1), 'j444', 85)): open(f'{TD}/{k}_{nm}.jpg', 'wb').write(enc(a, N, f, q))
            print(k, 'L均', round(float(lum(c).mean()), 3), 'cv', round(float(lum(c).std() / lum(c).mean()), 2), '粗糙', round(float(ro.mean()), 2), {a: len(b) // 1365 for a, b in d.items() if sz}, 'KB', flush=True)
        d = json.load(open(cf))
        if sz:
            I = lambda w: np.asarray(Image.open(io.BytesIO(base64.b64decode(d[w].split(',')[1]))).convert('RGB'), np.float32) / 255; lib[k] = {**d, 'k': [ku, kv], 'a': [round(float(v) * 255) for v in srgb(lin(I('c')).reshape(-1, 3).mean(0))], 'r': round(float(I('n')[..., 2].mean()) * 255)}
        man.append({'name': 'M_' + k, 'label': cn, 'color': f'{k}_颜色.jpg', 'normal': f'{k}_法线.jpg', 'mask': f'{k}_遮罩.jpg', 'tilingU': ku, 'tilingV': kv, 'metres': wide, 'note': note, 'sources': [{'asset': s, 'author': '、'.join(src[s]['作者']), 'url': src[s]['来源'], 'license': src[s]['授权']} for s in ss]})
    open(f'{ROOT}/village/matlib.js', 'w').write('// tools/materials.py 生成，别手改\nwindow.MATIMG = ' + json.dumps({k: {'c': v['c'], 'n': v['n']} for k, v in lib.items()}) + ';\n')
    open(f'{ROOT}/village/matidx.js', 'w').write('// tools/materials.py 生成，别手改：k 平铺倍数，a 平均色，r 平均粗糙度（石灰是剥落遮罩）\nconst MATLIB = ' + json.dumps({k: {'k': v['k'], 'a': v['a'], 'r': v['r']} for k, v in lib.items()}) + ';\n')
    json.dump({'说明': '法线是 OpenGL 约定（绿朝上），Unity 直接可用。遮罩 R=AO G=粗糙度 B=剥落先后（只有石灰墙有）。tiling 乘在模型现有 UV 上。', 'normalConvention': 'OpenGL', 'materials': man}, open(f'{TD}/材质清单.json', 'w'), ensure_ascii=False, indent=1)
    print('matlib', os.path.getsize(f'{ROOT}/village/matlib.js') // 1024, 'KB')
main()
