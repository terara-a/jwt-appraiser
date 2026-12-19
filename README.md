# JWT鑑定士 ─ 灯ノ浦の十四日間

[ゲームを遊ぶ](https://terara-a.github.io/jwt-appraiser/)

港の審査官として14日間、42人の通行証を調べます。発行者と kid から公開鍵を選び、署名や宛先、有効期限を確認してください。通すか差し戻すかで、会話や新聞、国の行方が変わります。

教材用の JWT はブラウザ内で生成します。進行状況はブラウザに自動保存され、同じ端末の同じブラウザで続きから遊べます。

## 審査官の勲章

結末にたどり着くと勲章が手に入ります。ホームで勲章を選ぶと、獲得済みの結末を読み返したり、未獲得のヒントを開いたりできます。

初回クリア後は8日目からも始められます。前半は全員を規則どおりに審査した状態で、成績は後半の21人分です。初日から遊び直しても、同じブラウザの勲章は残ります。ブラウザのサイトデータを削除すると勤務記録と勲章も消えます。

## 開発

Node.js 24 で以下を実行し、http://localhost:8080/ を開きます。

```sh
npm ci --ignore-scripts
npm run test:pages
npm run build:pages
python3 -m http.server 8080 --directory dist
```

## GitHub Pages

初回に Settings → Pages → Build and deployment → Source で GitHub Actions を選びます。
PR ではテストとビルドを実行します。main への push または main を指定した手動実行で、OGP 画像を含む dist を公開します。
