# CSS の決まり

## 基本原則

- スタイルは SCSS で書き、コンポーネントとページのスタイルは CSS Modules の `.module.scss` にする
- ネスト構文で書く。`.box .title` のように親とつないで1行にしない。5階層までにする。`&:hover`・`&.active` のように `&` で始まるものは数えない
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

- クラス名は `snake_case`
- ファイル名は `ComponentName.module.scss`

## プロパティ記述順序

プロパティは次の表の分類の順に並べ、同じ分類の中も表の順にする。分類のコメントは書かない。

| 分類 | プロパティ |
| --- | --- |
| 1. レイアウト | `position`・`top`・`right`・`bottom`・`left`・`display`・`flex-direction`・`flex-wrap`・`justify-content`・`align-items`・`align-self`・`gap`・`flex`・`flex-shrink`・`grid-template-columns`・`grid-template-rows`・`grid-column`・`grid-row` |
| 2. ボックスモデル | `width`・`min-width`・`max-width`・`height`・`min-height`・`max-height`・`padding`・`margin`・`box-sizing`・`object-fit` |
| 3. テキスト | `font-family`・`font-size`・`font-weight`・`line-height`・`text-align`・`text-decoration`・`text-overflow`・`text-indent`・`white-space`・`word-break`・`overflow-wrap`・`list-style`・`color` |
| 4. 装飾 | `border`・`border-radius`・`outline`・`box-shadow`・`background` |
| 5. その他 | `overflow`・`overflow-x`・`overflow-y`・`opacity`・`transform`・`transition`・`animation`・`z-index`・`pointer-events`・`user-select`・`cursor` |

- `padding-top`・`border-bottom` のような一辺だけのものは、もとのプロパティと同じ分類に入れる
- 表にないプロパティは、近い役目のものと同じ分類に入れる
- `cursor` は、どのセレクタでも一番下に書く

## 空行

- 同じセレクタの中のプロパティの間には空行を入れない
- ネストを含め、違うセレクタの間には空行を1行入れる

## 値の記述

- 単位は `px` を基本にし、`0` には単位を付けない
- `padding`・`margin`・`gap` は4の倍数を基本にし、合わなければ偶数にする: `padding: 8px 12px`
- `font-size` は奇数を使ってよい: `font-size: 13px`
- 色は `rgb()` で書き、16進数とカラーネームは使わない。`transparent` はよい
- 色の値は1桁目を 0 か 5 にする: `rgb(230, 235, 245)`
- `cursor: not-allowed` を足さない。`disabled` などは背景の色などで表す
- `z-index` は100が一番上。ヘッダー・サイドバーの値は変えず、上に出てしまう側を下げる
- 同じプロパティを持つ複数のセレクタは、カンマ区切りでまとめる

## 詳細度

- `!important` は使わない。`reset.scss` の `prefers-reduced-motion` だけは例外
- 上書きが要るときはセレクタを重ねる: `.empty.empty`
- CSS Modules の読み込み順に頼らず、汎用のコンポーネントの側に上書き用のクラスを用意する

## レスポンシブ

- メディアクエリは、コンポーネントの SCSS ファイルの中に書く
- デスクトップを基本にし、`max-width` で狭い画面向けに上書きする: `@media screen and (max-width: 760px)`
