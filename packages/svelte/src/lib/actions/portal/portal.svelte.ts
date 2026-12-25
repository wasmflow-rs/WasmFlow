import type { Attachment } from 'svelte/attachments';
import { useSvelteFlowStore } from '../../store/index.js';

export type PortalTarget = 'viewport-back' | 'viewport-front' | 'root' | 'edge-labels';

function tryToMount(node: Element, domNode: Element | null, target: PortalTarget | undefined): void {
  if (!target || !domNode) {
    return;
  }
  const targetEl = target === 'root' ? domNode : domNode.querySelector(`.wasm-flow__${target}`);
  if (targetEl) {
    targetEl.appendChild(node);
  }
}

export function createPortalAttachment(
  store: { readonly domNode: Element | null },
  target: PortalTarget | undefined,
): Attachment<Element> {
  return (node: Element) => {
    const domNode = store.domNode;
    if (domNode && target) {
      tryToMount(node, domNode, target);
    }
    return () => {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
    };
  };
}

export function portal(node: Element, target: PortalTarget | undefined) {
  const store = useSvelteFlowStore();

  let destroyEffect: (() => void) | undefined;
  if (store.domNode) {
    tryToMount(node, store.domNode, target);
  } else {
    destroyEffect = $effect.root(() => {
      $effect(() => {
        if (store.domNode) {
          tryToMount(node, store.domNode, target);
          destroyEffect?.();
          destroyEffect = undefined;
        }
      });
    });
  }

  return {
    update(nextTarget: PortalTarget | undefined) {
      tryToMount(node, store.domNode, nextTarget);
    },
    destroy() {
      if (node.parentNode) {
        node.parentNode.removeChild(node);
      }
      destroyEffect?.();
    },
  };
}
