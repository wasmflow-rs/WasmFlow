import { useSvelteFlowStore } from '../../store/index.js';
function tryToMount(node, domNode, target) {
    if (!target || !domNode) {
        return;
    }
    const targetEl = target === 'root' ? domNode : domNode.querySelector(`.wasm-flow__${target}`);
    if (targetEl) {
        targetEl.appendChild(node);
    }
}
export function portal(node, target) {
    const store = useSvelteFlowStore();
    let destroyEffect;
    if (store.domNode) {
        tryToMount(node, store.domNode, target);
    }
    else {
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
        update(nextTarget) {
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
