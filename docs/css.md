# SCSS コーディングルール

[目次](index.html)

## 基本原則

- スタイルは SCSS で書き、コンポーネントとページのスタイルはすべて CSS Modules の `.module.scss` にする
- ネスト構文で書く。子要素は親クラスの中にネストし、`.box .title` のように親とつないで1行にしない。5階層までにする。`&:hover`・`&.active` のように `&` で始まるものは階層に数えない
- インラインスタイルは使わない。再生位置のバーの幅や、ユーザーが選んだ色のように、動かすまで値が決まらないものだけは `style` で渡してよい
- 動的なスタイルは `utils/functions/cx.ts` の `cx()` でクラスを切り替える
- 画面の幅は、画面ごとの SCSS に `max-width` を書かず、`layout/Main` の `size` で決める。`s` は380px、`m` は1020px、`l` は1280px

## グローバルな CSS

- `styles/` には、全体のスタイル `reset.scss`・`style.scss`・`index.scss`・`scrollbar.scss` と、mixin の `mixin/tiptap.scss` だけを置く
- `reset.scss` はブラウザの初期の見た目をそろえるためだけのファイルにし、新しいコードを足さない。全体に効かせる指定は `index.scss` に書く
- スクロールバーは全画面で共通にし、`scrollbar.scss` に1か所だけ書く。部品ごとにスクロールバーの見た目を書かない。出し方はレイアウトの `useScrollbar` が受け持つ
- ブログの本文の見た目は `tiptap.article` の1つにまとめる。入力画面の `TextEditor`、プレビューと詳細画面の `BlogArticle` の両方がこれを使う
- チャットの本文の見た目は `tiptap.chat` の1つにまとめ、入力欄の `ChatEditor`・送ったあとの `MessageItem`・メッセージの削除モーダルの3か所がこれだけを使う。文字の大きさ・行の高さ・色・段落の間と、URL・メンション・AI の返答の箱の見た目は `tiptap.chat` の中に置き、3か所には書かない。3か所に残すのは、入力欄の高さやスクロールのような、その場所だけの見た目だけにする
- 引用・コード・リンクの色は `tiptap.tiptap` に置き、ブログとチャットでそろえる
- `widgets/`・`pages/` では、グローバルなクラスと mixin を使ってよい

## parts の SCSS は単体で完結させる

`parts/` の `.module.scss` は、グローバルな CSS・共有の mixin・共有の変数に依存しない。

- `@use 'styles/...'`・`@import 'styles/...'` を書かない
- `:global(.foo)` を使わない
- `className="text_sub"` のようなグローバルなクラスを前提にしたスタイルを書かない
- 色や大きさは `rgb(...)`・`px` で直接書く
- `@use 'sass:math'` のような SCSS の組み込みはよい

## 命名規則

- クラス名: `snake_case`
- ファイル名: `ComponentName.module.scss` の PascalCase

## プロパティ記述順序

プロパティは次の表の分類の順に並べ、同じ分類の中も表の順にする。分類のコメントは SCSS に書かない。

| 分類 | プロパティ |
| --- | --- |
| 1. レイアウト | `position`・`top`・`right`・`bottom`・`left`・`display`・`flex-direction`・`flex-wrap`・`justify-content`・`align-items`・`align-self`・`gap`・`flex`・`flex-shrink`・`grid-template-columns`・`grid-template-rows`・`grid-column`・`grid-row` |
| 2. ボックスモデル | `width`・`min-width`・`max-width`・`height`・`min-height`・`max-height`・`padding`・`margin`・`box-sizing`・`object-fit` |
| 3. テキスト | `font-family`・`font-size`・`font-weight`・`line-height`・`text-align`・`text-decoration`・`text-overflow`・`text-indent`・`white-space`・`word-break`・`overflow-wrap`・`list-style`・`color` |
| 4. 装飾 | `border`・`border-radius`・`outline`・`box-shadow`・`background` |
| 5. その他 | `overflow`・`overflow-x`・`overflow-y`・`opacity`・`transform`・`transition`・`animation`・`z-index`・`pointer-events`・`user-select`・`cursor` |

- `padding-top` や `border-bottom` のような一辺だけのものは、もとのプロパティと同じ分類に入れる
- `cursor` のような操作に関わるものは、どのセレクタでも一番下に書く
- 表にないプロパティは、近い役目のものと同じ分類に入れる

## 空行ルール

- 同じセレクタの中のプロパティの間には空行を入れない
- ネストを含め、違うセレクタの間には空行を1行入れる

## 値の記述

- 単位は `px` を基本にし、`0` には単位を付けない
- `padding`・`margin`・`gap` などの余白は、4 の倍数を基本にする。合わないときは偶数にする。例: `padding: 8px 12px`
- `font-size` は奇数を使ってよい。例: `font-size: 13px`
- 色は `rgb()` で書き、16進数とカラーネームは使わない。`transparent` はよい
- 色の値は、1桁目を 0 か 5 にする。例: `rgb(230, 235, 245)`
- `disabled` などで `cursor: not-allowed` を足さない。背景の色などで表す
- `z-index` は 100 を一番上にする。ヘッダー・サイドバーの値は変えず、上に出てしまう側を下げる
- 同じプロパティを持つ複数のセレクタは、カンマ区切りでまとめる

## 詳細度

- `!important` は使わない
- 上書きが要るときはセレクタを重ねる。例: `.empty.empty`
- CSS Modules の読み込み順に頼らず、汎用のコンポーネントの側に上書き用のクラスを用意する

## レスポンシブ

- メディアクエリはコンポーネントごとに、その SCSS ファイルの中に書く
- デスクトップを基本にし、`max-width` で狭い画面向けに上書きする。例: `@media screen and (max-width: 760px)`
