/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { expect } from '@playwright/test'
import { APP_URL, BACKEND_DIR, MAIL_DIR, UV } from './env'

export interface Mail {
  from: string
  subject: string
  body: string
}

export const mailsTo = (to: string): Mail[] => JSON.parse(execFileSync(UV, ['run', 'python', '-m', 'tests.e2e.mail', MAIL_DIR, to], { cwd: BACKEND_DIR, encoding: 'utf8' }))

export const waitMail = async (to: string, subject: string): Promise<Mail> => {
  await expect.poll(() => mailsTo(to).map((mail) => mail.subject), { timeout: 15_000 }).toContain(subject)
  return mailsTo(to).findLast((mail) => mail.subject === subject)!
}

export const linkOf = (mail: Mail, path: string): string => mail.body.match(new RegExp(`${APP_URL}${path}[^\\s"<]*`))?.[0] ?? ''
