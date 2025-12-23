<div class="flex min-h-screen">
	<aside class="w-[200px] bg-accent px-6 py-8">
		<a class="mb-8 block text-xl font-bold text-accent-content" href="/admin">Admin Panel</a>
		<ul class="space-y-4">
			{#each ['users', 'tasks', 'submissions'] as a}
				<li>
					<a href="/admin/{a}" class="btn w-full">{a}</a>
				</li>
			{/each}
		</ul>
	</aside>
	<div class="p-8">
		<slot></slot>
	</div>
</div>
