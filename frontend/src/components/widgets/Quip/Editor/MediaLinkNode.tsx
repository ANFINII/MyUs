import { mergeAttributes, Node, NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import { MediaType } from 'utils/constants/enum'
import { MediaLinkItem } from 'utils/functions/media/common'
import ButtonClose from 'components/parts/Button/Close'
import MediaLink from 'components/widgets/Media/Link'
import style from './QuipEditor.module.scss'

function MediaLinkView(props: NodeViewProps): React.JSX.Element {
  const { node, deleteNode } = props
  const item: MediaLinkItem = { href: node.attrs.href, mediaType: node.attrs.mediaType, ulid: node.attrs.ulid }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <NodeViewWrapper as="span" className={style.link} contentEditable={false}>
      <span onClickCapture={handleClick}>
        <MediaLink item={item} />
      </span>
      <ButtonClose size="s" className={style.link_close} onClick={deleteNode} />
    </NodeViewWrapper>
  )
}

export default Node.create({
  name: 'mediaLink',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ href: { default: '' }, mediaType: { default: MediaType.Video }, ulid: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-media-link]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-media-link': '' })],
  addNodeView: () => ReactNodeViewRenderer(MediaLinkView),
})
