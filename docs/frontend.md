# フロントエンドの決まり

## TypeScript

- ISO で決まっているコードは、enum の値を ISO の書き方にし、BE と同じ値にする: `Country.Jp = 'JP'`・`Locale.Ja = 'ja'`

### 無いかもしれない値

- 値が無いことは `undefined` だけで表し、`null` は使わない。型は `product?: Product` にし、`Product | null` にしない
- 扱うときは `?.` や `??` を使う
- BE が返す `null` の項目は、`lib/axios` が `utils/functions/convert.ts` の `snakeCamel` で取り除き、FE では `undefined` になる
- 有るかどうかは `!`・`&&`・`!!` で判定し、`undefined`・`null` と比べない: `if (!product) return`
- `0`・`''`・`false` も値として扱う項目だけは `!== undefined` で比べる
- BE に「値が無い」を伝える項目は、型は `?:` のまま、呼ぶ側で `request` に `undefined` を必ず入れる: `{ chatUlid, parentUlid, text, poll: undefined }`。`camelSnake` が `null` にして送るので、`api/` の関数は `camelSnake(request)` だけにする
- `useState<File | null>(null)` の `| null` は対象外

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
| 最初の値 | `init${Name}` | `initText`・`initDate` |

### 型の名前

型の名前は、何のものかを表す語幹に、層を表す接尾辞を付ける。語幹は BE と FE のどの層でも同じにする。

| 層 | 接尾辞 | 例 |
|------|------|-----|
| BE の domain | `Data` | `CommentData` |
| BE の usecase | `DTO` | `CommentCreateDTO` |
| API の入出力 | `In`・`Out` | `CommentCreateIn`・`CommentOut` |
| 画面の状態 | `State` | `MediaDetailState` |
| FE だけの型 | `Item`・`Type`・`Values`・`Value`・`OutProps` か名詞だけ | `TabItem`・`AlertType`・`Option` |

- API の型は `api/schema` に置き、`adapter/inbound/<ドメイン>/schema.py` の型と同じ名前にする。`In`・`Out` を省かない
- `api/schema` のファイルはドメインごとに分け、名前は camelCase にする: `api/schema/user/follow.ts`・`api/schema/media/collection/watchLater.ts`。作品の種類ごとの型は `api/schema/media/index.ts` に、全部の種類が `extends` する `MediaOut` などの共通の型は `api/schema/media/common.ts` に置く。外の API の型も置く: `api/schema/address.ts`
- `api/schema` は、BE の `adapter/inbound` に合わせて、ファイルが 2 つ以上になるときだけディレクトリに分ける: `user/`・`channel/`・`media/`・`media/metadata/`・`media/collection/`・`media/interaction/`。1 つだけのファイルは `api/schema` の直下に置く: `auth.ts`・`advertise.ts`・`payment.ts`・`analytics.ts`・`quip.ts`・`live.ts`・`common.ts`。ディレクトリと同じ名前のファイルは `index.ts` にする: `api/schema/user/index.ts`・`api/schema/channel/index.ts`・`api/schema/media/index.ts`。読むときは `'api/schema/user'` と書く
- `api/internal` も、`api/schema` と同じ分け方にする: `api/internal/user/`・`api/internal/media/metadata/`・`api/internal/media/collection/`・`api/internal/media/interaction/`。1 つだけのファイルは直下に置く: `advertise.ts`・`analytics.ts`・`auth.ts`・`channel.ts`・`payment.ts`・`quip.ts`・`live.ts`
- ファイルの中は BE の `schema.py` の定義の順にする。作品の型は次の順にし、それぞれの中は BE の定義の順にする
  - `media/main/schema.py` → 動画 → オーディオ → ブログ → 漫画 → 画像 → チャット → `media/schema.py`
- 型の項目の並びは [order.md](order.md) の「型の項目」に従う。作品の入力は、共通の項目 → 作品ごとの項目の順。共通の項目は ID → タイトル・説明 → 限定・公開の状態・公開日時
- 値を組み立てるときは BE の並びにする: `{ categoryUlid, title, content, lyric, isLimited, isPublished, publishedAt }`
- `Data`・`DTO` は FE で使わない
- `In`・`Out` は API の型だけに付ける。API の型を元に作る FE の型には付けない: `MessageReply extends MessageOut`
- `State` は、いくつかの値を1つの `useState` にまとめる型だけに付け、`<コンポーネント>State` にする: `ChatDetailState`。値が1つなら型を作らない。BE に送るフォームの値は API の型を使う: `useState<VideoCreateIn>`
- FE だけの型は次の語で終える。どれにも当てはまらなければ名詞だけにする

| 語 | 使う型 | 例 |
|------|------|-----|
| `Item` | 一覧の1つ | `TabItem`・`ActionItem` |
| `Type` | 文字列の組み合わせ | `AlertType`・`ArrowType` |
| `Values` | 入力のダイアログが返す値 | `LineValues`・`ImageValues` |
| `Value` | Context で渡す値 | `UserContextValue` |
| `OutProps` | hooks の戻り値 | `OutProps` |

### API の関数の名前

`api/internal` の関数は、HTTP の動詞と `api/uri.ts` の定数の名前でつけ、BE の router のメソッドの順に並べる。作るときは単数にする。返す物が定数と違うときは、返す物の名前にする。

```typescript
export const getVideos = ...  // GET apiVideos
export const postVideo = ...  // POST apiVideos
export const getMessageReplies = ...  // GET apiMessage
```

## React

- 関数コンポーネントだけを使う
- Props は分割代入せず `props` で受け取り、中で展開する
- `interface Props` は `export default function` の直前に定義する。ほかの型定義や定数はその上に書く

## コンポーネント設計

- コンポーネントは default export にする
- ロジックが複雑になったらカスタムフックに切り出す
- 1ページを1フォルダにし、`components/pages/` の下に URL と同じ階層で置く
- `index.tsx` はデータの取得と `view.tsx` の呼び出しだけにする。ルートが読み込む入口になる
- `view.tsx` にページの表示と状態を置く。データは props で受け取る
- 作品の作成と編集は `view.tsx` を作らず、`Form/index.tsx` の1つにまとめる: `manage/video/Form` の `ManageVideoForm`
  - `data?: VideoOut` があれば編集、無ければ作成にする
  - 最初の値は `initData(channels, data)` で作り、項目ごとに `data?.title ?? ''` と書く
  - 保存は `handleCreate` と `handleUpdate` に分け、入力の確認をする `handleForm` から呼ぶ
  - 保存に成功したら `Fetch.Save` のトーストを出し、編集の画面に残る。作成は、作った作品の編集の画面へ移る
- 値を見て直す設定の画面は、表示 `/setting/xxx` と編集 `/setting/xxx/edit` にページを分ける。パスワードの変更と料金プランは分けない
- 表示と編集で行の中身がほぼ同じなら、表を `Table/index.tsx` の1つにまとめ、`onChange` を渡したときだけ編集できるようにする: `setting/notification/Table` の `SettingNotificationTable`
- `components/pages/manage/` の下の一覧ページは、`index.tsx` と `view.tsx` のコンポーネント名を `Manage` で始める: `ManagePicturesPage`・`ManagePictures`。管理ではない Analytics は付けない
- そのページだけで使う scss・部品は同じフォルダに置く。近いページで共有するものは共通の親フォルダに置く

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
| `lib/error.ts` | `ApiError` と `apiOut`・`errorMessage` |
| `lib/axios/` | API の通信の設定 |
| `lib/routes.tsx` | URL とページの対応 |
| `lib/router.ts` | ルーターの設定。言語の接頭辞の `rewrite` など |
| `lib/query/` | `client.ts`・クエリキー `keys.ts`・`options.ts`・ローダー `loaders.ts` |
| `lib/i18n/` | 翻訳ファイルと i18next の設定 |
| `lib/version.ts` | 新しい版が出たかの確認 |
| `lib/sentry.ts` | 本番のエラーを Sentry に送る。`VITE_SENTRY_DSN` が無ければ何もしない |
| `lib/source.ts` | 閲覧がどこから来たかを決める |
| `types/` | 画面だけで使う型。`Item`・`Option` など |
| `utils/` | 共通の関数 `functions/` と定数 `constants/` |
| `components/hooks/` | カスタムフック |
| `components/provider/` | Context の Provider |
| `components/layout/` | ページの枠。ヘッダー・サイドバー・フッター・`Outlet` |
| `components/parts/` | 汎用の UI 部品。`Button`・`Input` |
| `components/widgets/` | 部品を組み合わせたもの。`Modal`・`Card` |
| `components/pages/` | ページ |
| `styles/` | グローバルな CSS と mixin。[css.md](css.md) |

## 依存方向

`parts/` ← `widgets/` ← `pages/` の片方向だけに依存する。`widgets/` の中の同じフォルダへの依存はよい: `Status/RouteError` が `Status/Check` を使う。

### parts は他の parts に依存しない

- `parts/` は他の `parts/` を import せず、縦並びや間隔は `<div>` と `display: flex`・`gap` で作る
- 例外は `Icon`・`Spinner`・`ExImage` と、`Avatar/Link`（`Avatar`・`Link`）・`Button/Link`（`Link`）・`Input/DateSelect`（`Button`・`Input/Select`）・`Input/Action`（`Button`）・`DataTable`（`Input/CheckBox`）・`Modal`・`Toast`（`Button`・`Button/Close`）
- `widgets/`・`pages/` から複数の parts を組み合わせるのはよい

## hooks の並び

コンポーネントの頭で呼ぶ hooks は、次の順に並べ、使わないものは飛ばす。

`useRouter` → `useQueryClient` → `useTranslation` → `useUser` → `useToast` → `useLoading` → `useRequired` → `useApiError`

- `useScrollbar()` のように引数も戻り値も無い hooks は一番上に置く
- よく使う上の hooks を先に並べ、`useDatetime` などのほかの hooks はその下に置く
- `usePagination(total, page)` のように引数を取る hooks は一番下に置く
- `useState` の値や setter を引数に取る hooks は、`useState` の下に置いてよい
- hooks のまとまりの中には空行を入れない。1行の hooks は続けて書く

```typescript
const router = useRouter()
const queryClient = useQueryClient()
const { t } = useTranslation()
const { user } = useUser()
const { handleToast } = useToast()
const { loading, handleLoading } = useLoading()
const { error, validate } = useRequired()
const { message, handleError } = useApiError()
const { formatDatetime } = useDatetime()
const { currentPage, totalPages, handlePage } = usePagination(total, page)
```

## hooks の前後の変数

- hooks が使う変数は hooks の上、使わない変数は hooks の下に置く
- `price` と `currency` のように組になっている変数は、片方だけ hooks が使っていても離さず一緒に置く
- hooks の結果を使い、それを別の hooks に渡す変数だけは、その間に置く
- `useSuspenseQuery` で取る画面の主な `data` は hooks の一番下に置く。`data` を使う hooks だけは、その下に置いてよい

```typescript
// よい例
const { product, seller } = props
const currency = product?.price.currency ?? seller.currency

const { t } = useTranslation()
const [text, setText] = useState<string>(priceText(0, currency))

const channelOptions = channels.map((c) => ({ label: c.name, value: c.ulid }))
```

## useState

- ほかの hooks の下に置く
- 並びは、数・真偽値・文字列・enum などの値の型を先に、オブジェクトの型をその下にする。同じ型どうしはまとめる
- `avatarFile`・`avatarPreview` のように組になっているものは、型が違っても離さない
- モーダルの開閉は、画面にモーダルが1つなら `isModal`・`handleModal`、2つ以上なら種類を付けて `isSaleModal`・`handleSaleModal` にする
- 画面の主な値 `const [values, setValues] = useState<XxxIn>` は一番下に置く

```typescript
const { error, validate } = useRequired()
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
const [video, setVideo] = useState<File>()
const [values, setValues] = useState<VideoCreateIn>({ channelUlid, title: '', content: '' })
```

## ハンドラー

- `useState` の下に、JSX で使う順に並べる。対になるもの（`handlePrev` と `handleNext`、`handleOpen` と `handleClose`）と関連するもの（`handleEndsOn` と `handleEndsOnClear`、`handlePublish` と `handlePublishedAt`）は、使う順より優先して隣に置く
- 1行のハンドラーを先に続けて並べ、複数行のハンドラーはその下に置く。複数行のものが1行のものの間に入らないようにする
- 1行のハンドラーは、`router.push` を呼ぶもの（`handleBack`・`handleRouter` など）、真偽値を切り替えるもの、ほかの順に並べる。真偽値は、状態を切り替えるもの（`handleModal`）を先に、値を切り替えるもの（`handleLimited`・`handlePublish`）をその次に置く。値を切り替えるものは BE の定義順にする（`handleAdShown`・`handlePromotion`、`handleLimited`、`handlePublish`）。対や関連は、真偽値のまとめより優先する。相手が真偽値でないとき（`handlePublish` と `handlePublishedAt`）は、真偽値の最後に置いて相手を続ける。値段まわり（`handlePrice` と `handleCommercial`）は、真偽値でも上に出さず、そのまま続ける
- ハンドラーが別のハンドラーを呼ぶときは、呼ばれる側の下に置く。使う側が下。1行でも複数行でも同じ
- `handleForm` は、ハンドラーの中で最後に置く

```typescript
const handleLimited = () => setValues({ ...values, isLimited: !values.isLimited })
const handlePublish = () => setValues({ ...values, isPublished: !values.isPublished })

const handleSale = () => {
  const sale = isSale ? { saleStatus: SaleStatus.Free, price: 0 } : { saleStatus: SaleStatus.OnSale }
  setValues({ ...values, ...sale })
  setIsSale(!isSale)
}

const handleForm = async () => {
  ...
}
```

## JSX を入れる変数

- 複数の所で使うものと、複数行の大きなもので変数のほうが読みやすいものは、変数に入れてよい
- 変数は最後の `return` の直前に置く。早い `return` でも使うものは、その `return` の前に置く
- 1回しか使わない小さなものは、変数にせず JSX に直接入れてよい
- 同じ props に渡すものは書き方をそろえる。`Main` の `button` は `const button` に入れ、`button={button}` で渡す。`AnalyticsSection` の `head` は直接入れる

```typescript
const button = <Button color="blue" size="s" name={t('status.back')} onClick={handleBack} />

if (!isPlan || !data) {
  return (
    <Main title="Analytics" button={button}>
      <PlanHint text={t('error.analyticsPlanRequired')} />
    </Main>
  )
}

return (
  <Main title="Analytics" button={button}>
    ...
  </Main>
)
```

## const の並び

- 1行の `const` は続けて置く。複数行の `const` が間に入るときは、前後の変数に依存しないなら、1行のまとまりの上に出す
- 値と関数（ハンドラーなど）の間は、どちらも2つ以上あるときだけ空行で分ける。どちらかが1つなら空行を入れない
- hooks のまとまりと、値・関数・ハンドラーの間は、空行で分ける。`useSuspenseQuery` で取るページの入口の `index.tsx` は、「データ取得」の節に従う

```typescript
const labels = WEEK_DAYS.map((_, i) => {
  const date = toDate(MONDAY)
  date.setDate(date.getDate() + i)
  return date.toLocaleDateString(i18n.language, { weekday: 'short' })
})

const averages = totals.map((total) => Math.round(total.sum / (total.days || 1)))
const best = averages.indexOf(Math.max(...averages))
const title = t('manage.analytics.weekday')
```

## メモ化

- `useCallback`・`useMemo` は書かない。React Compiler がメモ化する
- 書くのは、`useEffect` の依存配列に入れる関数（`exhaustive-deps` が求める）と、コンパイルされないファイルだけ
- `@babel/core` は 7 系にする。8 系では、Compiler 1.0 が props の分割代入の既定値（`const { a = 1 } = props`）をコンパイルせず、そのコンポーネントを黙って飛ばす
- ほかの hooks を呼ばないカスタム hooks は、Compiler が飛ばすので、戻り値の関数に `useCallback` を書く（`useImpression`）。値を返す hooks で、外すとメモ化が弱くなるものも残す（`useMessageLinks`）
- 外してよいかは、`vite build` の出力を外す前と比べて確かめる
- 書くときは hooks に入れず、ハンドラーとして並べる

## 非同期処理

- 結果は `const ret = await xxx()` で受け、`if (ret.isErr())` で失敗を先に扱う
- ローディングの状態は `useLoading` で管理する

## データ取得（TanStack Query）

ページを開くときのデータの取得は `useSuspenseQuery` で行う。

### ルーティング

- URL とページの対応は `src/lib/routes.tsx` の1ファイルにまとめ、ページを足すときは `page()` を1行足す
- ルートは `components/pages/` の `index.tsx` を `lazyRouteComponent` で読み込むだけにする
- ページを足したら `infra/aws/prod/products/myus/frontend/ogp.js` の `ROUTES` にも足す。足し忘れると本番で 404 になる
- 動的なパスパラメータは `$ulid` のように `$` で始める
- 新しい一覧の画面を足したら、BE の `adapter/inbound/sitemap/convert.py` の `STATIC_PATHS`、`vite.config.ts` の `staticPageTitles`、`infra/aws/prod/products/myus/frontend/ogp.js` の `STATIC` にも足す
- 画面遷移では言語を付けずにパスを書く。表示中の言語が付く

```typescript
page('/manage/video', () => import('components/pages/manage/video'), manageVideosLoader),
page('/manage/video/$ulid', () => import('components/pages/manage/video/edit'), manageVideoLoader),
```

| やりたいこと | 書き方 |
| --- | --- |
| 画面遷移 | `` router.push(`/media/video/${ulid}`) `` |
| クエリ文字列付きの画面遷移 | `router.push({ pathname: '/media/video', query: { search: name } })` |
| 今のページのクエリ文字列だけ変える | `router.push({ pathname: router.pathname, query: { ...router.query, page: 2 } })` |
| 履歴に残さない画面遷移 | `router.replace('/')` |
| 外部 URL への遷移 | `router.push('https://...')` |
| URL のパラメータ・クエリ文字列 | `String(router.query.ulid ?? '')`。`?.toString()` や `String(router.query.ulid)` にしない |
| 今のパス / 表示中の言語 | `router.pathname` / `router.locale` |
| 戻る・再読み込み | `router.back()`・`router.reload()` |
| 戻れる履歴があるか | `router.canBack()` |
| 表示中の言語を付けた絶対 URL | `router.buildUrl('/media/chat/...')` |

### ページの index.tsx

- `useSuspenseQuery(xxxQuery(...))` で取ったデータを `view.tsx` に props で渡すだけにする。`data` が `undefined` になる場合は書かない
- 取得中の表示は `defaultPendingComponent` の `Status/Loading`、エラーの表示は `defaultErrorComponent` の `Status/RouteError` に任せる。ページごとに判定しない
- エラーの画面は `Status/RouteError` と `Status/Check` が `ApiError.type` で出し分ける。`status` を見るのは、500 の画面の判定と再試行の `shouldRetry` だけ
- ログインしているかを確かめるだけのページは `useSuspenseQuery(userQuery())` を呼ぶだけにする

```typescript
export default function ManageVideoEditPage(): React.JSX.Element {
  const router = useRouter()
  const ulid = String(router.query.ulid ?? '')

  const { data: channels } = useSuspenseQuery(channelsQuery())
  const { data: categories } = useSuspenseQuery(categoriesQuery())
  const { data } = useSuspenseQuery(manageVideoQuery(ulid))

  return <ManageVideoForm channels={channels} categories={categories} data={data} />
}
```

- `useSuspenseQuery` は1行で書く。180文字を超えるものは Prettier に任せる
- 結果は `const { data: channels } = ...` のように、`view.tsx` の props 名と同じ名前の変数に入れる
- 一覧・詳細・編集のページの主となるクエリは `data` と名付ける
- 主となるクエリが無い作成の画面や、複数の種類のデータを並べる画面は、扱うものの名前を付ける: `channels`・`categories`・`mypage`・`profile`・`user`・`userpage`
- 補助のクエリを先に、主となるクエリを後に書く
- `return` の前に空行を入れる。`router` などの準備と `useSuspenseQuery` の間には空行を入れない。`useSuspenseQuery` が2行以上続くときと、結果から次の引数を作るときは、そのまとまりの上に空行を入れてよい。まとまりの中には入れない
- `view.tsx` に渡す props は、`useSuspenseQuery` で取ったものを書いた順に先に並べ、そのあとに `page`・`ulid` などの URL から作った値を並べる。`view.tsx` の `interface Props` と `const { ... } = props` も同じ順にする

### クエリとローダー

- `queryFn` は `lib/query/client` の `toQuery` で API の関数を包む
- `queryKey` は `lib/query/keys.ts` の `queryKeys` に、先頭から細かくなる順で定義する
- `queryKeys` と `queryOptions` の名前は、一覧を複数形 `manageVideos`・`manageVideosQuery`、詳細を単数形 `manageVideo`・`manageVideoQuery` にする。一覧と詳細をまとめて `invalidateQueries` するキーは `All` を付ける: `manageVideoAll`
- `lib/query/options.ts` の `queryOptions` には `refetchOnMount: false` を含める。これを `lib/query/loaders.ts` の `xxxLoader` とページの `useSuspenseQuery` で共有し、`routes.tsx` に `page('/path', () => import(...), xxxLoader)` で登録する
- ローダーは `queryClient.query(xxxQuery(...))` で取る
- ローダーは取得の失敗を `.catch(noop)` で握りつぶさない
- 表示を待たないデータだけは、ページで `useQuery` を使い、ローダーでは `.catch(noop)` を付ける: ユーザーページの投稿・Quip・シリーズ・プレイリスト・広告、メディア詳細の全体広告、一覧の絞り込みのカテゴリ
- 閲覧数の加算など、遷移のたびに1回だけ行う処理は `queryFn` ではなく `xxxLoader` の中で呼ぶ
- チャットのスレッドとメッセージの URL は `chatThreadLoader` で取り、閲覧数を加算しない。加算は `chatLoader` だけで行う
- 取得したデータは、`useState` の初期値に使う作成・編集のフォームでもそのまま使う

### キャッシュ

- `staleTime` は 0 で、ページを開くたびに最新を取る
- 更新のあとにほかのページへ移るときは `invalidateQueries` を呼ばない。同じページに残って表示を新しくするときだけ、そのページのキーを `invalidateQueries` する
- ログイン・ログアウト・退会のキャッシュの削除は `UserProvider` とログイン画面だけで行う

## 多言語対応（i18n）

画面に出す固定の文言は、コードに直接書かず翻訳ファイルに書く。

### 翻訳ファイル

- `src/lib/i18n/locales/{ja,en}/common.json` に、日本語と英語を同じキーで書く。ファイルは分けない
- 画面ごとの文言はエリア名のキーの下にまとめる: `setting.profile.title`。複数のエリアで使う文言はトップレベルに置く: `status.back`
- キーは camelCase
- 文中に値を入れるときは `{{name}}` で補間し、文字列をつながない
- 英語の単数・複数形は `_one`・`_other`

### 使い方

```tsx
const { t } = useTranslation()
<Main title={t('setting.profile.title')}>
```

- トーストの文言は `Fetch`・`FetchError` の値をそのまま `handleToast` に渡す。`useToast` の中で翻訳する
- API のエラーは、トーストでは `handleToast(errorMessage(ret.error, FetchError.Xxx), true)`、画面に出すときは `handleError(FetchError.Xxx, ret.error.message)` と書く。BE は `message` を i18n のキー `error.*` で返し、`useToast`・`useApiError` が翻訳する
- BE がエラーの文言を増やしたら、同じキーを `error` の下に ja・en とも足す
- `error` のキーは短い camelCase にする。「対象 → 動作 → 状態」の順で、文脈で分かる対象と動作は省く。対象は [ubiquitous.md](ubiquitous.md) のコードの言葉にする。状態は次から選ぶ

| 状態 | 意味 | 例 |
|---|---|---|
| `NotFound` | 見つからない | `channelNotFound` |
| `PlanRequired` | 今のプランでは使えない | `seriesPlanRequired` |
| `Required` | 入力が要る | `adRegionsRequired` |
| `Invalid` | 形式が違う | `emailInvalid` |
| `Range` | 数が範囲の外 | `chatPriceRange` |
| `Limit`・`TooLong`・`TooLarge` | 上限まで来た・長すぎる・大きすぎる | `playlistLimit`・`adVideoTooLong`・`fileTooLarge` |
| `Mismatch`・`Wrong`・`Taken` | 一致しない・違う・既に使われている | `emailMismatch`・`passwordWrong`・`usernameTaken` |
| 動詞 + `Self` | 自分には行えない | `followSelf`・`purchaseSelf` |
| 過去分詞 | 既に済んでいる | `purchased`・`joined` |
| `Closed`・`Expired`・`Locked` | 締め切った・期限を過ぎた・止めている | `pollClosed`・`linkExpired`・`loginLocked` |
| 動詞 + `Failed` | 処理に失敗した | `commentCreateFailed` |

- 日時の表示は `useDatetime` の `formatDatetime`・`formatDate`・`formatTimeAgo` を使う
- 金額の表示は `utils/functions/price.ts` の `formatPrice(amount, currency, i18n.language)` を使う。通貨記号を直書きしない
- 金額は最小単位の整数で持つ。入力の欄には通貨の単位で入れてもらい、`priceAmount(text, currency)` で最小単位にする。欄に出すときは `priceText(amount, currency)`
- 性別は ``t(`gender.${gender}`)``、都道府県の選択肢は `prefectures` の `key` から ``t(`prefecture.${key}`)`` で作る。保存する値は日本語のまま
- ユーザーが入れた内容や、作品のタイトル・カテゴリ名は翻訳しない

## 日付と日時

### 型

- 日付と日時は、出力も入力も `Date` にする。API にも `DateSelect` にも `Date` のまま渡す
- 文字列は `toDate(x)`、今の日時は `toDate()`、分を切り捨てた今の日時は `datetimeHour()` で作る
- 日付だけを比べるときは `dateLocal(x) <= dateLocal()` のように `dateLocal` を使う

### 入力

日付と日時は `components/parts/Input/DateSelect` で入れる。範囲は `mode`、時刻まで入れるかは `isTime` で決める。

| Props | 範囲 | 例 |
| --- | --- | --- |
| `mode="past"` | 今日から120年前まで | 誕生日 |
| `mode="future"` | 今日から5年後まで | 期限・販売の締め切り |
| `mode="future" isTime` | 今から5年後まで。分は5分ごと | 公開日時・投票の締め切り |

ほかの日付より後にできないときは `maxDate` を渡す。`maxDate` の日は選べる。何日か前までにするときは `daysBefore` を使う。

```tsx
<DateSelect value={values.saleEndsOn} mode="future" maxDate={saleMaxDate} onChange={handleSaleEndsOn} onClear={handleSaleEndsOnClear} />
```

### 公開日時

- 作成の画面の初期値は `datetimeHour()` にする。`toDate()` にしない
- 編集の画面では、公開日時を過ぎていたら入力欄を `disabled` にする: `disabled={!(toDate(publishedAt) > toDate())}`

## ボタンとバッジ

- お金と AI の最終的な決定のボタンは紫 `purple` にする。例: 購入する・申し込む・AI の結果の反映。画面を移るだけのボタンと保存は紫にしない。ただし「ユーザーページ」へ移るボタンは紫にする。メンバーシップのボタンは金 `gold` にする
- 四角い文字のボタンは `Button`、丸い小さな印は `Badge` を使い、自前の `<button>` と専用の CSS を書かない
- 待っている間は、文字を変えず、`Button` の `loading` で見せる
- 置き換えないもの: 文字のリンクの形・全幅の「もっと見る」の帯・アイコンだけのボタン・動画の上のボタン・チップ。迷ったら聞く

## 購入の確認

- 支払の確認は、どれも `widgets/PurchaseModal` で出す。画面に置くボタンに値段は書かず、値段はモーダルに出す。メンバーシップは `widgets/Paywall/Membership` のままにする

## 全画面

- 全画面はブラウザの Fullscreen API を使う。見本は `widgets/ImageViewer` と `widgets/Video/Skin`
- Fullscreen API が無い端末と、スマホの縦向きの固定した画像・漫画は、画面いっぱいに重ねて出す
- 重ねて出した表示は、戻る操作で閉じる。履歴は `useRouter` の `pushOverlay` で足す
- スマホでは、横長の動画と画像だけを横向きにする。縦長のものと漫画は回さない

## アイコン

- `parts/Icon/` のアイコンは Bootstrap Icons の SVG をそのまま使い、`d` を公式と変えない。名前は https://icons.getbootstrap.jp/ で探す
- 公式に同じ意味が無いものだけ独自にし、`scripts/check-icons.mjs` の `ORIGINAL` に部品の名前を足す: `Theater`・`Note`・`Badge`・`Layers`・`CheckBox`・`Hires`・`SkipTrack`・`FilterLeft`・`Sort`・`Repost`
- 公式と違う形は `pnpm check` が落とす
- 塗りと線の両方があるアイコンは、引数 `isFill` で切りかえる。初期値は線
- 閉じるは × の `ButtonClose`、削除はゴミ箱の `ButtonTrash`。貼ったリンクや画像を外すだけの × は `ButtonClose` のまま
- 線の太さだけ、`d` を変えずに `stroke` を足して合わせている。これは特殊対応なので、勝手に直さず、そろえ直さない。変えるときは先に聞く。対象と値は [styleguide.html](styleguide.html) の「アイコン」に書く
- 線の太さを変えたいアイコンは、数を直接渡さず、引数 `weight` を持たせる。種類は `normal`（初期値）と、`medium`・`bold`・`thin` から要るもの。数は部品の中の `STROKE` に閉じ込める。見本は `Fullscreen`

## スタイル

[css.md](css.md) に従う。

## リンターチェック

コードを書いたら `pnpm check` を実行し、ESLint・stylelint・`tsc --noEmit` のエラーを0件にする。

- 書き方・import の並び・依存方向・CSS・翻訳ファイルのキーなどは、`eslint.config.mjs`・`stylelint.config.mjs`・`scripts/check-locales.mjs`・`scripts/check-routes.mjs` が検出する。ここには書かない
