import { inject } from 'vue';
import { NodeId } from '../context';

export function useNodeId(): string | null {
  return inject(NodeId, null);
}
