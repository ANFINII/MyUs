import { mergeAttributes, Node, NodeViewProps, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import LinkEmbed from 'components/widgets/Link/Embed'
import style from './Node.module.scss'

function LinkCardView(props: NodeViewProps): React.JSX.Element {
  const { node, deleteNode } = props

  const handleClick = (e: React.MouseEvent) => {
    if (!(e.target as Element).closest('a')) return
    e.preventDefault()
    e.stopPropagation()
  }

  return (
    <NodeViewWrapper as={node.type.spec.inline ? 'span' : 'div'} className={style.link_card} contentEditable={false}>
      <div onClickCapture={handleClick}>
        <LinkEmbed href={node.attrs.href} onRemove={deleteNode} />
      </div>
    </NodeViewWrapper>
  )
}

export default Node.create({
  name: 'linkCard',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes: () => ({ href: { default: '' } }),
  parseHTML: () => [{ tag: 'div[data-type="link-card"]' }],
  renderHTML: ({ node, HTMLAttributes }) => ['div', mergeAttributes(HTMLAttributes, { 'data-type': 'link-card', 'data-href': node.attrs.href }), ['a', { href: node.attrs.href }, node.attrs.href]],
  addNodeView: () => ReactNodeViewRenderer(LinkCardView),
})
