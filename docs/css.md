# CSS の決まり

## 基本原則

- スタイルは SCSS で書き、コンポーネントとページのスタイルは CSS Modules の `.module.scss` にする
- ネスト構文で書く。`.box .title` のように親とつないで1行にしない。5階層までにする。`&` で始まるものは数えない
- インラインスタイルは使わない。再生位置のバーの幅やユーザーが選んだ色のように、動かすまで値が決まらないものだけ `style` で渡してよい
- 動的なスタイルは `utils/functions/cx.ts` の `cx()` でクラスを切り替える
- 画面の幅は `max-width` を書かず、`layout/Main` の `size` で決める。`s` は380px、`m` は1020px、`l` は1280px

## グローバルな CSS

- `styles/` に置くのは、`reset.scss`・`style.scss`・`index.scss`・`scrollbar.scss` と、mixin の `mixin/tiptap.scss` だけ
- `reset.scss` は初期の見た目をそろえるだけにし、足さない。全体に効かせる指定は `index.scss` に書く
- スクロールバーの見た目は `scrollbar.scss` の1か所だけに書く。出し方は `useScrollbar` が受け持つ。隠すだけの `scrollbar-width: none` と `&::-webkit-scrollbar { display: none }` は部品に書いてよい
- ブログの本文は `tiptap.article` にまとめる。`TextEditor`・`BlogArticle` が使う
- チャットの本文は `tiptap.chat` にまとめる。`ChatEditor`・`MessageItem`・メッセージの削除モーダルが使う
  - 文字の大きさ・行の高さ・色・段落の間と、URL・メンション・AI の返答の箱の見た目は `tiptap.chat` に置く
  - 使う側には、入力欄の高さやスクロールのような、その場所だけの見た目だけを書く
- 引用・コード・リンクの色は `tiptap.tiptap` に置き、ブログとチャットでそろえる
- `widgets/`・`pages/` では、グローバルなクラスと mixin を使ってよい

## parts の SCSS は単体で完結させる

`parts/` の `.module.scss` は、グローバルな CSS・共有の mixin・共有の変数に依存しない。

- `@use 'styles/...'`・`@import 'styles/...'` を書かない
- `:global(.foo)` を使わない
- `className="text_sub"` のようなグローバルなクラスを前提にしない
- 色や大きさは `rgb(...)`・`px` で直接書く
- `@use 'sass:math'` のような組み込みと、`Input/mixin.scss` のように同じ `parts/` の中の mixin はよい

## 命名規則

- ファイル名は `ComponentName.module.scss`

## プロパティ記述順序

分類の順は `stylelint.config.mjs` に書いてある。分類のコメントは書かない。

- 表にないプロパティは、近い役目のものと同じ分類に入れる

## 値の記述

- 単位は `px` を基本にする
- `padding`・`margin`・`gap` は4の倍数を基本にし、合わなければ偶数にする: `padding: 8px 12px`
- `font-size` は奇数を使ってよい: `font-size: 13px`
- 色は `rgb()` で書く。`transparent` はよい
- 色の値は1桁目を 0 か 5 にする: `rgb(230, 235, 245)`
- `disabled` などは、`cursor` を変えず背景の色などで表す。`cursor: not-allowed` を足さない
- アイコンのふだんの灰は `rgb(150, 150, 150)`、ホバーは `rgb(100, 100, 100)` と背景 `rgb(240, 240, 240)`。行の中のアイコンは `rgb(130, 135, 145)` からホバーで青 `rgb(40, 100, 200)`。ボタンは `parts/Button/mixin.scss` の `icon_colors` を使う
- 黒い背景のアイコンは、白 `rgb(255, 255, 255)`（`dark`）。ミニプレイヤーだけ、隣のアイコンに合わせて `rgb(220, 220, 220)` からホバーで白（`dark_gray`）
- トグルのオフは `rgb(150, 150, 150)`、オンは `rgb(10, 110, 250)`、無効のオンは `rgb(150, 200, 255)`。選んでいる枠は `rgb(40, 130, 250)`
- ナビ・メニュー・項目のアイコンのホバーは青 `rgb(0, 100, 255)`、背景は `rgb(235, 245, 255)`
- 暗い面（動画プレイヤー・ミニプレイヤーなど）のアイコンのホバーの背景は青 `rgba(0, 105, 255, 0.6)`、押したときは `rgba(0, 105, 255, 0.8)`
- アイコンのボタンのホバーの枠は、`32px` 四方・角丸 `4px`。丸ボタンだけが丸い
- 例外: ヘッダーの通知のゴミ箱のホバーは、背景 `rgb(255, 215, 170)`。色はゴミ箱の赤 `rgb(200, 30, 45)`
- メニューの項目（面いっぱいの行）のホバーの背景は、薄い青 `rgba(0, 105, 255, 0.4)`、押したときは `rgba(0, 105, 255, 0.6)`。メニューを開いたとき、最初の項目に色を付けない（`data-highlighted` ではなく `:focus-visible` で、キーボードのときだけ付ける）
- `z-index` は0〜100の10刻みにする。100が一番上で、サイドメニュー・LightBox・Toast・scrollbar の thumb など、ほかに被ってはいけないものだけが使う。ヘッダー・サイドバーの値は変えず、上に出てしまう側を下げる
- 同じプロパティを持つ複数のセレクタは、カンマ区切りでまとめる

## 詳細度

- 上書きが要るときはセレクタを重ねる: `.empty.empty`
- CSS Modules の読み込み順に頼らず、汎用のコンポーネントの側に上書き用のクラスを用意する

## レスポンシブ

- メディアクエリは、コンポーネントの SCSS ファイルの中に書く
- デスクトップを基本にし、`max-width` で狭い画面向けに上書きする: `@media screen and (max-width: 760px)`

## スタイルガイドの数

`docs/styleguide.html` の回数は、`frontend/src` の `**/*.scss` を数える。

- 余白: `padding*`・`margin*`・`gap` の宣言の中の px を、1 つずつ数える
- 角丸: `border-radius` の値ごとに数える。`6px 6px 0 0` のような上だけ丸い形は別に数える
- transition: 宣言ごとに、含まれる秒数を 1 回数える
- font-size・`@media` の `max-width`・`box-shadow`・`z-index`: 値ごとに数える
- ホバーの色: `&:hover` の直下の `background`・`color`・`border-color` を値ごとに数える。入れ子の中は、手で足す。表は、色の系統（灰・白・黒、青、紫、赤・ピンク、橙・黄、緑・青緑）ごとに、明るい順。新しい値は、同じ系統の明るさの位置に入れる
