<script>
let fib = $state([1, 1])
function addfib() {
  fib = [...fib, fib.at(-1) + fib.at(-2)]
}
</script>

<a href="/">home</a>
<h1>About</h1>
<p>

  Yahh
  what the hell
</p>

<button onclick={addfib}>Fib ${fib.join(', ')}</button>