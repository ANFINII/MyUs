import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Editor, useEditorState } from '@tiptap/react'
import cx from 'utils/functions/cx'
import IconAi from 'components/parts/Icon/Ai'
import Select from 'components/parts/Input/Select'
import ColorInput from './ColorInput'
import IconBlockquote from './Icon/Blockquote'
import IconBold from './Icon/Bold'
import IconBulletList from './Icon/BulletList'
import IconCodeBlock from './Icon/CodeBlock'
import IconColor from './Icon/Color'
import IconImage from './Icon/Image'
import IconItalic from './Icon/Italic'
import IconLine from './Icon/Line'
import IconLink from './Icon/Link'
import IconOrderedList from './Icon/OrderedList'
import IconStrike from './Icon/Strike'
import IconSubscript from './Icon/Subscript'
import IconSuperscript from './Icon/Superscript'
import IconUnderline from './Icon/Underline'
import ImageInput, { ImageValues, MAX_WIDTH } from './ImageInput'
import LineInput, { LineValues } from './LineInput'
import LinkInput from './LinkInput'
import UnderlineInput, { UnderlineValues } from './UnderlineInput'
import style from './TextEditor.module.scss'

export interface ToolbarConfig {
  heading?: boolean
  align?: boolean
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strike?: boolean
  color?: boolean
  superscript?: boolean
  subscript?: boolean
  orderedList?: boolean
  bulletList?: boolean
  codeBlock?: boolean
  blockquote?: boolean
  line?: boolean
  link?: boolean
  image?: boolean
}

interface Props {
  editor: Editor
  toolbarConfig?: ToolbarConfig
  isAi?: boolean
  isAiOpen?: boolean
  isAiDisabled?: boolean
  onAi?: () => void
}

export default function Toolbar(props: Props): React.JSX.Element {
  const { editor, toolbarConfig, isAi = false, isAiOpen = false, isAiDisabled = false, onAi } = props

  const { t } = useTranslation()
  const fileRef = useRef<HTMLInputElement>(null)
  const [heading, setHeading] = useState<string>('0')
  const [align, setAlign] = useState<string>('left')
  const [color, setColor] = useState<string>('rgb(0, 0, 0)')
  const [imageSrc, setImageSrc] = useState<string>('')
  const [isColorInput, setIsColorInput] = useState<boolean>(false)
  const [isLinkInput, setIsLinkInput] = useState<boolean>(false)
  const [isUnderlineInput, setIsUnderlineInput] = useState<boolean>(false)
  const [isLineInput, setIsLineInput] = useState<boolean>(false)
  const [imageWidth, setImageWidth] = useState<number>(MAX_WIDTH)

  const selectedImage = useEditorState({
    editor,
    selector: ({ editor: e }): ImageValues | null => {
      if (!e.isActive('image')) return null
      const { width, rounded } = e.getAttributes('image')
      return { width: Number(width) || undefined, rounded: String(rounded ?? '') }
    },
  })

  const config = {
    heading: true,
    align: true,
    bold: true,
    italic: true,
    underline: true,
    strike: true,
    color: true,
    superscript: true,
    subscript: true,
    orderedList: true,
    bulletList: true,
    codeBlock: true,
    blockquote: true,
    line: true,
    link: true,
    image: true,
    ...toolbarConfig,
  }

  const headingOptions = [
    { label: 'Normal', value: '0' },
    { label: 'Heading 1', value: '1' },
    { label: 'Heading 2', value: '2' },
    { label: 'Heading 3', value: '3' },
    { label: 'Heading 4', value: '4' },
    { label: 'Heading 5', value: '5' },
  ]

  const alignOptions = [
    { label: 'Left', value: 'left' },
    { label: 'Center', value: 'center' },
    { label: 'Right', value: 'right' },
    { label: 'Justify', value: 'justify' },
  ]

  const btnClass = (isActive: boolean) => cx(style.button, isActive && style.button_active)

  const handleHeading = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setHeading(value)
    if (value === '0') {
      editor.chain().focus().setParagraph().run()
    } else {
      const level = Number(value) as 1 | 2 | 3 | 4 | 5
      editor.chain().focus().toggleHeading({ level }).run()
    }
  }

  const handleAlign = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value
    setAlign(value)
    editor.chain().focus().setTextAlign(value).run()
  }

  const isColor = !!editor.getAttributes('textStyle').color

  const handleColor = () => {
    if (isColor) {
      editor.chain().focus().unsetColor().run()
      return
    }
    setIsColorInput((prev) => !prev)
  }

  const handleColorSubmit = (value: string) => {
    setColor(value)
    editor.chain().focus().setColor(value).run()
  }

  const handleColorCancel = () => {
    setIsColorInput(false)
    editor.commands.focus()
  }

  const blockType = () => (editor.isActive('heading') ? 'heading' : 'paragraph')
  const isLine = !!editor.getAttributes(blockType()).lineStyle

  const handleUnderline = () => {
    if (editor.isActive('underline')) {
      editor.chain().focus().unsetUnderline().run()
      return
    }
    setIsUnderlineInput((prev) => !prev)
  }

  const handleUnderlineSubmit = (values: UnderlineValues) => {
    editor.chain().focus().setMark('underline', values).run()
  }

  const handleUnderlineCancel = () => {
    setIsUnderlineInput(false)
    editor.commands.focus()
  }

  const handleLine = () => setIsLineInput((prev) => !prev)

  const handleLineSubmit = (values: LineValues) => {
    const { linePlace, ...attrs } = values
    const chain = editor.chain().focus()
    if (linePlace === 'divider') {
      chain.insertContent({ type: 'horizontalRule', attrs }).run()
    } else {
      chain.updateAttributes(blockType(), values).run()
    }
  }

  const handleLineRemove = () => {
    editor.chain().focus().updateAttributes(blockType(), { linePlace: '', lineStyle: '', lineColor: '' }).run()
    setIsLineInput(false)
  }

  const handleLineCancel = () => {
    setIsLineInput(false)
    editor.commands.focus()
  }

  const handleLink = () => {
    if (editor.isActive('link')) {
      editor.chain().focus().unsetLink().run()
      return
    }
    setIsLinkInput((prev) => !prev)
  }

  const handleLinkSubmit = (url: string) => {
    editor.chain().focus().setLink({ href: url }).run()
    setIsLinkInput(false)
  }

  const handleLinkCancel = () => {
    setIsLinkInput(false)
    editor.commands.focus()
  }

  const handleImageClick = () => fileRef.current?.click()

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = reader.result
      if (typeof src !== 'string') return
      const image = new Image()
      image.onload = () => {
        setImageWidth(Math.min(image.naturalWidth, MAX_WIDTH))
        setImageSrc(src)
      }
      image.src = src
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  const handleImageSubmit = (values: ImageValues) => {
    const attrs = imageSrc ? { src: imageSrc } : editor.getAttributes('image')
    const content = { type: 'image', attrs: { ...attrs, width: values.width ?? null, height: null, rounded: values.rounded } }
    const chain = editor.chain().focus()
    if (imageSrc) {
      chain.insertContentAt(editor.state.selection.to, content).run()
    } else {
      chain.insertContent(content).run()
    }
    setImageSrc('')
  }

  const handleImageCancel = () => {
    if (imageSrc) {
      setImageSrc('')
      editor.commands.focus()
      return
    }
    editor.chain().focus().setTextSelection(editor.state.selection.to).run()
  }

  const showFormatting = config.bold || config.italic || config.underline || config.strike || config.color || config.superscript || config.subscript
  const showLists = config.orderedList || config.bulletList
  const showBlocks = config.codeBlock || config.blockquote || config.line || config.link || config.image

  return (
    <div>
      <div className={style.toolbar}>
        {config.heading && (
          <div className={style.group}>
            <Select value={heading} options={headingOptions} onChange={handleHeading} size="s" />
          </div>
        )}

        {config.align && (
          <div className={style.group}>
            <Select value={align} options={alignOptions} onChange={handleAlign} size="s" />
          </div>
        )}

        {showFormatting && (
          <div className={style.group}>
            {config.bold && (
              <button type="button" className={btnClass(editor.isActive('bold'))} title={t('textEditor.bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
                <IconBold className={style.icon} />
              </button>
            )}
            {config.italic && (
              <button type="button" className={btnClass(editor.isActive('italic'))} title={t('textEditor.italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
                <IconItalic className={style.icon} />
              </button>
            )}
            {config.underline && (
              <button type="button" className={btnClass(editor.isActive('underline') || isUnderlineInput)} title={t('textEditor.underline')} onClick={handleUnderline}>
                <IconUnderline className={style.icon} />
              </button>
            )}
            {config.strike && (
              <button type="button" className={btnClass(editor.isActive('strike'))} title={t('textEditor.strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
                <IconStrike className={style.icon} />
              </button>
            )}
            {config.color && (
              <button type="button" className={btnClass(isColor || isColorInput)} title={t('textEditor.color')} onClick={handleColor}>
                <IconColor className={style.icon} color={color} />
              </button>
            )}
            {config.superscript && (
              <button
                type="button"
                className={btnClass(editor.isActive('superscript'))}
                title={t('textEditor.superscript')}
                onClick={() => editor.chain().focus().toggleSuperscript().run()}
              >
                <IconSuperscript className={style.icon} />
              </button>
            )}
            {config.subscript && (
              <button
                type="button"
                className={btnClass(editor.isActive('subscript'))}
                title={t('textEditor.subscript')}
                onClick={() => editor.chain().focus().toggleSubscript().run()}
              >
                <IconSubscript className={style.icon} />
              </button>
            )}
          </div>
        )}

        {showLists && (
          <div className={style.group}>
            {config.orderedList && (
              <button
                type="button"
                className={btnClass(editor.isActive('orderedList'))}
                title={t('textEditor.orderedList')}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <IconOrderedList className={style.icon} />
              </button>
            )}
            {config.bulletList && (
              <button
                type="button"
                className={btnClass(editor.isActive('bulletList'))}
                title={t('textEditor.bulletList')}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                <IconBulletList className={style.icon} />
              </button>
            )}
          </div>
        )}

        {showBlocks && (
          <div className={style.group}>
            {config.codeBlock && (
              <button
                type="button"
                className={btnClass(editor.isActive('codeBlock'))}
                title={t('textEditor.codeBlock')}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                <IconCodeBlock className={style.icon} />
              </button>
            )}
            {config.blockquote && (
              <button
                type="button"
                className={btnClass(editor.isActive('blockquote'))}
                title={t('textEditor.blockquote')}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <IconBlockquote className={style.icon} />
              </button>
            )}
            {config.line && (
              <button type="button" className={btnClass(isLine || isLineInput)} title={t('textEditor.line')} onClick={handleLine}>
                <IconLine className={style.icon} />
              </button>
            )}
            {config.link && (
              <button type="button" className={btnClass(editor.isActive('link') || isLinkInput)} title={t('textEditor.link')} onClick={handleLink}>
                <IconLink className={style.icon_link} />
              </button>
            )}
            {config.image && (
              <>
                <button type="button" className={style.button} title={t('textEditor.image')} onClick={handleImageClick}>
                  <IconImage className={style.icon_wide} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" className={style.file_hidden} onChange={handleFile} />
              </>
            )}
          </div>
        )}

        {isAi && (
          <div className={cx(style.group, style.group_end)}>
            <button
              type="button"
              className={cx(style.button_ai, isAiOpen && style.button_ai_active)}
              title={isAiDisabled ? t('error.aiNotConnected') : t('textEditor.ai.title')}
              disabled={isAiDisabled}
              onClick={onAi}
            >
              <IconAi size="14" />
              <span>{t('textEditor.ai.button')}</span>
            </button>
          </div>
        )}
      </div>

      {config.color && isColorInput && <ColorInput onSubmit={handleColorSubmit} onCancel={handleColorCancel} />}
      {config.underline && isUnderlineInput && <UnderlineInput onSubmit={handleUnderlineSubmit} onCancel={handleUnderlineCancel} />}
      {config.line && isLineInput && <LineInput isLine={isLine} onSubmit={handleLineSubmit} onRemove={handleLineRemove} onCancel={handleLineCancel} />}
      {config.link && isLinkInput && <LinkInput onSubmit={handleLinkSubmit} onCancel={handleLinkCancel} />}
      {config.image && imageSrc && <ImageInput values={{ width: imageWidth, rounded: '' }} onSubmit={handleImageSubmit} onCancel={handleImageCancel} />}
      {config.image && !imageSrc && selectedImage && (
        <ImageInput key={`${selectedImage.width}-${selectedImage.rounded}`} values={selectedImage} isEdit onSubmit={handleImageSubmit} onCancel={handleImageCancel} />
      )}
    </div>
  )
}
