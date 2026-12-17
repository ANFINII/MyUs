import cf from 'cloudfront'

const BOT = /Twitterbot|facebookexternalhit|Facebot|Discordbot|Slackbot|WhatsApp|TelegramBot|Applebot|Googlebot|bingbot|Pinterest|Hatena/i
const MEDIA = /^\/media\/(video|audio|blog|comic|picture|chat)\/([0-9A-Za-z]+)$/

function handler(event) {
  const request = event.request
  const ua = request.headers['user-agent'] ? request.headers['user-agent'].value : ''
  const match = MEDIA.exec(request.uri)

  if (match && BOT.test(ua)) {
    request.uri = '/api/ogp/media/' + match[1] + '/' + match[2]
    cf.updateRequestOrigin({
      domainName: '${api_domain}',
      customOriginConfig: {
        port: 443,
        protocol: 'https',
        sslProtocols: ['TLSv1.2'],
      },
    })
  }

  return request
}
