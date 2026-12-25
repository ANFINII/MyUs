import cf from 'cloudfront'

const BOT = /Twitterbot|facebookexternalhit|Facebot|Discordbot|Slackbot|WhatsApp|TelegramBot|Applebot|Googlebot|bingbot|Pinterest|Hatena/i
const STATIC = /^\/(media\/(video|audio|blog|comic|picture|chat)|quip|menu\/(overview|guide|userpolicy|privacy|commerce))?$/
const IMAGE = /^\/ogp\/(audio|comic)\/([0-9A-Za-z]+)\.jpg$/
const PAGE = /^\/(userpage\/series|userpage\/playlist|userpage|quip)\/([0-9A-Za-z]+)$/
const MEDIA = /^\/media\/(video|audio|blog|comic|picture|chat)\/([0-9A-Za-z]+)$/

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

function handler(event) {
  const request = event.request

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
  }

  return request
}
