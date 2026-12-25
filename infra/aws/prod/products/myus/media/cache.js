// オリジンが 400 以上を返す応答ではこの関数は呼ばれないので、エラーはブラウザに覚えさせない
function handler(event) {
  var response = event.response;

  // ファイル名は保存のたびに新しくなり、同じ URL の中身は変わらない
  if (!response.headers["cache-control"]) {
    response.headers["cache-control"] = { value: "public, max-age=31536000, immutable" };
  }

  return response;
}
