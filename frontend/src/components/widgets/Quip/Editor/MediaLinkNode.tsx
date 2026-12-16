import { mergeAttributes, Node, NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import { MediaType } from 'utils/constants/enum'
import { MediaLinkItem } from 'utils/functions/media/common'
import ExternalLink from 'components/widgets/Link/External'
import MediaLink from 'components/widgets/Media/Link'
import style from './QuipEditor.module.scss'

function MediaLinkView(props: NodeViewProps): React.JSX.Element {
  const { node, deleteNode } = props
  const item: MediaLinkItem = { href: node.attrs.href, mediaType: node.attrs.mediaType, ulid: node.attrs.ulid }
  const isExternal: boolean = node.attrs.isExternal

  const handleClick = (e: React.MouseEvent) => {
    if (!(e.target as Element).closest('a')) return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <NodeViewWrapper as="span" className={style.link} contentEditable={false}>
      <span onClickCapture={handleClick}>
        {isExternal ? <ExternalLink item={{ href: item.href }} onRemove={deleteNode} /> : <MediaLink item={item} onRemove={deleteNode} />}
      </span>
    </NodeViewWrapper>
  )
}

export default Node.create({
  name: 'mediaLink',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ href: { default: '' }, mediaType: { default: MediaType.Video }, ulid: { default: '' }, isExternal: { default: false } }),
  parseHTML: () => [{ tag: 'span[data-media-link]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes(HTMLAttributes, { 'data-media-link': '' })],
  addNodeView: () => ReactNodeViewRenderer(MediaLinkView),
})
