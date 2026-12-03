# worktree の片付け

要らなくなった git worktree とローカルのブランチを、ユーザーに確かめずに消します。残すのは、マージされていない PR のブランチと、本体のチェックアウトで開いているブランチだけです。

## 実行手順

### 1. 一覧を取る
本体のチェックアウトで、次を順に実行する。

- `git fetch -q --prune origin` - リモートのブランチの状態を最新にする
- `git worktree prune` - フォルダがもう無い worktree の記録を消す
- `git worktree list --porcelain` - 残っている worktree の場所・ブランチ・locked かどうかを取る
- `gh pr list --state open --json number,headRefName` - 開いている PR のブランチ

一覧の1つ目は本体のチェックアウトなので、対象から外す。

### 2. worktree を消す
本体以外の worktree は、開いている PR のブランチを開いているものを除いて、すべて消す。locked が付いていても、作業中の変更や未追跡のファイルがあっても消す。

消す前に、次で中身を見て、結果の表に書く。`<path>` は worktree の場所。

- `git -C <path> status --porcelain` - 作業中の変更とまだ Git に入っていないファイル
- `git -C <path> log --oneline origin/main..HEAD` - main に無いコミット

```zsh
git -C "${WT}" checkout -- .
git -C "${WT}" clean -fd
git worktree unlock "${WT}"
git worktree remove "${WT}"
```

- `--force` は付けず、先に変更を捨ててから消す。locked でないときの `unlock` の失敗は気にしない
- 今このセッションがいる worktree は、ExitWorktree の remove で消す
- `.env.local` のような Git の管理外のファイルは、worktree と一緒に消えてよい

### 3. ローカルのブランチを消す
本体のチェックアウトで、ローカルのブランチを調べる。

- `git for-each-ref --format='%(refname:short) %(objectname)' refs/heads` - ローカルのブランチと、その先頭のコミット
- `gh pr list --state merged --limit 3000 --json number,headRefName,headRefOid` - マージ済みの PR と、その PR の最後のコミット。1本ずつ聞かずにまとめて取り、手元で `headRefName` で突き合わせる

次のどれにも当たらないブランチは、すべて `git branch -D "${B}"` で消す。PR が無いブランチや `worktree-*` のブランチも消す。

- `main`
- 本体のチェックアウトで今開いているブランチ
- 開いている PR のブランチ
- まだ残っている worktree で開いているブランチ

PR は squash でマージされるので、`git branch -d` ではマージ済みと見なされない。そのため `-D` を使う。

#### 中身を見る
消す前に、main に無いコミットを `git log --oneline origin/main..${B}` で見て、何を消したかを結果の表に書く。

- マージ済みの PR の `headRefOid` と先頭が同じなら、中身は main に入っている
- 違うときは `git cherry origin/main "${B}"` を見る。`-` は同じ変更が main にある
- `+` のコミットは、同じタイトルの PR がマージ済みか、変えた行が main にあるかを見る。main で後から書き換わった古い文かは `git log -S` で分かる
- main に無い新しそうな変更が残っていても消し、表にそう書く

### 4. 結果を伝える
次の表で伝える。

| worktree・ブランチ | 扱い | 理由 |
|---|---|---|
| `.claude/worktrees/xxx` | 消した | PR #1234 がマージ済みで、変更なし |
| `.claude/worktrees/yyy` | 消した | locked。作業中の変更は、main で後から書き換わった古い docs だった |
| `.claude/worktrees/zzz` | 残した | 開いている PR #1240 のブランチ |
| `front_fix_www` | 消した | PR #1220 のあとに足したコミットは、同じ変更が main にある |
| `worktree-aaa` | 消した | worktree を作ったときのブランチで、main に無いコミットは 0 |

最後に `git worktree list` の結果を添える。

## 守ること
- 本体のチェックアウトの作業ツリーと、本体で開いているブランチには触らない
- 開いている PR のブランチは消さない
- リモートのブランチは消さない
