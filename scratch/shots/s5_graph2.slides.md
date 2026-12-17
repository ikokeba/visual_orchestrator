---
title: 試し 2
style: 常体
---

# 試し 2

---

## 多い

<!-- pattern: graph -->

- N0 → N1 → N2 → N3 → N4 → N5 → N6 → N7
- N0 → N4
- N2 → N7

---

## 広い

<!-- pattern: graph -->
<!-- dir: TB -->

- 根 → 子A
- 根 → 子B
- 根 → 子C
- 根 → 子D
- 根 → 子E
- 子A → 孫
- 子E → 孫

---

## mermaid 2

<!-- pattern: graph -->

```mermaid
graph LR
  A[入力]-->B[検証] & C[変換]
  B---D[保存]
  C<-->D
  D --o E[通知]
```
