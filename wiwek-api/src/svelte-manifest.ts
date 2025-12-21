const modules = import.meta.glob('./**/*.svelte', {
  eager: true
})

export default modules