<script lang="ts">
	import { getTasks } from '$lib/api.remote';
	const BUTTONS = [
		{ label: 'ทั้งหมด', content: '995', class: 'bg-base-300' },
		{ label: 'ผ่านแล้ว', content: '35', class: 'bg-success text-base-100' },
		{ label: 'ยังไม่ผ่าน', content: '5', class: 'bg-error text-base-100' },
		{ label: 'ยังไม่ได้ส่ง', content: '955', class: 'bg-warning text-base-100' },
		{ label: 'โจทย์วันนี้', content: '2', class: 'bg-info text-base-100' }
	];
</script>

<div class="container mx-auto p-6">
	<h1>Main WebSite Hell Yahh</h1>
	<div class="grid grid-cols-5 gap-2">
		{#each BUTTONS as b}
			<button class="rounded-box p-4 text-center {b.class}">
				<div>
					{b.label}
				</div>
				<div class="text-2xl font-bold">
					{b.content}
				</div>
			</button>
		{/each}
	</div>
	<div class="mt-2 grid grid-cols-[1fr_auto_auto] gap-2">
		<input type="text" class="input w-full rounded-box" placeholder="ค้นหา" />
		<button class="btn rounded-box">สถานะ</button>
		<a href="/admin/tasks/new" class="btn btn-primary rounded-box">เพิ่มโจทย์</a>
	</div>
	<div class="mt-2 overflow-x-auto rounded-box border border-base-content/10 bg-base-100">
		<table class="table">
			<thead>
				<tr>
					<th>ID</th>
					<th>ชื่อ</th>
					<th>ผ่าน</th>
					<th>สถานะ</th>
					<th>ส่ง</th>
					<th></th>
				</tr>
			</thead>
			<tbody>
				{#each await getTasks() as task}
					<tr>
						<td>{task.id}</td>
						<td>
							<a class="link text-accent" href="/tasks/{task.id}">
								{task.title}
							</a>
						</td>
						<td>0</td>
						<td>NOT SUBMITTED</td>
						<td>
							<button class="btn"> Upload </button>
						</td>
						<td>
							<button class="btn"> ... </button>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</div>
