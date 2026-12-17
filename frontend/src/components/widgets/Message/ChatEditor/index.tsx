import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Mention from '@tiptap/extension-mention'
import Placeholder from '@tiptap/extension-placeholder'
import { EditorView } from '@tiptap/pm/view'
import { Editor, EditorContent, getMarkRange, mergeAttributes, Node, ReactNodeViewRenderer, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { SuggestionKeyDownProps, SuggestionProps } from '@tiptap/suggestion'
import { MentionUser } from 'types/internal/message'
import { MessagePollCreateIn } from 'api/schema/media/interaction/message'
import cx from 'utils/functions/cx'
import { aiBlockHtml, appendMessageLinks, attachedLinkHrefs, isAttachLink, removeMessageLinks, shortUrl, isEmptyHtml } from 'utils/functions/media/chat'
import { useAi } from 'components/hooks/useAi'
import { useMessageLinks } from 'components/hooks/useMessageLinks'
import { useRouter } from 'components/hooks/useRouter'
import { useUser } from 'components/hooks/useUser'
import Button from 'components/parts/Button'
import IconAi from 'components/parts/Icon/Ai'
import IconPoll from 'components/parts/Icon/Poll'
import HStack from 'components/parts/Stack/Horizontal'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import PollCreateModal from 'components/widgets/Modal/PollCreate'
import Toolbar, { ToolbarConfig } from 'components/widgets/TextEditor/Toolbar'
import AiBlockView from './AiBlockView'
import style from './ChatEditor.module.scss'
import AiAsk from '../AiAsk'
import MentionList from '../MentionList'
import MessageLink from '../MessageLink'
import MicButton from '../MicButton'
import SendButton from '../SendButton'

const aiAttr = (name: string) => ({
  default: '',
  parseHTML: (el: HTMLElement) => el.getAttribute(`data-${name}`) ?? '',
  renderHTML: (attrs: Record<string, string>) => ({ [`data-${name}`]: attrs[name] }),
})

const AiBlock = Node.create({
  name: 'aiBlock',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes: () => ({ label: aiAttr('label'), model: aiAttr('model'), provider: aiAttr('provider') }),
  parseHTML: () => [{ tag: 'div[data-type="ai-block"]', contentElement: (el: HTMLElement) => el.querySelector<HTMLElement>('[data-ai-content]') ?? el }],
  renderHTML: ({ node, HTMLAttributes }) => [
    'div',
    mergeAttributes(HTMLAttributes, { 'data-type': 'ai-block' }),
    ['div', { 'data-ai-head': '', contenteditable: 'false' }, ['span', { 'data-ai-label': '' }, node.attrs.label], ['span', { 'data-ai-model': '' }, node.attrs.model], ['span', { 'data-ai-provider': '' }, node.attrs.provider]],
    ['div', { 'data-ai-content': '' }, 0],
  ],
  addNodeView: () => ReactNodeViewRenderer(AiBlockView),
})

const baseExtensions = [StarterKit.configure({ heading: false, link: { openOnClick: false } }), AiBlock]

const MENTION_LIMIT = 8

interface MentionState {
  users: MentionUser[]
  index: number
  onSelect: (user: MentionUser) => void
}

interface MentionStorage {
  users: MentionUser[]
  onChange: (state: MentionState | null) => void
}

const mentionStorages = new WeakMap<Editor, MentionStorage>()

const ChatMention = Mention.configure({
  suggestion: {
    items: ({ query, editor }) => (mentionStorages.get(editor)?.users ?? []).filter((u) => u.nickname.toLowerCase().includes(query.toLowerCase())).slice(0, MENTION_LIMIT),
    render: () => {
      let current: MentionState | null = null
      let storage: MentionStorage | undefined

      const handleChange = (next: MentionState | null) => {
        current = next
        storage?.onChange(next)
      }

      const handleStart = (suggestion: SuggestionProps<MentionUser>) => {
        storage = mentionStorages.get(suggestion.editor)
        handleChange({ users: suggestion.items, index: 0, onSelect: (u) => suggestion.command({ id: u.ulid, label: u.nickname }) })
      }

      const handleKey = ({ event }: SuggestionKeyDownProps): boolean => {
        if (!current || current.users.length === 0) return false
        const { users, index, onSelect } = current
        if (event.key === 'ArrowDown') {
          handleChange({ ...current, index: (index + 1) % users.length })
          return true
        }
        if (event.key === 'ArrowUp') {
          handleChange({ ...current, index: (index - 1 + users.length) % users.length })
          return true
        }
        const user = users[index]
        if (event.key === 'Enter' && user) {
          onSelect(user)
          return true
        }
        if (event.key === 'Escape') {
          handleChange(null)
          return true
        }
        return false
      }

      return { onStart: handleStart, onUpdate: handleStart, onKeyDown: handleKey, onExit: () => handleChange(null) }
    },
  },
})

const toolbarConfig: ToolbarConfig = {
  heading: false,
  align: false,
  underline: false,
  color: false,
  superscript: false,
  subscript: false,
  line: false,
  image: false,
}

interface Props {
  value: string
  mentionUsers?: MentionUser[]
  disabled?: boolean
  placeholder?: string
  onChange?: (html: string) => void
  onCancel?: () => void
  onSave?: () => void
  onPollCreate: (question: string, poll: MessagePollCreateIn) => void
}

export default function ChatEditor(props: Props): React.JSX.Element {
  const { value, mentionUsers = [], disabled = false, placeholder, onChange, onCancel, onSave, onPollCreate } = props

  const router = useRouter()
  const { t } = useTranslation()
  const { user } = useUser()
  const { isAsking, aiProvider, aiProviders, handleAiProvider, handleAiAsk: askAi } = useAi()
  const valueRef = useRef(value)
  const onChangeRef = useRef(onChange)
  const onSaveRef = useRef(onSave)
  const suppressRef = useRef(false)
  const [isModal, setIsModal] = useState<boolean>(false)
  const [isAi, setIsAi] = useState<boolean>(false)
  const [mention, setMention] = useState<MentionState | null>(null)

  useEffect(() => {
    valueRef.current = value
  }, [value])

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    onSaveRef.current = onSave
  }, [onSave])

  const handleKeyDown = useCallback((view: EditorView, event: KeyboardEvent) => {
    if (event.key === 'Backspace') {
      const { state } = view
      const { empty, $from } = state.selection
      const link = state.schema.marks.link
      const before = $from.nodeBefore
      if (empty && link && before && link.isInSet(before.marks)) {
        const range = getMarkRange(state.doc.resolve($from.pos - 1), link)
        if (range) {
          view.dispatch(state.tr.delete(range.from, range.to))
          return true
        }
      }
    }
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      if (onSaveRef.current) {
        onSaveRef.current()
      } else {
        const form = (event.target as HTMLElement).closest('form')
        form?.requestSubmit()
      }
      return true
    }
    return false
  }, [])

  const handleUpdate = useCallback(({ editor: e }: { editor: Editor }) => {
    if (suppressRef.current) return
    const { state } = e
    const link = state.schema.marks.link
    const tr = state.tr
    const hrefs: string[] = []
    state.doc.descendants((node, pos) => {
      const mark = node.marks.find((m) => m.type === link)
      if (!node.isText || !mark) return
      const href = String(mark.attrs.href)
      const from = tr.mapping.map(pos)
      const to = tr.mapping.map(pos + node.nodeSize)
      if (isAttachLink(href, node.text)) {
        hrefs.push(href)
        tr.delete(from, to)
      } else if (node.text === href && /^https?:\/\//.test(href)) {
        tr.replaceWith(from, to, state.schema.text(shortUrl(href), node.marks))
      }
    })
    if (link && tr.docChanged) {
      suppressRef.current = true
      e.view.dispatch(tr.removeStoredMark(link).setMeta('preventAutolink', true))
      suppressRef.current = false
    }
    const attachedHrefs = attachedLinkHrefs(valueRef.current)
    onChangeRef.current?.(appendMessageLinks(e.getHTML(), [...new Set([...attachedHrefs, ...hrefs])]))
  }, [])

  const extensions = [...baseExtensions, ChatMention, Placeholder.configure({ placeholder, showOnlyWhenEditable: false })]

  const editor = useEditor({
    extensions,
    content: removeMessageLinks(value, attachedLinkHrefs(value)),
    immediatelyRender: false,
    editable: !disabled,
    editorProps: { handleKeyDown },
    onUpdate: handleUpdate,
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    const next = removeMessageLinks(value, attachedLinkHrefs(value))
    if (current === next) return

    suppressRef.current = true
    editor.commands.setContent(next, { emitUpdate: false })
    suppressRef.current = false
  }, [editor, value])

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!disabled)
  }, [editor, disabled])

  useEffect(() => {
    if (!editor) return
    mentionStorages.set(editor, { users: mentionUsers, onChange: setMention })
  }, [editor, mentionUsers])

  const handleSpeechResult = useCallback(
    (transcript: string) => {
      editor?.commands.insertContent(transcript)
    },
    [editor],
  )

  const { links, mediaLinks, externalLinks } = useMessageLinks(value)

  const handleLinkRemove = (href: string) => onChange?.(removeMessageLinks(value, [href]))

  const handleModal = () => setIsModal(!isModal)
  const handleAi = () => setIsAi(!isAi)

  const handleAiAsk = async (question: string, messageUlids: string[]) => {
    const ai = await askAi(String(router.query.ulid ?? ''), question, messageUlids)
    if (!ai) return
    onChange?.(valueRef.current + aiBlockHtml(ai.text, t('message.ai.label'), ai.provider, ai.model))
    setIsAi(false)
  }

  const handlePollCreate = (question: string, poll: MessagePollCreateIn) => {
    onPollCreate(question, poll)
    setIsModal(false)
  }

  const isEmpty = isEmptyHtml(value)

  return (
    <div className={style.box}>
      {isAi && <AiAsk isAsking={isAsking} aiProvider={aiProvider} aiProviders={aiProviders} onProvider={handleAiProvider} onAsk={handleAiAsk} onClose={handleAi} />}
      {mention && mention.users.length > 0 && <MentionList users={mention.users} index={mention.index} onSelect={mention.onSelect} />}
      <div className={cx(style.editor, disabled && style.disabled)}>
        {editor && (
          <>
            <Toolbar editor={editor} toolbarConfig={toolbarConfig} />
            <EditorContent editor={editor} />
          </>
        )}
        {(links.length > 0 || mediaLinks.length > 0 || externalLinks.length > 0) && (
          <div className={style.links}>
            {links.map((l) => (
              <MessageLink key={l.href} href={l.href} link={l.link} onRemove={() => handleLinkRemove(l.href)} />
            ))}
            {mediaLinks.map((item) => (
              <MediaLink key={item.href} item={item} onRemove={() => handleLinkRemove(item.href)} />
            ))}
            {externalLinks.map((item) => (
              <ExternalLink key={item.href} item={item} onRemove={() => handleLinkRemove(item.href)} />
            ))}
          </div>
        )}
        <div className={style.actions}>
          <MicButton onResult={handleSpeechResult} />
          {!disabled && (
            <button type="button" className={style.action_button} title={t('message.poll.create')} onClick={handleModal}>
              <IconPoll size="16" />
            </button>
          )}
          {!disabled && (
            <button type="button" className={style.action_button} title={user.isAiConnected ? t('message.ai.ask') : t('error.aiNotConnected')} disabled={!user.isAiConnected} onClick={handleAi}>
              <IconAi size="18" />
            </button>
          )}
          {onCancel && onSave ? (
            <HStack gap="2" className={style.edit_actions}>
              <Button name={t('action.cancel')} color="white" size="s" onClick={onCancel} />
              <Button name={t('action.save')} color="blue" size="s" onClick={onSave} disabled={isEmpty} />
            </HStack>
          ) : (
            <SendButton disabled={disabled || isEmpty} />
          )}
        </div>
      </div>
      <PollCreateModal open={isModal} onClose={handleModal} onCreate={handlePollCreate} />
    </div>
  )
}
