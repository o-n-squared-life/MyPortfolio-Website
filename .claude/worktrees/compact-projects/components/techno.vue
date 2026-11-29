<template>
  <ClientOnly>
    <div
      v-if="technoData"
      :class="{
        [littleClassesDisplay]: size === 'little',
        [bigClassesDisplay]: size === 'big',
        'flex flex-row items-center justify-center gap-1': size === 'medium',
      }"
    >
      <UIcon
        v-if="size === 'little'"
        :name="technoData.icon || 'i-tabler-code'"
        class="w-3.5 h-3.5 shrink-0"
      />
      <span v-if="size == 'little'" class="text-xs leading-none">{{ techno }}</span>
      <p
        v-else-if="size == 'big'"
        class="text-xs font-bold text-stone-800 dark:text-neutral-400"
      >
        {{ techno }}
      </p>
      <UIcon
        v-if="size !== 'little'"
        :name="technoData.icon || 'i-tabler-code'"
        class="w-6 h-6"
        :class="{ 'mx-auto': size === 'big' }"
      />
    </div>
  </ClientOnly>
</template>
<script setup lang="ts">
interface ContentSkill {
  _id?: string;
  _path?: string;
  title: string;
  type: string;
  url: string;
  icon: string;
}
const props = defineProps<{
  techno: string;
  size: "little" | "medium" | "big";
}>();
const technoData = ref<ContentSkill>({
  title: props.techno,
  icon: "i-tabler-code",
  type: "other",
  url: "#",
});
const littleClassesDisplay = "rounded flex flex-row items-center gap-1 text-xs";
const bigClassesDisplay =
  "flex flex-col items-center justify-evenly text-xs text-center w-full h-full";
</script>
