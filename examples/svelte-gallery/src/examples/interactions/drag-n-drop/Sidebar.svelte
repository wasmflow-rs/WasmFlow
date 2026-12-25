<script lang="ts">
  function onDragStart(event: DragEvent, nodeType: string) {
    if (!event.dataTransfer) {
      return;
    }
    event.dataTransfer.setData('application/wasmflow-svelte', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  }
</script>

<aside class="example-aside" aria-label="Draggable node palette">
  <div class="example-aside-title">Node Palette</div>
  <p style="margin: 0; color: var(--text-muted);">
    Drag any node type onto the canvas on the left.
  </p>
  <div
    class="dnd-palette-item"
    role="button"
    tabindex="0"
    draggable="true"
    ondragstart={(event) => onDragStart(event, 'input')}
  >
    Input Node
  </div>
  <div
    class="dnd-palette-item"
    role="button"
    tabindex="0"
    draggable="true"
    ondragstart={(event) => onDragStart(event, 'default')}
  >
    Default Node
  </div>
  <div
    class="dnd-palette-item"
    role="button"
    tabindex="0"
    draggable="true"
    ondragstart={(event) => onDragStart(event, 'output')}
  >
    Output Node
  </div>
</aside>
