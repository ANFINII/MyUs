# フロントエンド開発ルール

[README](../readme.md) / [目次](index.html) / 関連：[CSS](css.md)・[並び順](order.md)・[API の一覧](api.md)・[アーキテクチャ](architecture.md)・[技術の解説](technology.md)

## TypeScript

- `any` 型は使わない
- すべての関数の引数と戻り値に型を付ける
- 無いかもしれない値は `?.` や `??` で扱う
- `console.log` は使わない。エラーは画面で知らせるか、何も出さずに終える
- ISO で決まっているコードは、enum の値を ISO の書き方にし、BE と同じ値にする。例: `Country.Jp = 'JP'`・`Locale.Ja = 'ja'`

### 無いかもしれない値

FE では、値が無いことを `undefined` の1つで表す。`null` は使わない。

**型は `?:` で書く**

あるときと無いときがある項目は、`| null` を付けずに `?` を付ける。

```typescript
// よい
product?: Product

// だめ
product: Product | null
```

**BE から届いた `null` は自動で消える**

BE は、値が無いときに `null` を返す。FE は受け取った直後に、`lib/axios` の中で項目の名前を変える `snakeCamel` を通す。このとき、値が `null` の項目は取り除かれ、読むと `undefined` になる。

```typescript
// BE から届いた値
{ "title": "記事", "product": null }

// FE が受け取った後の値。product の項目が無くなる
{ title: '記事' }
```

**有るかどうかは短く書く**

有るかどうかは `!` や `&&` で判定し、`undefined` や `null` と比べない。

```typescript
// よい
if (!product) return
{product && <Paywall product={product} />}
const isSale = !!product

// だめ
if (product === undefined) return
if (product !== null) { ... }
```

数値・文字列・真偽値で、`0`・`''`・`false` も値として扱う項目だけは、`undefined` と比べる。

```typescript
// count?: number のとき。0 も値として扱いたい
if (count !== undefined) { ... }
```

**BE に「値が無い」を送るときは `null` にする**

値が無いことを BE に伝えたい項目は、項目を省かずに `null` を入れて送る。FE の型は `?:` のままにし、`api/` の関数の中で `?? null` にする。

```typescript
// FE の型
endsOn?: Date

// api/ の関数。endsOn が無いときは null を送る
camelSnake({ ...request, endsOn: request.endsOn ?? null })
```

**`useState` は対象外**

`useState<File | null>(null)` のように、画面の状態の型引数に書く `| null` は、この決まりに含めない。

## 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| コンポーネント | PascalCase | `VideoCard` |
| 関数・変数 | camelCase | `formatPrice` |
| カスタムフック | `use${Name}` | `useLoading` |
| Props の型 | `Props` のみ | `interface Props {}` |
| 状態変数 | `[value, setValue]` | `[count, setCount]` |
| イベントハンドラー | `handle${Event}` | `handleSubmit` |
| Props で受ける関数 | `on${Event}` | `onChange`・`onClose` |
| 真偽値の変数 | `is${State}` | `isLoading`・`isOpen` |

### 型の名前

型の名前は、何のものかを表す語幹と、どの層の型かを表す接尾辞でできている。語幹は BE と FE のどの層でも同じにする。

| 層 | 接尾辞 | 例 |
|------|------|-----|
| BE の domain | `Data` | `CommentData` |
| BE の usecase | `DTO` | `CommentCreateDTO`・`CommentDTO` |
| API の入出力 | `In`・`Out` | `CommentCreateIn`・`CommentOut` |
| 画面の状態 | `State` | `MediaDetailState` |
| FE だけの型 | `Item`・`Type`・`Values`・`Value`・`OutProps` か名詞だけ | `TabItem`・`AlertType`・`Option` |

**API の型は BE の schema と同じ名前にする**

API の型は `api/schema` に置き、`adapter/inbound/<ドメイン>/schema.py` の型と同じ名前にし、`In`・`Out` も省かない。ファイルはドメインごとに分け、名前は camelCase にする: `FollowOut` は `api/schema/follow.ts`、`WatchLaterOut` は `api/schema/watchLater.ts`。作品の型は `api/schema/media.ts` の1つにまとめる。外の API の型も `api/schema` に置く: 郵便番号の検索の `Address` は `api/schema/address.ts`

ファイルの中は、BE の `schema.py` の定義の順にする。作品の型は、FE だけの共通の入力 `MediaCreateIn`・`MediaUpdateIn` → `media/main/schema.py` → 動画 → オーディオ → ブログ → 漫画 → 画像 → チャット → `media/schema.py`（閲覧・ホーム）の順にし、それぞれの中は BE の定義の順にする

型の項目は BE と同じ並びにする。作品の入力だけは例外で、共通の `MediaCreateIn`・`MediaUpdateIn` を継ぐので、共通の項目（ID → タイトル・説明 → 限定・公開の状態・公開日時）→ 作品ごとの項目の順になる。それぞれの中は BE の順にし、画面から送るファイルは一番下に置く。値を組み立てるときは、型の定義の順ではなく BE の並びにする: `{ categoryUlid, title, content, lyric, isLimited, isPublished, publishedAt }`

```typescript
// よい
export interface CommentCreateIn { ... }
export interface CommentOut { ... }

// だめ
export interface Comment { ... }
export interface CommnetIn { ... }
```

**`Data`・`DTO` は FE で使わない。`In`・`Out` は API の型だけに付ける**

API の型を元に FE で作る型にも `In`・`Out` を付けない。API の型の共通の項目をまとめた土台だけは付ける: `MediaCreateIn`・`MediaUpdateIn`

```typescript
// よい
interface MessageReply extends MessageOut { parentUlid: string }
interface TabItem { ... }

// だめ
interface MessageReplyOut extends MessageOut { parentUlid: string }
interface CommentDTO { ... }
interface TabItemIn { ... }
```

**`State` は値をまとめた `useState` だけに付ける**

いくつかの値を1つの `useState` にまとめるときだけ、`<コンポーネント>State` という型を作る。値が1つなら型を作らない。BE に送るフォームの値は API の型をそのまま使う。

```typescript
// よい
interface ChatDetailState { messages: MessageOut[]; likeCount: number; isLike: boolean }
const [state, setState] = useState<ChatDetailState>(...)
const [values, setValues] = useState<VideoCreateIn>(...)

// だめ
interface VideoFormState { title: string; content: string }
type CountState = number
```

**FE だけの型は役割の語で終える**

| 語 | 使う型 | 例 |
|------|------|-----|
| `Item` | 一覧の1つ | `TabItem`・`ActionItem` |
| `Type` | 文字列の組み合わせ | `AlertType`・`ArrowType` |
| `Values` | 入力のダイアログが返す値 | `LineValues`・`ImageValues` |
| `Value` | Context で渡す値 | `UserContextValue`・`ToastContextValue` |
| `OutProps` | hooks の戻り値 | `OutProps` |

どれにも当てはまらない型は、名詞だけにする: `Option`・`Address`

### API の関数の名前

`api/internal` の関数は、HTTP の動詞と `api/uri.ts` の定数の名前でつけ、BE の router のメソッドの順に並べる。作るときは1つなので単数にする。返す物が定数と違うときは、返す物の名前にする。

```typescript
// よい
export const getVideos = ...  // GET apiVideos
export const postVideo = ...  // POST apiVideos
export const getMessageReplies = ...  // GET apiMessage

// だめ
export const postVideos = ...  // POST apiVideos
```

## React

- 関数コンポーネントだけを使う
- Props は分割代入せず `props` で受け取り、中で展開する
- `interface Props` は `export default function` の直前に定義する
- コンポーネントは `null` を返さない。何も出さないときは `return <></>` にする

```typescript
interface Props {
  value: string
  onChange: (value: string) => void
}

export default function Component(props: Props): React.JSX.Element {
  const { value, onChange } = props
}
```

ほかの型定義や定数は `interface Props` より上に書く。

```typescript
type AlertType = 'info' | 'warning' | 'error'

const iconMap = {
  info: IconInfo,
  warning: IconWarning,
  error: IconError,
}

interface Props {
  type?: AlertType
  children: React.ReactNode
}

export default function Alert(props: Props): React.JSX.Element {
  // ...
}
```

## コンポーネント設計

- 1ファイルに1コンポーネントを置き、default export にする
- ロジックが複雑になったらカスタムフックに切り出す
- 1ページを1フォルダにし、`components/pages/` の下に URL と同じ階層で置く。`/media/video/$ulid` なら `components/pages/media/video/detail/`
- `index.tsx` はデータの取得と `view.tsx` の呼び出しだけにする。ルートが読み込む入口になる
- `view.tsx` にページの表示と状態を置く。データは props で受け取る
- そのページだけで使う scss・部品は、同じフォルダに置く。近いページで共有する `Account.module.scss` などは、共通の親フォルダに置く

```
components/pages/media/video/
  index.tsx        ← 一覧のデータ取得 /media/video
  view.tsx         ← 一覧の表示
  detail/
    index.tsx      ← 詳細のデータ取得 /media/video/$ulid
    view.tsx       ← 詳細の表示
```

## ディレクトリ構成の責務

| ディレクトリ | 責務 |
|------|------|
| `api/internal/`・`api/external/` | API の呼び出しの関数 |
| `api/schema/` | API の入出力の型 `In`・`Out` |
| `lib/config.ts` | 環境変数の読み込み |
| `lib/error.ts` | API のエラーの型 `ApiError` と `apiOut`・`errorMessage` |
| `lib/axios/` | API の通信の設定 |
| `lib/routes.tsx` | URL とページの対応。TanStack Router のルート定義 |
| `lib/router.ts` | ルーターの設定。言語の接頭辞の `rewrite` など |
| `lib/query/` | TanStack Query の設定 `client.ts`・クエリキー `keys.ts`・`queryOptions` の `options.ts`・ルートのローダー `loaders.ts` |
| `lib/i18n/` | 翻訳ファイルと i18next の設定 |
| `lib/version.ts` | 新しい版が出たかの確認 |
| `lib/sentry.ts` | 本番のエラーを Sentry に送る。`VITE_SENTRY_DSN` が無ければ何もしない |
| `lib/source.ts` | 閲覧がどこから来たかを決める。ルーターが前の画面を覚え、メディアの詳細のローダーが閲覧に付けて送る |
| `types/` | 画面だけで使う型。`Item`・`Option` など |
| `utils/` | 共通の関数 `functions/` と定数 `constants/` |
| `components/hooks/` | カスタムフック |
| `components/provider/` | Context の Provider。`UserProvider` など |
| `components/layout/` | ページの枠。ヘッダー・サイドバー・フッター・`Outlet` など |
| `components/parts/` | 汎用の UI 部品。`Button`・`Input` など |
| `components/widgets/` | 部品を組み合わせたもの。`Modal`・`Card` など |
| `components/pages/` | ページ。1ページを1フォルダにする |
| `styles/` | グローバルな CSS と mixin。[css.md](css.md) |

## 依存方向

`parts/` ← `widgets/` ← `pages/` の片方向だけに依存する。逆方向への依存は禁止。

`parts/` → `widgets/`・`pages/`、`widgets/` → `pages/` の import は、`eslint.config.mjs` の `import/no-restricted-paths` で検出する。

`widgets/` の中では、同じフォルダの中の依存はしてよい。例: `Status/RouteError` が `Status/Check`・`Status/Custom500` を使う。

### parts は他の parts に依存しない

- `parts/` のコンポーネントは他の `parts/` を import しない
- 縦並びや間隔は `VStack`・`HStack` などの parts に頼らず、`<div>` と CSS の `display: flex`・`gap` で作る
- `widgets/`・`pages/` から parts を呼ぶ・複数の parts を組み合わせるのはよい

```typescript
// だめな例: parts/Input が他の parts に依存
import VStack from 'components/parts/Stack/Vertical'
return <VStack gap="2">...</VStack>

// よい例: div と CSS
return <div className={style.box}>...</div>
// .box { display: flex; flex-direction: column; gap: 5px; }
```

次の場合だけ、parts から parts を import してよい。

1. **表示だけの部品**: `Icon`・`Spinner`・`ExImage` のように、状態を持たず描画だけする部品
2. **同じ部品の派生**: `Avatar/Link` が `Avatar` を使うような、同じ部品のサブバリアント
3. **下の部品を包むだけの入力**: `Input/SelectBox` が `Select` を使う
4. **閉じるボタンを含む部品**: `Modal`・`Toast` が `Button`・`Button/Close` を使う

## インポート順序

`eslint.config.mjs` の `import/order` で決まっていて、`pnpm check` で検出する。

```
1. React 関連
2. 外部ライブラリ
3. lib → types → api → utils
4. components/hooks → components/provider → components/layout
5. components/parts → components/widgets → components/pages
6. 同じフォルダのファイル。スタイルなど
```

## hooks の並び

コンポーネントの頭で呼ぶ hooks は、`useRouter` → `useQueryClient` → `useTranslation` → `useUser` → `useToast` → `useLoading` → `useRequired` → `useApiError` の順に並べる。`useDatetime` などのほかの hooks は `useUser` と `useToast` の間に置く。`usePagination(total, page)` のように引数を取る hooks は、一番下に置く。使わないものは飛ばす。

よい例

```typescript
const router = useRouter()
const queryClient = useQueryClient()
const { t } = useTranslation()
const { user } = useUser()
const { formatDatetime } = useDatetime()
const { handleToast } = useToast()
const { loading, handleLoading } = useLoading()
const { error, validate } = useRequired()
const { message, handleError } = useApiError()
const { currentPage, totalPages, handlePage } = usePagination(total, page)
```

だめな例

```typescript
const router = useRouter()
const { t } = useTranslation()
const { loading, handleLoading } = useLoading()
const { handleToast } = useToast()
const { user } = useUser()
```

## hooks の前後の変数

hooks が使う変数は hooks の上に、hooks が使わない変数は hooks の下に置く。`price` と `currency` のように組になっている変数は、片方だけ hooks が使っていても離さず一緒に置く。hooks の結果を使い、それを別の hooks に渡す変数だけは、その間に置く。`useSuspenseQuery` で取る画面の主な `data` は、hooks の一番下に置く。`data` を使う hooks だけは、その下に置いてよい。

```typescript
// よい例
const { product, seller } = props
const currency = product?.price.currency ?? seller.currency

const { t } = useTranslation()
const [text, setText] = useState<string>(priceText(0, currency))

const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))

// だめな例
const { t } = useTranslation()
const currency = product?.price.currency ?? seller.currency
const [text, setText] = useState<string>(priceText(0, currency))
```

## useState

- 必ず型引数を指定する

```typescript
const [count, setCount] = useState<number>(0)
const [name, setName] = useState<string>('')
const [items, setItems] = useState<Item[]>([])
const [video, setVideo] = useState<File>()
```

- useState は、ほかの hooks の下に置く。その中では、数・真偽値・文字列・enum などの値の型を先に、オブジェクトの型をその下に置く。同じ型どうしは近くにまとめる。`avatarFile`・`avatarPreview` のように組になっているものは、型が違っても離さず今の並びのまま置く。画面の主な値 `const [values, setValues] = useState<XxxIn>` は一番下に置く

```typescript
// よい例
const { error, validate } = useRequired()
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
const [video, setVideo] = useState<File>()
const [values, setValues] = useState<VideoCreateIn>({ channelUlid, title: '', content: '' })

// だめな例
const [values, setValues] = useState<VideoCreateIn>({ channelUlid, title: '', content: '' })
const [video, setVideo] = useState<File>()
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
```

## 非同期処理

- API の呼び出しは `async/await` で書き、`.then` を使わない
- 結果は `const ret = await xxx()` で受け、`if (ret.isErr())` で失敗を先に扱う
- ローディングの状態は `useLoading` で管理する
- ページを開くときのデータの取得は「データ取得」に従う

```typescript
// よい例
const handleSubmit = async () => {
  handleLoading(true)
  const ret = await putVideo(ulid, values)
  handleLoading(false)
  if (ret.isErr()) {
    handleToast(errorMessage(ret.error, FetchError.Put), true)
    return
  }
  handleToast(Fetch.Save, false)
}

// だめな例
putVideo(ulid, values).then((ret) => { ... })
```

## データ取得（TanStack Query）

ページを開くときのデータの取得は、TanStack Query の `useSuspenseQuery` で行う。

### ルーティング

- URL とページの対応は `src/lib/routes.tsx` の1ファイルにまとめる。ページを足すときは、その領域に `page()` を1行足す
- ルートは `components/pages/` のページの `index.tsx` を `lazyRouteComponent` で読み込むだけにする
- 動的なパスパラメータは `$ulid` のように `$` で始める
- 英語版 `/en/...` は、`src/lib/router.ts` の `rewrite` で URL の先頭の言語を取り除いてからルートに当てる。画面遷移では言語を付けずにパスを書けば、表示中の言語が自動で付く
- URL に言語が無いときは、ルーターを作る前に `src/lib/router.ts` の `redirectLocale` がブラウザの言語を見る。日本語が無ければ `/en` を付ける。検索エンジンの巡回には付けない

```typescript
// src/lib/routes.tsx
page('/manage/video', () => import('components/pages/manage/video'), manageVideosLoader),
page('/manage/video/create', () => import('components/pages/manage/video/create'), manageCreateLoader),
page('/manage/video/$ulid', () => import('components/pages/manage/video/edit'), manageVideoLoader),
```

- ルーターの機能は `components/hooks/useRouter` の `useRouter` を通して使う。コンポーネントから `@tanstack/react-router` や `window.location`・`window.history` を直接使わない。例外は `main.tsx`・`lib/`・`useRouter`・`usePageLoading`・`layout/PageLayout` の `Outlet`・`Status/RouteError` の型

| やりたいこと | 書き方 |
| --- | --- |
| 画面遷移 | `` router.push(`/media/video/${ulid}`) `` |
| クエリ文字列付きの画面遷移 | `router.push({ pathname: '/media/video', query: { search: name } })` |
| 今のページのクエリ文字列だけ変える | `router.push({ pathname: router.pathname, query: { ...router.query, page: 2 } })` |
| 履歴に残さない画面遷移 | `router.replace('/')` |
| 外部 URL への遷移 | `router.push('https://...')` |
| URL のパラメータ・クエリ文字列（`$ulid`・`?search=`） | `router.query.ulid`・`router.query.search`。文字列にするときは `String(router.query.ulid ?? '')` と書き、`?.toString()` や `String(router.query.ulid)` にしない |
| 今のパス（言語の接頭辞は含まない） / 表示中の言語 | `router.pathname` / `router.locale` |
| 戻る・再読み込み | `router.back()`・`router.reload()` |
| 戻れる履歴があるか | `router.canBack()` |
| 表示中の言語を付けた絶対 URL | `router.buildUrl('/media/chat/...')` |

### ページの index.tsx

- ページの `index.tsx` は、`useSuspenseQuery(xxxQuery(...))` で取ったデータを `view.tsx` に props で渡すだけにする。`data` が `undefined` になる場合は書かない
- 取得中の表示はルーターの `defaultPendingComponent` の `Status/Loading`、エラーの表示は `defaultErrorComponent` の `Status/RouteError` に任せる。ページごとに取得中・エラーを判定しない
- エラーの画面は `Status/RouteError` と `Status/Check` が `ApiError.type` で出し分ける。`ApiError.type` は BE の `ErrorOut.type` と同じ。`status` を見るのは、500 の画面の判定と再試行の `shouldRetry` だけにする
- ログインしているかを確かめるだけのページは、`useSuspenseQuery(userQuery())` を呼ぶだけにする。ログインしていなければ 401 の画面になる

```typescript
export default function ManageVideoEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data } = useSuspenseQuery(manageVideoQuery(ulid))

  return <ManageVideoEdit channels={channels} categories={categories} data={data} />
}
```

- `useSuspenseQuery` は1行で書く。180文字を超えるものは Prettier の折り返しに任せる
- 結果は `const { data: channels } = ...` のように、`view.tsx` の props 名と同じ名前の変数に入れる
- 一覧・詳細・編集のページの主となるクエリは `data` と名付ける。`datas`・`mediaHome` のような個別の名前にしない
- 主となるクエリが無い作成の画面や、複数の種類のデータを並べる設定の画面・ユーザーページなどは、扱うものの名前を付ける。例: `channels`・`categories`・`mypage`・`profile`・`user`・`userpage`
- チャンネル一覧・カテゴリー一覧などの補助のクエリを先に、ページの主となるクエリを後に書く
- 関数の中は、`return` の前に空行を入れる。`router` などの準備と `useSuspenseQuery` の間には空行を入れない。`useSuspenseQuery` が2行以上続くときと、`useSuspenseQuery` の結果から次の `useSuspenseQuery` の引数を作るときは、そのまとまりの上に空行を入れてよい。まとまりの中には入れない
- `view.tsx` に渡す props は、`useSuspenseQuery` で取ったものを書いた順に先に並べ、そのあとに `page`・`ulid` などの URL から作った値を並べる。例: `channels` → `data` → `page`
- `view.tsx` の `interface Props` と `const { ... } = props` も、`index.tsx` で渡す順に並べる

### クエリとローダー

- `queryFn` は `lib/query/client` の `toQuery` で API の関数を包む
- `queryKey` は `lib/query/keys.ts` の `queryKeys` に、配列の先頭から細かくなる順で定義する
- `queryKeys` と `queryOptions` の名前は、一覧を複数形 `manageVideos`・`manageVideosQuery`、詳細を単数形 `manageVideo`・`manageVideoQuery` にする。一覧と詳細をまとめて `invalidateQueries` するキーは `All` を付ける。例: `manageVideoAll`
- `lib/query/options.ts` の `queryOptions` には `refetchOnMount: false` を含める。これを `lib/query/loaders.ts` の `xxxLoader` とページの `useSuspenseQuery` で共有し、`lib/routes.tsx` に `page('/path', () => import(...), xxxLoader)` の1行で登録する
- ローダーは `queryClient.query(xxxQuery(...))` で取る。`prefetchQuery`・`fetchQuery`・`ensureQueryData` は使わない
- ローダーは取得の失敗を `.catch(noop)` で握りつぶさない。失敗するとルートのエラーの表示になる
- 表示を待たないデータだけは、ページで `useQuery` を使い、ローダーでは `.catch(noop)` を付ける。例: ユーザーページの投稿・広告
- 閲覧数の加算など、遷移のたびに1回だけ行う処理は `queryFn` ではなく `xxxLoader` の中で呼ぶ
- チャットのスレッドとメッセージの URL は `chatThreadLoader` で取り、閲覧数を加算しない。加算はチャットの `chatLoader` だけで行う
- 取得が終わるまで前のページを表示したまま、ヘッダーのバーで待つ。画面全体のスピナーは、最初にサイトを開いて1秒を超えたときだけ出る

### 用途別のルール

| 用途 | ルール |
|------|------|
| 取得したデータを `useState` の初期値に使う作成・編集のフォーム | そのまま使う |
| ページ送り・検索などで `queryKey` が変わる一覧 | `keepPreviousData` は使わない |

### キャッシュ

- `staleTime` は 0 で、ページを開くたびに最新を取る
- 更新のあとにほかのページへ移るときは、`invalidateQueries` を呼ばない。同じページに残って表示を新しくするときだけ、そのページのキーを `invalidateQueries` する
- ログイン・ログアウト・退会のキャッシュの削除は `UserProvider` とログイン画面だけで行い、ページごとには書かない

## 多言語対応（i18n）

画面に出す固定の文言は、コードに直接書かず、翻訳ファイルに書く。

### 翻訳ファイル

- `src/lib/i18n/locales/{ja,en}/common.json` に、日本語と英語を同じキーで書く。ファイルは分けない
- 画面ごとの文言は、エリア名のキーの下にまとめる。例: `setting.profile.title`・`manage.form.title`。複数のエリアで使う文言はトップレベルに置く。例: `status.back`・`fetch.save`
- キーは camelCase で書く
- キーの型は日本語の JSON から作られるため、無いキーは型エラーになる。英語の JSON にも同じキーを必ず足す
- 文中に値を入れるときは `{{name}}` で補間し、文字列をつないで組み立てない
- 英語の単数・複数形は `_one`・`_other` を使う

### 使い方

```tsx
const { t } = useTranslation()
<Main title={t('setting.profile.title')}>
```

- トーストの文言は `Fetch`・`FetchError` の値をそのまま `handleToast` に渡す。`useToast` の中で翻訳する
- API のエラーは、トーストでは `handleToast(errorMessage(ret.error, FetchError.Xxx), true)`、`useApiError` の `message` で画面に出すときは `handleError(FetchError.Xxx, ret.error.message)` と書く。BE は `message` を i18n のキー `error.*` で返し、`useToast`・`useApiError` が翻訳する
- BE がエラーの文言を増やしたときは、同じキーを `error` の下に ja・en とも足す
- `error` のキーは、短い camelCase にする。「対象 → 動作 → 状態」の順で、画面や文脈で分かる対象と動作は省く。対象は `docs/ubiquitous.md` のコードの言葉にする。状態は次の言葉から選ぶ

| 状態 | 意味 | 例 |
|---|---|---|
| `NotFound` | 見つからない | `channelNotFound` |
| `PlanRequired` | 今のプランでは使えない | `seriesPlanRequired` |
| `Required` | 入力が要る | `adRegionsRequired` |
| `Invalid` | 形式が違う | `emailInvalid` |
| `Range` | 数が範囲の外 | `chatPriceRange` |
| `Limit`・`TooLong`・`TooLarge` | 上限まで来た・長すぎる・大きすぎる | `playlistLimit`・`adVideoTooLong`・`fileTooLarge` |
| `Mismatch`・`Wrong`・`Taken` | 一致しない・違う・既に使われている | `emailMismatch`・`passwordWrong`・`usernameTaken` |
| 動詞 + `Self` | 自分には行えない | `followSelf`・`purchaseSelf`・`joinSelf` |
| 過去分詞 | 既に済んでいる | `purchased`・`joined`・`subscribed` |
| `Closed`・`Expired`・`Locked` | 締め切った・期限を過ぎた・止めている | `pollClosed`・`linkExpired`・`loginLocked` |
| 動詞 + `Failed` | 処理に失敗した | `commentCreateFailed` |

```json
// よい例
"purchased": "既に購入しています",
"adWeeksInvalid": "全体広告の掲載期間は1週間・2週間・4週間から選んでください"

// だめな例
"productAlreadyPurchased": "既に購入しています",
"adWeeks": "全体広告の掲載期間は1週間・2週間・4週間から選んでください"
```
- 日時の表示は `useDatetime` の `formatDatetime`・`formatDate`・`formatTimeAgo` を使う
- 金額の表示は `utils/functions/price.ts` の `formatPrice(amount, currency, i18n.language)` を使う。`¥` などの通貨記号を直書きしない
- 金額は最小単位の整数で持ち、小数にしない。円は1円、ドルはセントが単位になる。入力の欄には通貨の単位で入れてもらい、`priceAmount(text, currency)` で最小単位にする。欄に出すときは `priceText(amount, currency)` を使う
- 性別は ``t(`gender.${gender}`)``、都道府県の選択肢は `prefectures` の `key` から ``t(`prefecture.${key}`)`` で作る。保存する値は日本語のまま
- ユーザーが入れた内容や、API から返る作品のタイトル・カテゴリー名などは翻訳しない

## 日付と日時の型

型の日付と日時は、出力も入力も `Date` にする。API にも入力欄の `DateSelect` にも、`Date` のまま渡して受け取る。文字列は `toDate(x)` にし、今の日時は `toDate()` で作る。分を切り捨てた今の日時は `datetimeHour()` で作る。日付だけを比べるときは `dateLocal(x) <= dateLocal()` のように `dateLocal` を使う。`new Date` は年月日を別々に渡して組み立てるときだけ使う。

```typescript
// よい例
endsOn?: Date
const handleEndsOn = (endsOn: Date) => setValues({ ...values, endsOn })

// だめな例
endsOn?: string
```

## 日付と日時の入力

日付と日時は、カレンダーではなく `components/parts/Input/DateSelect` で入れる。選べる範囲は `mode` で、時刻まで入れるかは `isTime` で決める。

| Props | 範囲 | 例 |
| --- | --- | --- |
| `mode="past"` | 今日から120年前まで | 誕生日 |
| `mode="future"` | 今日から5年後まで | 期限・販売の締め切り |
| `mode="future" isTime` | 今から5年後まで。分は5分ごと | 公開日時・投票の締め切り |

ほかの日付より後にできないときは、`maxDate` を渡す。

```tsx
<DateSelect value={values.saleEndsOn} mode="future" maxDate={values.endsOn} onChange={handleSaleEndsOn} onClear={handleSaleEndsOnClear} />
```

## 公開日時の入力

作成の画面の初期値は、今の時刻の分を切り捨てたものにする。

```tsx
// よい例
const [values, setValues] = useState<VideoCreateIn>({ ...values, publishedAt: datetimeHour() })
<DateSelect value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />

// だめな例
const [values, setValues] = useState<VideoCreateIn>({ ...values, publishedAt: toDate() })
```

編集の画面では、公開日時を過ぎていたら入力欄を `disabled` にする。

```tsx
const isPublishedAtEdit = toDate(publishedAt) > toDate()
<DateSelect value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
```

## スタイル

[css.md](css.md) に従う。

## リンターチェック（必須）

コードを書いた後、必ず `pnpm check` を実行し、ESLint と `tsc --noEmit` のエラーを0件にする。
