夏休み999問チャレンジ・試作版

【内容】
・小学2年生：国語5問、算数5問、英語5問
・小学4年生：国語5問、算数5問、英語5問
・自動採点
・解説表示
・間違い記録
・週末の振り返り
・保護者用進捗表示
・記録のバックアップ／復元

【Macでの起動方法】
1. summer_drill_prototype フォルダを開く
2. ターミナルを開く
3. cd と入力し、半角スペースの後にこのフォルダをドラッグ＆ドロップしてEnter
4. 次を入力してEnter
   python3 -m http.server 8000
5. Safariで http://localhost:8000 を開く

【iPadで確認する場合】
MacとiPadを同じWi-Fiに接続し、MacのローカルIPアドレスを確認して、
Safariで http://MacのIPアドレス:8000 を開きます。
例：http://192.168.1.10:8000

※最終版は、NetlifyやGitHub Pagesなどへ公開するとURLだけで使えます。
