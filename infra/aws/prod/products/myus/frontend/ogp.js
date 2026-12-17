import cf from 'cloudfront'

const BOT = /Twitterbot|facebookexternalhit|Facebot|Discordbot|Slackbot|WhatsApp|TelegramBot|Applebot|Googlebot|bingbot|Pinterest|Hatena/i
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

  const ua = request.headers['user-agent'] ? request.headers['user-agent'].value : ''
  const match = MEDIA.exec(request.uri)
  if (match && BOT.test(ua)) {
    toApi(request, '/api/ogp/media/' + match[1] + '/' + match[2])
  }

  return request
}
