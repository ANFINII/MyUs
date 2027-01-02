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
- ブログの本文は `tiptap.article` にまとめる。`TextEditor`・`TextEditor/AiPanel/Compare`・`BlogArticle` が使う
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
- `padding`・`margin`・`gap` は4の倍数にする。小さな線の間だけ `2px` を使ってよい。6px・10px・奇数は使わない: `padding: 8px 12px`
- `font-size` は奇数を使ってよい: `font-size: 13px`
- スマホで画面の下から出る面の角丸は、上の2つの角だけ 12px にする: `border-radius: 12px 12px 0 0`
- 色は `rgb()` で書く。`transparent` はよい
- 色の値は1桁目を 0 か 5 にする: `rgb(230, 235, 245)`
- 白・黒の透けは、使い道ごとの段から選ぶ。0.05 の刻みは使わない
  - 白の線・面: `0.1`・`0.3`・`0.5`
  - 白の字: `0.3`・`0.5`・`0.7`・`0.8`・`0.9`
  - 黒の線・薄い面: `0.1`
  - 黒の幕（暗幕・画像や動画の上のラベル）: `0.3`・`0.6`・`0.8`
  - 影: `0.1`・`0.3`・`0.6`
- 枠の灰は `rgb(240, 240, 240)`・`rgb(230, 230, 230)`・`rgb(220, 220, 220)`・`rgb(200, 200, 200)`、青みの灰は `rgb(230, 235, 245)` から選ぶ
- フォーカス・選択・ドラッグ・ホバーの青い枠は `rgb(40, 130, 250)`
- 文字のリンク・名前・ホバーの青は `rgb(30, 130, 230)`。アイコンのボタンのホバーは `rgb(40, 100, 200)`。詳細の矢印 `Button/Link` の `row_gray`・`blue` のホバーと、丸ボタン `Button/Circle` の `row_gray` のホバーだけ `rgb(40, 130, 250)`
- 3点リーダーなどのメニュー `ActionList` の行のホバーは、背景 `rgb(235, 245, 255)` と文字 `rgb(20, 100, 180)`。選んでいる項目があるメニューは、その色を選択に使い、ホバーは `rgb(240, 240, 240)`
- 投稿のように全体がホバーで色を変える所は、中の画像・カード・追記にその色を入れない。中は白の背景を持たせる。透ける画像も同じ
- 新しい色の値は足さず、既存の値から取る
- メニュー・ボタンの文字は改行させない。幅は `white-space: nowrap` と `width: max-content`・`min-width` で文字に合わせ、固定の `width` にしない。動画の中の広告のスキップだけ、残り秒数と同じ `110px` にする
- `disabled` などは、`cursor` を変えず背景の色などで表す。`cursor: not-allowed` を足さない
- アイコンのボタンの色は、`parts/Button/mixin.scss` の `icon_colors` を使う
- メニューを開いたとき、最初の項目に色を付けない。`data-highlighted` ではなく `:focus-visible` で、キーボードのときだけ付ける
- `z-index` は0〜100の10刻みにする。100が一番上で、サイドメニュー・LightBox・Toast・scrollbar の thumb など、ほかに被ってはいけないものだけが使う。ヘッダー・サイドバーの値は変えず、上に出てしまう側を下げる
- 下のタブを隠す・出すときに一緒に動くものの `transition` は `0.2s` にする: `transition: transform 0.2s`
- 同じプロパティを持つ複数のセレクタは、カンマ区切りでまとめる

## 詳細度

- 上書きが要るときはセレクタを重ねる: `.empty.empty`
- CSS Modules の読み込み順に頼らず、汎用のコンポーネントの側に上書き用のクラスを用意する

## レスポンシブ

- メディアクエリは、コンポーネントの SCSS ファイルの中に書く
- デスクトップを基本にし、`max-width` で狭い画面向けに上書きする: `@media screen and (max-width: 760px)`

## スタイルガイドの数

`docs/styleguide.html` の回数は、`frontend/src` の `**/*.scss` を数える。

- 余白: `padding*`・`margin*`・`gap` の宣言の中の px を、1 つずつ数える。負の値は絶対値で数え、`1px * $value` のような式は数えない。差分で足し引きせず、数え直して表に書く。回数が 0 になった値の行は消す
- 角丸: `border-radius` の値ごとに数える。`6px 6px 0 0` のような上だけ丸い形は別に数える
- transition: 宣言ごとに、含まれる秒数を 1 回数える
- font-size・`@media` の `max-width`・`box-shadow`・`z-index`: 値ごとに数える
- ホバーの色: `&:hover` の直下の `background`・`color`・`border-color` を値ごとに数える。入れ子の中は、手で足す。表は、色の系統（灰・白・黒、青、紫、赤・ピンク、橙・黄、緑・青緑）ごとに、明るい順。新しい値は、同じ系統の明るさの位置に入れる
