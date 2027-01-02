import { runBackend } from './guide'

const run = (call: string): void => {
  runBackend(`from tests.e2e.membership import *; ${call}`)
}

export const setupOwner = (username: string, subscriber = 1000): void => run(`setup_owner('${username}', ${subscriber})`)

export const join = (username: string, channel: string): void => run(`join('${username}', '${channel}')`)

export const scheduleCancel = (username: string, channel: string): void => run(`schedule_cancel('${username}', '${channel}')`)

export const end = (username: string, channel: string): void => run(`end('${username}', '${channel}')`)

export const limit = (kind: string, ulid: string): void => run(`limit('${kind}', '${ulid}')`)

export const defaultChannel = (username: string): string =>
  runBackend(`from myus.db.models.channel import Channel\nprint(Channel.objects.get(owner__username='${username}', is_default=True).ulid)`).trim().split('\n').at(-1)!
