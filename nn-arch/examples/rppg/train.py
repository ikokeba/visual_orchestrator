# train.py —— 時空間マップ（3×7×T）→ 脈波（T）の小さな CNN を、合成データで学習して重みを JSON に書く
# 使い方：node dump.mjs 2000 data/train 1000; node dump.mjs 300 data/test 900000; python3 train.py data weights.json [rgb|g]
# g を付けると緑だけ（1ch）の入力で学習する
import sys, json, numpy as np, torch, torch.nn as nn
torch.manual_seed(0); np.random.seed(0)
D, OUT = sys.argv[1], sys.argv[2]; CH = sys.argv[3] if len(sys.argv) > 3 else "rgb"; CIN = 1 if CH == "g" else 3; R, n = 7, 600
def load(p, N=None):
    X = np.fromfile(p + "_X.bin", np.float32); N = X.size // (3 * R * n)
    return X.reshape(N, 3, R, n), np.fromfile(p + "_Y.bin", np.float32).reshape(N, n), np.fromfile(p + "_M.bin", np.float32).reshape(N, 4)
Xtr, Ytr, _ = load(D + "/train"); Xte, Yte, Mte = load(D + "/test")
if CIN == 1: Xtr, Xte = Xtr[:, 1:2].copy(), Xte[:, 1:2].copy()   # 緑だけ
class Net(nn.Module):
    def __init__(s, c=16):
        super().__init__()
        s.l1 = nn.Conv2d(CIN, c, (1, 7), padding=(0, 3))            # ROI ごとに時間の特徴
        s.l2 = nn.Conv2d(c, c, (1, 7), padding=(0, 3))
        s.l3 = nn.Conv2d(c, c, (R, 1))                            # 7 つの ROI をまとめる
        s.l4 = nn.Conv2d(c, c, (1, 7), padding=(0, 6), dilation=(1, 2))
        s.l5 = nn.Conv2d(c, 1, (1, 1))
    def forward(s, x):
        r = torch.relu
        return s.l5(r(s.l4(r(s.l3(r(s.l2(r(s.l1(x))))))))).squeeze(1).squeeze(1)
def negp(a, b):
    a = a - a.mean(-1, keepdim=True); b = b - b.mean(-1, keepdim=True)
    return 1 - ((a * b).sum(-1) / (a.norm(dim=-1) * b.norm(dim=-1) + 1e-8)).mean()
net = Net(); opt = torch.optim.Adam(net.parameters(), 3e-3); T = 256
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, 6000)
Xt, Yt = torch.tensor(Xtr), torch.tensor(Ytr)
for it in range(6000):
    idx = torch.randint(0, len(Xt), (48,)); s = torch.randint(0, n - T, (48,))
    xb = torch.stack([Xt[i, :, :, k:k + T] for i, k in zip(idx, s)]); yb = torch.stack([Yt[i, k:k + T] for i, k in zip(idx, s)])
    if np.random.rand() < .5: xb = xb[:, :, torch.randperm(R)]   # ROI の並びに頼りすぎないよう、半分は並びを入れ替える
    loss = negp(net(xb), yb); opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    if it % 1000 == 0: print(it, float(loss), flush=True)
# 評価（20 秒の全体で）
with torch.no_grad(): P = net(torch.tensor(Xte)).numpy()
def zs(y): return (y - y.mean(-1, keepdims=True)) / (y.std(-1, keepdims=True) + 1e-8)
def hr(y):
    f = np.arange(40, 180.5, .5) / 60; t = np.arange(n) / 30; E = np.exp(-2j * np.pi * f[:, None] * t[None]); return (np.abs(zs(y) @ E.T) ** 2).argmax(-1) * .5 + 40
g = -Xte[:, 1 if CIN == 3 else 0].mean(1)
res = {}
for name, y in [("net", P), ("green", g)]:
    r = (zs(y) * zs(Yte)).mean(-1); e = np.abs(hr(y) - hr(Yte))
    res[name] = dict(r_median=float(np.median(r)), hr_mae=float(e.mean()), hr_within5=float((e <= 5).mean()))
    for lo, hi, lab in [(0, .34, "low"), (.34, .67, "mid"), (.67, 1.01, "high")]:
        m = (Mte[:, 1] >= lo) & (Mte[:, 1] < hi); res[name]["mae_motion_" + lab] = float(e[m].mean())
print(json.dumps(res, indent=1))
W = []
for L, kw in [(net.l1, dict(padW=3)), (net.l2, dict(padW=3)), (net.l3, {}), (net.l4, dict(padW=6, dil=2)), (net.l5, {})]:
    w = L.weight.detach().numpy(); co, ci, kh, kwid = w.shape
    W.append(dict(cout=co, cin=ci, kh=kh, kw=kwid, **kw, w=[round(float(v), 5) for v in w.ravel()], b=[round(float(v), 5) for v in L.bias.detach().numpy()]))
json.dump(dict(cin=CIN, layers=W, eval=res, train=dict(clips=len(Xtr), seconds=20, window=T, steps=6000, test_clips=len(Xte))), open(OUT, "w"))
print("params", sum(p.numel() for p in net.parameters()))
