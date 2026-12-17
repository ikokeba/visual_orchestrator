# 撮影用の試しのスライド（段階6 S3〜S6）

main には入れない作業用の置き場。

```bash
W=$PWD/scratch/shots
bash visual-orchestrator/kit/corefig/examples/k1/build.sh $W/k1w
cd visual-orchestrator
for f in s3_link s5_graph s5_graph2 s6_k1 t; do
  python kit/slides/make.py $W/$f.slides.md --out $W/out/$f/$f.html --no-brief
done
```

各 out/<名前>/ に slide-NN.png と editor.png ができる。
