<template>
  <section v-if="material && (material.code || material.output)" class="r-material" aria-label="R-underlag">
    <div v-if="material.code">
      <h4>R-kod</h4>
      <pre><code>{{ material.code }}</code></pre>
    </div>
    <div v-if="material.output">
      <h4>R-utskrift</h4>
      <pre><code>{{ material.output }}</code></pre>
    </div>
  </section>
</template>

<script setup>
defineProps({
  material: {
    type: Object,
    default: null,
  },
});
</script>

<style scoped>
.r-material { display: grid; gap: .75rem; min-width: 0; }
.r-material h4 { margin: 0 0 .35rem; color: #606b81; font-size: .76rem; font-weight: 800; }
.r-material pre { max-width: 100%; margin: 0; padding: .8rem; overflow-x: auto; border: 1px solid #e1e4ed; border-radius: 9px; background: #f7f8fb; color: #293348; font: .78rem/1.5 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; tab-size: 4; white-space: pre; }
</style>
