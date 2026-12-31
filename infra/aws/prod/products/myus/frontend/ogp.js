import cf from 'cloudfront'

const BOT = /Twitterbot|facebookexternalhit|Facebot|Discordbot|Slackbot|WhatsApp|TelegramBot|Applebot|Googlebot|bingbot|Pinterest|Hatena/i
const STATIC = /^\/(media\/(video|audio|blog|comic|picture|chat)|quip|menu\/(ranking|overview|guide(\/[a-z-]+)?|userpolicy|privacy|commerce))?$/
const IMAGE = /^\/ogp\/(audio|comic)\/([0-9A-Za-z]+)\.jpg$/
const PAGE = /^\/(userpage\/series|userpage\/playlist|userpage|quip)\/([0-9A-Za-z]+)$/
const MEDIA = /^\/media\/(video|audio|blog|comic|picture|chat)\/([0-9A-Za-z]+)$/

const ROUTES = [
  /^\/$/,
  /^\/userpage\/((series|playlist)\/)?[^\/]+$/,
  /^\/media\/(video|audio|blog|comic|picture|chat)(\/[^\/]+)?$/,
  /^\/media\/chat\/[^\/]+\/message\/[^\/]+$/,
  /^\/media\/chat\/[^\/]+\/thread\/[^\/]+(\/[^\/]+)?$/,
  /^\/media\/relation\/[^\/]+\/[^\/]+$/,
  /^\/quip(\/[^\/]+)?$/,
  /^\/menu\/(ranking|channel|watch-later|watch-history|followee|follower|overview|guide(\/[^\/]+)?|userpolicy|privacy|commerce)$/,
  /^\/account\/(login|signup(\/email)?|reset(\/(confirm|done))?|withdrawal(\/confirm)?)$/,
  /^\/manage(\/(channel|video|audio|blog|comic|picture|chat|advertise|series|playlist)(\/[^\/]+)?)?$/,
  /^\/manage\/advertise\/[^\/]+\/report$/,
  /^\/manage\/analytics(\/compare|\/[^\/]+\/[^\/]+)?$/,
  /^\/manage\/purchase$/,
  /^\/setting\/(profile|mypage|custom|notification)(\/edit)?$/,
  /^\/setting\/email\/(change|confirm|done)$/,
  /^\/setting\/password\/(change|change-done)$/,
  /^\/setting\/payment(\/(change|success|cancel))?$/,
]

function isRoute(uri) {
  const path = uri.replace(/^\/en(?=\/|$)/, '').replace(/\/$/, '') || '/'
  return ROUTES.some(function (route) {
    return route.test(path)
  })
}

function toApi(request, uri) {
  request.uri = uri
  cf.updateRequestOrigin({
    domainName: '${api_domain}',
    customOriginConfig: {
      port: 443,
      protocol: 'https',
      sslProtocols: ['TLSv1.2'],
    },
  })
}

function toQuery(querystring) {
  const pairs = []
  Object.keys(querystring).forEach(function (key) {
    const items = querystring[key].multiValue || [querystring[key]]
    items.forEach(function (item) {
      pairs.push(item.value === '' ? key : key + '=' + item.value)
    })
  })
  return pairs.length > 0 ? '?' + pairs.join('&') : ''
}

function handler(event) {
  const request = event.request
  const host = request.headers.host ? request.headers.host.value : ''

  if (host.startsWith('www.')) {
    const location = 'https://' + host.slice(4) + request.uri + toQuery(request.querystring)
    return { statusCode: 301, statusDescription: 'Moved Permanently', headers: { location: { value: location } } }
  }

  if (request.uri === '/sitemap.xml') {
    toApi(request, '/api/sitemap')
    return request
  }

  if (STATIC.test(request.uri)) {
    request.uri = '/pages' + (request.uri === '/' ? '/top' : request.uri) + '.html'
    return request
  }

  const image = IMAGE.exec(request.uri)
  if (image) {
    toApi(request, '/api/ogp/image/' + image[1] + '/' + image[2])
    return request
  }

  const ua = request.headers['user-agent'] ? request.headers['user-agent'].value : ''
  const match = MEDIA.exec(request.uri)
  if (match && BOT.test(ua)) {
    toApi(request, '/api/ogp/media/' + match[1] + '/' + match[2])
    return request
  }

  const page = PAGE.exec(request.uri)
  if (page && BOT.test(ua)) {
    toApi(request, '/api/ogp/' + page[1].replace('userpage/', '') + '/' + page[2])
    return request
  }

  if (isRoute(request.uri)) {
    request.uri = '/index.html'
  }

  return request
}
