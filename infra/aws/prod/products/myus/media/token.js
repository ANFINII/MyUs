import crypto from 'crypto';
import cf from 'cloudfront';

var TOKEN = /^\/(\d+)\.([A-Za-z0-9_-]{43})(\/.+)$/;
var OPEN = /^\/(images|videos\/advertise|static)\//;

async function handler(event) {
  var request = event.request;
  var match = request.uri.match(TOKEN);

  if (!match) {
    return OPEN.test(request.uri) ? request : { statusCode: 403, statusDescription: 'Forbidden' };
  }

  var expires = match[1];
  var path = match[3];
  var index = path.lastIndexOf('/') + 1;
  var scope = path.slice(1, index) + path.slice(index).split(/[_.]/)[0];
  var secret = await cf.kvs().get('media_token_secret');
  var signature = crypto.createHmac('sha256', secret).update(expires + '/' + scope).digest('base64url');

  if (signature !== match[2] || Number(expires) < Date.now() / 1000) {
    return { statusCode: 403, statusDescription: 'Forbidden' };
  }

  request.uri = path;
  return request;
}
