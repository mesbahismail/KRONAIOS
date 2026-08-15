import SwiftUI

@MainActor
struct ProjectsView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var showCreate = false

	var body: some View {
		VStack(spacing: 0) {
			HStack {
				Image(systemName: "magnifyingglass").foregroundStyle(season.textMuted)
				TextField("Search projects", text: Binding(
					get: { app.workspace.search },
					set: { app.workspace.search = $0 }
				))
					.font(KronaFont.regular(14))
				Button {
					showCreate = true
				} label: {
					Image(systemName: "plus")
						.font(.system(size: 14, weight: .semibold))
						.foregroundStyle(.white)
						.frame(width: 32, height: 32)
						.background(season.accentGradient)
						.clipShape(Circle())
				}
			}
			.padding(.horizontal, 12)
			.frame(height: 44)
			.kronaGlass(radius: 16)
			.padding(.horizontal, 16)
			.padding(.vertical, 12)

			if app.workspace.isLoading && app.workspace.projects.isEmpty {
				VStack(spacing: 10) {
					ForEach(0..<4, id: \.self) { _ in KronaSkeleton(height: 72, radius: 16) }
				}
				.padding(16)
			} else if app.workspace.filteredProjects().isEmpty {
				KronaEmptyState(title: "No projects yet", subtitle: "Create a project to group your tasks.")
				Spacer()
			} else {
				List {
					ForEach(app.workspace.filteredProjects()) { project in
						Button {
							app.selectedProject = project
						} label: {
							HStack {
								VStack(alignment: .leading, spacing: 4) {
									Text(project.name).font(KronaFont.semibold(15)).foregroundStyle(season.text)
									Text("\(app.workspace.tasks(for: project.id).count) tasks")
										.font(KronaFont.regular(12))
										.foregroundStyle(season.textMuted)
								}
								Spacer()
								if let deadline = project.deadline {
									Text(KronaDate.formatShort(deadline))
										.font(KronaFont.regular(11))
										.foregroundStyle(season.textMuted)
								}
							}
							.padding(.vertical, 6)
						}
						.listRowBackground(
							RoundedRectangle(cornerRadius: KronaRadius.row)
								.fill(season.widgetFill)
								.padding(.vertical, 4)
						)
					}
					.onDelete { index in
						let items = app.workspace.filteredProjects()
						guard let userId = app.session.userId else { return }
						for i in index { Task { await app.workspace.deleteProject(items[i], userId: userId) } }
					}
				}
				.scrollContentBackground(.hidden)
				.listStyle(.plain)
			}
		}
		.sheet(isPresented: $showCreate) { NewProjectSheet() }
	}
}

@MainActor
struct NewProjectSheet: View {
	@Environment(AppModel.self) private var app
	@Environment(\.dismiss) private var dismiss
	@State private var name = ""
	@State private var deadline = Date()
	@State private var hasDeadline = false
	@State private var reminder = false

	var body: some View {
		NavigationStack {
			Form {
				TextField("Project name", text: $name)
				Toggle("Deadline", isOn: $hasDeadline)
				if hasDeadline { DatePicker("Due", selection: $deadline, displayedComponents: .date) }
				Toggle("Deadline reminder", isOn: $reminder)
			}
			.scrollContentBackground(.hidden)
			.navigationTitle("New project")
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
				ToolbarItem(placement: .confirmationAction) {
					Button("Create") {
						guard let userId = app.session.userId, !name.trimmingCharacters(in: .whitespaces).isEmpty else { return }
						Task {
							await app.workspace.createProject(
								userId: userId,
								name: name,
								deadline: hasDeadline ? KronaDate.ymd(deadline) : nil,
								reminder: reminder
							)
							dismiss()
						}
					}
				}
			}
		}
		.presentationDetents([.medium])
	}
}

@MainActor
struct ProjectDetailView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	var project: Project
	@State private var showTask = false
	@State private var name: String = ""

	var body: some View {
		VStack(spacing: 0) {
			HStack {
				TextField("Name", text: $name)
					.font(KronaFont.semibold(18))
					.onSubmit {
						var next = project
						next.name = name
						Task { await app.workspace.updateProject(next) }
					}
				Button { showTask = true } label: {
					Image(systemName: "plus").foregroundStyle(.white)
						.frame(width: 32, height: 32)
						.background(season.accentGradient)
						.clipShape(Circle())
				}
			}
			.padding(16)

			let items = app.workspace.tasks(for: project.id)
			if items.isEmpty {
				KronaEmptyState(title: "No tasks", subtitle: "Add a task to this project.")
				Spacer()
			} else {
				List {
					ForEach(items) { task in
						TaskRowView(task: task)
					}
					.onDelete { offsets in
						guard let userId = app.session.userId else { return }
						for i in offsets { Task { await app.workspace.deleteTask(items[i], userId: userId) } }
					}
				}
				.scrollContentBackground(.hidden)
			}
		}
		.onAppear { name = project.name }
		.sheet(isPresented: $showTask) { NewTaskSheet(projectId: project.id) }
	}
}

@MainActor
struct TaskRowView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	var task: TaskItem

	var body: some View {
		HStack(spacing: 10) {
			KronaCheckbox(isOn: task.isDone) {
				guard let userId = app.session.userId else { return }
				Task { await app.workspace.toggleTask(task, userId: userId) }
			}
			VStack(alignment: .leading, spacing: 2) {
				Text(task.name)
					.font(KronaFont.medium(14))
					.strikethrough(task.isDone)
					.foregroundStyle(season.text)
				if let deadline = task.deadline {
					Text(KronaDate.formatShort(deadline)).font(KronaFont.regular(11)).foregroundStyle(season.textMuted)
				}
			}
			Spacer()
			if task.repeatable { Image(systemName: "repeat").font(.system(size: 11)).foregroundStyle(season.textMuted) }
			Button {
				var next = task
				next.prioritized.toggle()
				guard let userId = app.session.userId else { return }
				Task { await app.workspace.updateTask(next, userId: userId) }
			} label: {
				Image(systemName: task.prioritized ? "star.fill" : "star")
					.foregroundStyle(Color(hex: 0xF5C842))
			}
			Button {
				app.timer.selectedTaskId = task.id
				ToastCenter.shared.show("Timer attached")
			} label: {
				Image(systemName: "timer").foregroundStyle(season.accent)
			}
		}
		.padding(.vertical, 4)
	}
}

@MainActor
struct NewTaskSheet: View {
	@Environment(AppModel.self) private var app
	@Environment(\.dismiss) private var dismiss
	var projectId: UUID?
	@State private var name = ""
	@State private var deadline = Date()
	@State private var hasDeadline = false
	@State private var prioritized = false
	@State private var repeatable = false
	@State private var reminder = false
	@State private var selectedProject: UUID?

	var body: some View {
		NavigationStack {
			Form {
				TextField("Task name", text: $name)
				Picker("Project", selection: $selectedProject) {
					Text("Undefined").tag(Optional<UUID>.none)
					ForEach(app.workspace.projects.filter { !$0.isUndefined }) { project in
						Text(project.name).tag(Optional(project.id))
					}
				}
				Toggle("Deadline", isOn: $hasDeadline)
				if hasDeadline { DatePicker("Due", selection: $deadline, displayedComponents: .date) }
				Toggle("Priority", isOn: $prioritized)
				Toggle("Repeat daily", isOn: $repeatable)
				Toggle("Reminder", isOn: $reminder)
			}
			.scrollContentBackground(.hidden)
			.navigationTitle("New task")
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
				ToolbarItem(placement: .confirmationAction) {
					Button("Create") {
						guard let userId = app.session.userId else { return }
						Task {
							await app.workspace.createTask(
								userId: userId,
								name: name,
								projectId: selectedProject ?? projectId,
								deadline: hasDeadline ? KronaDate.ymd(deadline) : nil,
								prioritized: prioritized,
								repeatable: repeatable,
								reminder: reminder
							)
							dismiss()
						}
					}
					.disabled(name.trimmingCharacters(in: .whitespaces).isEmpty)
				}
			}
		}
		.onAppear { selectedProject = projectId }
		.presentationDetents([.medium, .large])
	}
}
