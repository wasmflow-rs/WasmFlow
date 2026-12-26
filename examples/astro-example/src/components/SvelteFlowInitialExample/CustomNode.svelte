<script lang="ts">
  import { Handle, Position } from '@wasmflow-rs/svelte';

  let text = $state('some default text');
</script>

<Handle type="target" position={Position.Left} />
<div class="custom">
  <div>
    text: {text}
  </div>
  <input type="text" bind:value={text} />
</div>
<Handle type="source" position={Position.Right} />

<style>
  .custom {
    background-color: white;
    padding: 10px;
    border: 1px solid #777;
    border-radius: 20px;
  }
</style>
