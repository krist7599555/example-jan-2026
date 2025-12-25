<script lang="ts">
	const LINKS = [
		{ label: 'Homepage', href: '/' },
		{ label: 'User', href: '/admin/users' },
		{ label: 'Task', href: '/admin/tasks' },
		{ label: 'Submission', href: '/admin/submissions' }
	];
</script>

<div class="flex min-h-screen">
	<aside class="min-w-[200px] bg-base-300 px-6 py-8 text-base-content">
		<a class="mb-4 block font-bold text-accent-content" href="/admin">Admin Panel</a>
		<ul class="space-y-4">
			{#each LINKS as { label, href }}
				<li>
					<a {href} class="text-sm">{label}</a>
				</li>
			{/each}
		</ul>
	</aside>
	<div class="p-8">
		<slot></slot>
	</div>
</div>
