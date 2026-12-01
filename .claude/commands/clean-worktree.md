# worktree の片付け

要らなくなった git worktree と、PR がマージ済みのローカルのブランチを消します。消してよいか分からないものは消さずに、確かめてから扱います。

## 実行手順

### 1. 一覧を取る
本体のチェックアウトで、次を順に実行する。

- `git fetch -q --prune origin` - リモートのブランチの状態を最新にする
- `git worktree prune` - フォルダがもう無い worktree の記録を消す
- `git worktree list --porcelain` - 残っている worktree の場所・ブランチ・locked かどうかを取る

一覧の1つ目は本体のチェックアウトなので、対象から外す。

### 2. worktree ごとに調べる
本体以外の worktree それぞれで、次を調べる。`<path>` は worktree の場所、`<branch>` はそのブランチ名。

- `git -C <path> status --porcelain` - 作業中の変更とまだ Git に入っていないファイル
- `git -C <path> log --oneline @{u}..HEAD` - まだプッシュしていないコミット。追跡先が無いときは `git -C <path> log --oneline origin/main..HEAD` で main に無いコミットを見る
- `gh pr list --head <branch> --state all --json number,state,url` - そのブランチの PR と状態

### 3. 分ける
調べた結果で、次の3つに分ける。

| 分け方 | 条件 | 扱い |
|---|---|---|
| 消す | 変更が無く、まだプッシュしていないコミットも無い。または PR がマージ済みで変更が無い | 4 で消す |
| 確かめる | locked が付いている | 別のセッションが使っている場合があるので、消さずに一覧で伝え、ユーザーが消してよいと言ったものだけ消す |
| 残す | 変更がある、またはまだプッシュしていないコミットがある | 消さずに、何が残っているかを一覧で伝える |

- 今このセッションがいる worktree も「確かめる」に入れる。消すときは ExitWorktree の remove を使う
- `.env.local` のような Git の管理外のファイルは `status --porcelain` に出ない。worktree と一緒に消えてよい

### 4. 消す
「消す」に入ったものだけ、1つずつ消す。

```zsh
git worktree remove "${WT}"
```

- `--force` は付けない。断られたら、その worktree は「残す」に移して理由を伝える
- locked のものは、ユーザーが消してよいと言ったときだけ `git worktree unlock "${WT}"` をしてから消す

### 5. ローカルのブランチを消す
本体のチェックアウトで、ローカルのブランチを調べる。

- `git branch --format='%(refname:short)'` - ローカルのブランチの一覧
- `git for-each-ref --format='%(refname:short) %(objectname)' refs/heads` - ローカルのブランチと、その先頭のコミット
- `gh pr list --state merged --limit 3000 --json number,headRefName,headRefOid` - マージ済みの PR と、その PR の最後のコミット。ブランチが多いので、1本ずつ聞かずにまとめて取り、手元で `headRefName` で突き合わせる

次の4つを満たすブランチだけ消す。

- マージ済みの PR がある
- ローカルの中身が main に入っている。先頭がマージ済みの PR の `headRefOid` と同じなら入っている。違うときは、下の「中身を見る」で確かめる
- どの worktree でも開いていない
- `main` と、本体のチェックアウトで今開いているブランチではない

```zsh
git branch -D "${B}"
```

PR は squash でマージされるので、`git branch -d` ではマージ済みと見なされない。そのため `-D` を使う。

#### 中身を見る
先頭が `headRefOid` と違うブランチは、消さずに残す前に中身を見る。`<oid>` はマージ済みの PR の `headRefOid`。

- `git merge-base --is-ancestor "${B}" "<oid>"` が通る - ローカルが PR の途中で止まっているだけなので、中身は PR に入っている
- `git log --oneline "<oid>..${B}"` - マージのあとに足したコミット
- `git cherry origin/main "${B}" "<oid>"` - 足したコミットが main にあるか。`-` は同じ変更が main にある
- `+` のコミットは、同じタイトルの PR が main に入っているか、変えたファイルが main で同じ中身になっているかを見る

どのコミットも main に入っているなら、要らないと判断して消す。main に無い変更が残っているものだけ、消さずに何が残っているかを伝える。結果の表の理由には、どう確かめたかを書く。

### 6. 結果を伝える
次の表で伝える。

| worktree・ブランチ | 扱い | 理由 |
|---|---|---|
| `.claude/worktrees/xxx` | 消した | PR #1234 がマージ済みで、変更なし |
| `.claude/worktrees/yyy` | 残した | まだプッシュしていないコミットが 2 つある |
| `front_fix_zzz` | 消した | PR #1230 がマージ済み |
| `front_fix_www` | 消した | PR #1220 のあとに足したコミットは、同じ変更が main にある |

最後に `git worktree list` の結果を添える。

## 守ること
- 本体のチェックアウトの作業ツリーとブランチには触らない
- `git worktree remove --force` と `git branch -D` を、main に入っていない変更やプッシュしていないコミットが残っているものに使わない
- リモートのブランチは消さない
