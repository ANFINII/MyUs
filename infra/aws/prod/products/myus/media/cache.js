function handler(event) {
  var response = event.response;

  if (!response.headers["cache-control"]) {
    response.headers["cache-control"] = { value: "public, max-age=31536000, immutable" };
  }

  return response;
}
