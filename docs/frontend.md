# フロントエンド開発ルール

## TypeScript

- any型は使用しない
- すべての関数の引数・戻り値に型を定義する
- `undefined`/`null`の可能性がある値は`?.`や`??`でチェックする
- console.logは使用しない（エラーはサイレント処理またはUI通知）
- ISO で決まっているコードは、enum の値を ISO の書き方にする（`Country.Jp = 'JP'`・`Locale.Ja = 'ja'`）。値は BE と同じにする

### 無いかもしれない値

FE では、値が無いことを`undefined`の1つで表す。`null`は使わない。

**型は`?:`で書く**

あるときと無いときがある項目は、`| null`を付けずに`?`を付ける。無いときの値は`undefined`になる。

```typescript
// よい
product?: Product

// だめ
product: Product | null
```

**BE から届いた`null`は自動で消える**

BE は、値が無いときに`null`を返す。FE は受け取った直後に、`lib/axios`の中で項目の名前を変える`snakeCamel`を通す。このとき、値が`null`の項目は取り除く。

```typescript
// BE から届いた値
{ "title": "記事", "product": null }

// FE が受け取った後の値。product の項目が無くなる
{ title: '記事' }
```

そのため、`detail.product`を読むと`undefined`になり、型の`product?: Product`と合う。

**有るかどうかは短く書く**

無いときの値は`undefined`なので、`!`や`&&`で短く判定する。`null`と比べると、`undefined`は`null`ではないので、値が有ると間違えて判定する。

```typescript
// よい
if (!product) return
{product && <Paywall product={product} />}
const isSale = !!product

// だめ
if (product === undefined) return
if (product !== null) { ... }
```

ただし、数値・文字列・真偽値の項目は`0`・`''`・`false`も値として有りうる。短く書くと、それらも「無い」と判定してしまうので、`undefined`と比べる。

```typescript
// count?: number のとき。0 も値として扱いたい
if (count !== undefined) { ... }
```

**BE に「値が無い」を送るときは`null`にする**

BE の入力の型には初期値を付けないので、項目を送らないと BE はエラーにする。値が無いことを伝えたい項目は、`null`を入れて送る。FE の型は`?:`のままにし、`api/`の関数の中で`?? null`にする。

```typescript
// FE の型
period?: string

// api/ の関数。period が無いときは null を送る
camelSnake({ ...request, period: request.period ?? null })
```

**`useState`は対象外**

`useState<User | null>(null)`のように、画面の状態の型引数に書く`| null`は、この決まりに含めない。

## React

- 関数コンポーネントのみ使用
- コンポーネント名はPascalCase、関数はcamelCase
- カスタムフックは`use`プレフィックス
- Propsは分割代入せず`props`で受け取り、内部で展開する
- `interface Props`は`export default function`の直前に定義する

```typescript
interface Props {
  value: string
  onChange: (value: string) => void
}

export default function Component(props: Props): React.JSX.Element {
  const { value, onChange } = props
}
```

他の型定義（ユニオン型・補助型など）は`interface Props`より上に書く。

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

## 命名規則

| 対象 | 規則 | 例 |
|------|------|-----|
| Props型 | `Props`のみ | `interface Props {}` |
| 状態変数 | `[value, setValue]` | `[count, setCount]` |
| イベントハンドラー | `handle${Event}` | `handleSubmit` |
| boolean変数 | `is${State}` | `isLoading`, `isOpen` |

## 日付と日時の型

型の日付と日時は、出力も入力も `Date` にする。API にも入力欄 `DateSelect` にも、`Date` のまま渡して受け取る。今日の日付は `dateLocal()`、分を切り捨てた今の日時は `datetimeHour()` で作る。文字列は `toDate(x)` にし、今の日時は `toDate()` で作る。`new Date` は年月日を別々に渡して組み立てるときだけ使う。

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

作る画面の初期値は、今の時刻の分を切り捨てたものにする。

```tsx
// よい例
const [values, setValues] = useState<VideoIn>({ ...values, publishedAt: datetimeHour() })
<DateSelect value={values.publishedAt} mode="future" isTime onChange={handlePublishedAt} />

// だめな例
const [values, setValues] = useState<VideoIn>({ ...values, publishedAt: toDate() })
```

編集の画面では、公開日時を過ぎていたら入力欄を `disabled` にする。

```tsx
const isPublishedAtEdit = toDate(publishedAt) > toDate()
<DateSelect value={values.publishedAt} mode="future" disabled={!isPublishedAtEdit} isTime onChange={handlePublishedAt} />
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
const [user, setUser] = useState<User | null>(null)
```

- useState は、ほかの hooks の下に置く。その中では、数・真偽値・文字列・enum などの値の型を先に、オブジェクトの型をその下に置く。同じ型どうしは近くにまとめる。`avatarFile`・`avatarPreview` のように組になっているものは、型が違っても離さず今の並びのまま置く。画面の主な値 `const [values, setValues] = useState<XxxIn>` は一番下に置く

```typescript
// よい例
const { error, validate } = useRequired()
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
const [video, setVideo] = useState<File>()
const [values, setValues] = useState<VideoIn>({ channelUlid, title: '', content: '' })

// だめな例
const [values, setValues] = useState<VideoIn>({ channelUlid, title: '', content: '' })
const [video, setVideo] = useState<File>()
const [isUploading, setIsUploading] = useState<boolean>(false)
const [percent, setPercent] = useState<number>(0)
```

## インポート順序

`eslint.config.mjs` の `import/order` で決まっていて、`pnpm check` で検出する。

```
1. React関連
2. 外部ライブラリ
3. lib → types → api → utils
4. components/hooks → components/provider → components/layout
5. components/parts → components/widgets → components/pages
6. 同じフォルダのファイル（スタイルなど）
```

## 非同期処理

- API呼び出しは`async/await`で記述する
- エラーハンドリングは`Result`型（`isErr()`）パターンで行う
- ローディング状態は`useLoading`フックで管理する
- ページ表示時のデータ取得は「データ取得（TanStack Query）」に従う

## データ取得（TanStack Query）

ページ表示時のデータ取得は、TanStack Queryの`useSuspenseQuery`でクライアント側から行う。

### ページの構成

- URLとページの対応は`src/lib/routes.tsx`の1ファイルにまとめる（TanStack Routerのコードベースのルーティング）。ページを追加するときは、該当する領域に`page()`を1行追加する
- ルートは`components/pages/`のページのフォルダ（`index.tsx`）を`lazyRouteComponent`で読み込むだけにする（表示するときに読み込まれる）
- ルーターの機能は `useRouter`（`components/hooks/useRouter`）を通して使う。コンポーネントから `@tanstack/react-router` や `window.location` / `window.history` を直接使わない。ルーターのライブラリを置き換えるときに、`useRouter` とルーターの設定だけを直せばよいようにするため。例外はルーターの設定（`lib/`）・レイアウト（`layout/PageLayout` の `Outlet`）・hooks（`usePageLoading` の `useRouterState`）

| やりたいこと | 書き方 |
| --- | --- |
| 画面遷移 | `` router.push(`/media/video/${ulid}`) `` |
| クエリ文字列付きの画面遷移 | `router.push({ pathname: '/media/video', query: { search: name } })` |
| 今のページのクエリ文字列だけ変える | `router.push({ pathname: router.pathname, query: { ...router.query, page: 2 } })` |
| 履歴に残さない画面遷移 | `router.replace('/')` |
| 外部 URL への遷移 | `router.push('https://...')` |
| URL のパラメータ・クエリ文字列（`$ulid`、`?search=`） | `router.query.ulid`、`router.query.search`。文字列にするときは `String(router.query.ulid ?? '')` と書く（`?.toString()` は使わない。`String(router.query.ulid)` だけだと、無いときに `'undefined'` になる） |
| 今のパス（言語の接頭辞は含まない） / 表示中の言語 | `router.pathname` / `router.locale` |
| 戻る・再読み込み | `router.back()`・`router.reload()` |
| 戻れる履歴があるか | `router.canBack()` |
| 表示中の言語を付けた絶対 URL | `router.buildUrl('/media/chat/...')` |

- 英語版（`/en/...`）は、ルーターの `rewrite`（`src/lib/router.ts`）で URL の先頭の言語を取り除いてからルートに当てる。画面遷移では言語を付けずにパスを書けば、表示中の言語が自動で付く
- 動的なパスパラメータは`$ulid`のように`$`で始める

```typescript
// src/lib/routes.tsx
page('/manage/video', () => import('components/pages/manage/video'), manageVideoListLoader),
page('/manage/video/create', () => import('components/pages/manage/video/create'), manageCreateLoader),
page('/manage/video/$ulid', () => import('components/pages/manage/video/edit'), manageVideoEditLoader),
```

- ページの`index.tsx`は、`useSuspenseQuery(xxxQuery(...))`で取ったデータを`view.tsx`にpropsで渡すだけにする。データが取れるまで描画を待つので、`data`が`undefined`になる場合を書かなくてよい
- 取得中の表示はrouterの`defaultPendingComponent`（`Status/Loading`の`PageLoading`）、エラーの表示は`defaultErrorComponent`（`Status/RouteError`）に任せる。ページごとに取得中・エラーを判定しない
- ページ遷移の前にデータを取るルートは、`lib/query/options.ts`の`queryOptions`（`refetchOnMount: false`を含める）を、`lib/query/loaders.ts`の`xxxLoader`（`queryClient.query(xxxQuery(...))`）とページの`useSuspenseQuery(xxxQuery(...))`で共有し、`lib/routes.tsx`では`page('/path', () => import(...), xxxLoader)`の1行で登録する
  - 取得が終わるまで前のページを表示したまま、ヘッダーのバーで待つ。何秒かかっても画面全体のスピナーは出さない。最初にサイトを開いたときだけ、1秒を超えると`PageLoading`を出す
  - ローダーは取得の失敗を握りつぶさない（`.catch(noop)`を付けない）。失敗するとルートのエラー表示になる。握りつぶすと、ページの`useSuspenseQuery`が同じリクエストをもう一度送るため（`prefetchQuery`・`fetchQuery`・`ensureQueryData`は非推奨のため使わない）
  - 表示を待たないデータ（ユーザーページの投稿・広告など、後から出すもの）だけは、ページで`useQuery`を使い、ローダーでは`.catch(noop)`で握りつぶす
  - 閲覧数の加算など、遷移のたびに1回だけ行う処理は`queryFn`ではなく`xxxLoader`の中で呼ぶ（`queryFn`は再試行で複数回呼ばれる）
  - チャットのスレッド（`/media/chat/$ulid/thread/$messageUlid`）は`chatThreadLoader`で詳細だけを取り、閲覧数は加算しない（加算はチャットの`chatDetailLoader`だけ）
- エラー時の画面は`Status/RouteError`（中で`Status/Check`）が`ApiError.type`（BEの`ErrorOut.type`）で出し分ける。`status`を見るのは、500画面の判定（nginx等が返したエラー・ネットワークエラーは`type`を持たない）と再試行（`shouldRetry`）だけにする
- ログインしているかを確かめるだけのページは、`useSuspenseQuery(userQuery())`を呼ぶだけにする（ログインしていなければ401の画面になる）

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

### useSuspenseQuery の書き方

- `queryFn`は`toQuery`（`lib/query/client`）でAPI関数を包む（`Result`型をthrowに変換し、`error`を`ApiError`型として扱うため）
- `queryKey`は`lib/query/keys.ts`の`queryKeys`に定義する（`invalidateQueries`で前方一致させるため、配列の先頭から粒度が細かくなるようにする）
- `queryKeys`と`queryOptions`の名前は、取得関数（`getVideos`・`getVideo`）に合わせて一覧を複数形（`manageVideos`・`manageVideosQuery`）、詳細を単数形（`manageVideo`・`manageVideoQuery`）にする。一覧と詳細をまとめて`invalidateQueries`するキーは`All`を付ける（`manageVideoAll`）
- 1行で書く。180文字（`printWidth`）を超えるものはPrettierの折り返しに任せる
- `useSuspenseQuery`の結果は`const { data: channels } = ...`のように、`view.tsx`のprops名と同じ名前の変数に入れる
- 一覧・詳細・編集ページの主となるクエリは`data`と名付ける（`datas`・`mediaHome`のような個別の名前にしない）
- 主となるクエリが無いページ（作成画面）や、複数の種類のデータを並べて扱うページ（設定画面・ユーザーページ等）は、扱うものの名前を付ける（`channels`・`categories`・`mypage`・`profile`・`user`・`userpage`等）
- 補助的なクエリ（チャンネル一覧・カテゴリ一覧等）を先に、ページの主となるクエリを後に書く
- `index.tsx`の関数の中は、`return`の前に空行を入れる。`router`・`params`などの準備と`useSuspenseQuery`の間には空行を入れない。ただし`useSuspenseQuery`が2行以上続くとき、または`useSuspenseQuery`の結果を使って次の`useSuspenseQuery`の引数を作るとき（管理画面の一覧の`channels` → `channel`・`params` → `data`）は、そのまとまりの上に空行を入れてよい（まとまりの中には入れない）
- `view.tsx`に渡すpropsは、`useSuspenseQuery`で取ったものを書いた順（補助的なもの → 主となる`data`）に先に並べ、そのあとに`page`・`ulid`などURLから作った値を並べる（例: `channels` → `data` → `page`）
- `view.tsx`の`interface Props`と`const { ... } = props`も、`index.tsx`で渡す順に並べる

### 用途別のルール

| 用途 | ルール |
|------|------|
| 取得データを`useState`の初期値に使う（作成・編集フォーム） | そのまま使う（`loader`が遷移のたびに最新を取ってから表示するため、古いキャッシュでフォームが初期化されない。5分以内に同じページへ戻ったときも待つように、`lib/router.ts`で`defaultStaleReloadMode: 'blocking'`にしている） |
| ページ送り・検索等で`queryKey`が変わる一覧 | `keepPreviousData`は使わない（URLのクエリが変わると`loader`が動き、前のページを表示したまま待つ） |

### キャッシュ

- `staleTime: 0`のため、ページを開くたびに最新を取得する。更新処理のたびに`invalidateQueries`を呼ぶ必要はない
- ログイン・ログアウト・退会時のキャッシュ削除は`UserProvider`とログイン画面で行っているため、個別のページでは不要
- 全ページがクライアント側で取得する

## 多言語対応（i18n）

画面に表示する固定の文言は、コードに直接書かず、翻訳ファイルに書く。

### 翻訳ファイル

- `src/lib/i18n/locales/{ja,en}/common.json` に、日本語と英語を同じキーで書く（ファイルは分けない）
- 画面ごとの文言は、エリア名のキーの下にまとめる（例：`setting.profile.title`、`manage.form.title`）。複数のエリアで使う文言はトップレベルに置く（例：`status.back`、`fetch.save`）
- キーは camelCase で書く
- キーの型は日本語の JSON から作られるため、存在しないキーは型エラーになる。英語の JSON にも同じキーを必ず追加する
- 文中に値を入れるときは `{{name}}` で補間する（文字列連結で組み立てない。語順が言語で変わるため）
- 英語の数による変化（単数・複数形）は `_one` / `_other` を使う

### 使い方

```tsx
const { t } = useTranslation()
<Main title={t('setting.profile.title')}>
```

- トースト文言は `Fetch` / `FetchError` をそのまま `handleToast` に渡す（`useToast` の中で翻訳する）
- API のエラーの `message` は i18n のキー（`error.*`）で返るので、翻訳せずにそのまま `handleToast` / `handleError` に渡す（`useToast` / `useApiError` が、i18n にあるキーなら翻訳し、無ければそのまま出す）
- BE がエラーの文言を増やしたときは、同じキーを `error` の下に ja / en とも追加する
- 日付の表示は `useDatetime` の `formatDatetime` / `formatDate` / `formatTimeAgo` を使う（表示中の言語で整形する）
- 金額の表示は `utils/functions/price.ts` の `formatPrice(amount, currency, i18n.language)` を使う（`Currency` の通貨と表示中の言語で整形する。`¥` などの通貨記号を直書きしない）
- 金額は最小単位の整数（円は1円、ドルはセント）で持ち、`float` にしない。入力の欄は通貨の単位で入れてもらい（ドルは `5.00`）、`priceAmount(text, currency)` で最小単位にする。欄に出すときは `priceText(amount, currency)`。小数の桁数は `priceDigits(currency)`
- 性別は ``t(`gender.${gender}`)``、都道府県の選択肢は `prefectures` の `key` から ``t(`prefecture.${key}`)`` で作る（保存する値は日本語のまま）
- ユーザーが入力した内容や API から返る値（投稿タイトル、カテゴリ名など）は翻訳しない

## コンポーネント設計

- 1ファイル1コンポーネント（default export）
- ロジックが複雑になったらカスタムフックに切り出す
- 1ページ = 1フォルダ（`components/pages/` の下）にし、URL と同じ階層に置く（`/media/video/$ulid` → `components/pages/media/video/detail/`）
- `index.tsx` はデータ取得（`useSuspenseQuery`）と `view.tsx` の呼び出しのみ。ルートが読み込む入口になる
- `view.tsx` にページの実装（表示・状態管理）を置く。データは props で受け取る
- そのページだけで使う scss・部品は、同じフォルダに置く。近いページで共有するもの（`Account.module.scss` など）は、共通の親フォルダに置く

```
components/pages/media/video/
  index.tsx        ← 一覧のデータ取得（/media/video）
  view.tsx         ← 一覧の表示
  detail/
    index.tsx      ← 詳細のデータ取得（/media/video/$ulid）
    view.tsx       ← 詳細の表示
```

## ディレクトリ構成の責務

| ディレクトリ | 責務 |
|------|------|
| `pages/` | 1ページ = 1フォルダ。`index.tsx` でデータ取得（`useSuspenseQuery`）、`view.tsx` でページの実装・状態管理 |
| `widgets/` | 複合コンポーネント（Modal, Card等） |
| `parts/` | 汎用UIコンポーネント（Button, Input等） |
| `hooks/` | カスタムフック |
| `layout/` | ページの枠（ヘッダー・サイドバー・フッター・`Outlet` など） |
| `provider/` | Context の Provider（`UserProvider` など） |
| `api/` | APIクライアント関数 |
| `lib/routes.tsx` | URL とページの対応（TanStack Router のルート定義） |
| `lib/router.ts` | ルーターの設定（言語の接頭辞の `rewrite` など） |
| `lib/query/` | TanStack Queryの設定（`client.ts`）・クエリキー（`keys.ts`）・`queryOptions`（`options.ts`）・ルートのローダー（`loaders.ts`） |
| `lib/i18n/` | 翻訳ファイルと i18next の設定 |
| `lib/axios/` | API の通信の設定 |
| `lib/gtm.ts` | Google Tag Manager の読み込み（本番で `VITE_GTM_ID` があるときだけ） |
| `lib/gtag.ts` | ユーザーページの GA4 の計測。マイページの測定IDに、表示・クリック・フォローを送る。本番だけ動く |
| `styles/` | グローバルな CSS と mixin（[css.md](css.md)） |
| `types/` | 型定義 |
| `utils/` | ユーティリティ関数 |

## 依存方向

`parts/` ← `widgets/` ← `pages/` の片方向のみ依存する。逆方向や同階層への依存は禁止。

`parts/` → `widgets/`・`pages/`、`widgets/` → `pages/` の import は、`eslint.config.mjs` の `import/no-restricted-paths` で検出する。

ただし、`widgets/` 内の同じフォルダ（同ファミリ）内の依存は許容する（例: `Status/RouteError` が `Status/Check`・`Status/Custom500` を使う）。

### parts は独立性を持つ

- `parts/` 配下のコンポーネントは他の `parts/` を import しない（最下層UIとしてそれ単体で動作する）
- レイアウト（縦並び・間隔等）は `VStack` / `HStack` などの parts に頼らず、自前の `<div>` + CSS（`display: flex` / `gap` 等）で実現する
- `widgets/` / `pages/` から parts を呼ぶ・複数 parts を組み合わせるのは正常な使い方

```typescript
// ❌ NG: parts/Input が他 parts に依存
import VStack from 'components/parts/Stack/Vertical'
return <VStack gap="2">...</VStack>

// ✅ OK: 自前の div + CSS
return <div className={style.box}>...</div>
// .box { display: flex; flex-direction: column; gap: 4px; }
```

#### 例外として許容されるケース

以下のパターンは「parts → parts」依存でも例外として許容する。レビュー時の判断基準にする。

1. **純粋表示用 parts への依存**: `Icon` / `Spinner` / `ExImage` 等、state を持たず描画だけする parts は他 parts から import してよい
2. **同ファミリ内の派生**: `Avatar/Link` が `Avatar` を呼ぶ、`Button/Square` が `Button` の補助 parts を共有する等、同コンポーネントファミリのサブバリアント
3. **プリミティブの取り込み**: `Input/SelectBox` が `Select` を内部で使う等、入力の部品が下位の部品を包むだけの限定依存
4. **合成 UI として例外的に parts に置く部品**: `Modal` のような汎用合成 UI で、内部にクローズ用 `Button` 等の小さな部品を含むケース（移動候補ではあるが許容）

判定は「循環依存を作らないか」「最下層 UI の独立性を本質的に壊さないか」を基準にする。

## スタイル

[SCSSコーディングルール](css.md) を参照。

## リンターチェック（必須）

コードを書いた後、必ず `pnpm check`（ESLint と `tsc --noEmit`）を実行する。

### 確認事項
1. TypeScriptエラーが0件
2. ESLintエラーが0件

