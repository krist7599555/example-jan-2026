<script lang="ts">
	import { getUsers } from '$lib/api.remote';
</script>

<div class="container">
	<h1>HOME LIST</h1>
	<a href="/users/new" class="btn btn-primary"> Create New </a>

	{#each await getUsers() as user (user.id)}
		<div>
			<div>{user.id} {JSON.stringify(user)}</div>
			<div class="flex">
				<a href="/users/{user.id}" class="btn btn-sm btn-primary">View</a>
				<a href="/users/{user.id}/edit" class="btn btn-sm">Edit</a>
				<form action="/users/{user.id}?/destroy" method="post">
					<button type="submit" class="btn btn-sm btn-error">Delete</button>
				</form>
			</div>
		</div>
	{/each}
</div>
