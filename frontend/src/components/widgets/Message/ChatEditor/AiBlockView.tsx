import { useTranslation } from 'react-i18next'
import { NodeViewContent, NodeViewProps, NodeViewWrapper } from '@tiptap/react'
import ButtonClose from 'components/parts/Button/Close'

export default function AiBlockView(props: NodeViewProps): React.JSX.Element {
  const { node, deleteNode } = props

  const { t } = useTranslation()

  return (
    <NodeViewWrapper data-type="ai-block" data-label={node.attrs.label} data-model={node.attrs.model} data-provider={node.attrs.provider}>
      <div data-ai-head="" contentEditable={false}>
        <span data-ai-label="">{node.attrs.label}</span>
        <span data-ai-model="">{node.attrs.model}</span>
        <span data-ai-provider="">{node.attrs.provider}</span>
        <ButtonClose title={t('action.delete')} size="s" onClick={deleteNode} />
      </div>
      <NodeViewContent data-ai-content="" />
    </NodeViewWrapper>
  )
}
