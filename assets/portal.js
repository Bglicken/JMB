import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://ixgutabdgbqqukqpemwi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ubZ3UlMmwSqZZBrJjDZBUg_phFVnhAQ";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const loginPanel = document.querySelector("#login-panel");
const dashboardPanel = document.querySelector("#dashboard-panel");
const recoveryPanel = document.querySelector("#recovery-panel");
const loginForm = document.querySelector("#login-form");
const loginButton = document.querySelector("#login-button");
const loginMessage = document.querySelector("#login-message");
const accountForm = document.querySelector("#account-form");
const accountMessage = document.querySelector("#account-message");
const accountSave = document.querySelector("#account-save");
const recoveryForm = document.querySelector("#recovery-form");
const recoveryMessage = document.querySelector("#recovery-message");
const recoverySave = document.querySelector("#recovery-save");

function showMessage(element, message, type = "") {
  element.textContent = message;
  element.className = "portal-message" + (type ? " " + type : "");
}

function showLogin(message = "") {
  loginPanel.classList.remove("portal-hidden");
  dashboardPanel.classList.add("portal-hidden");
  recoveryPanel.classList.add("portal-hidden");
  document.querySelector("#account-settings-panel")?.classList.add("portal-hidden");
  document.querySelector("#portal-menu")?.classList.add("portal-hidden");
  if (message) showMessage(loginMessage, message, "error");
}

let currentUserId = null;
let currentOwnerName = "";
let taskAssignees = [];
let sharedTasks = [];
let activeTaskFilter = 'all';
let editingTaskId = null;

function showDashboard(displayName, email) {
  loginPanel.classList.add("portal-hidden");
  dashboardPanel.classList.remove("portal-hidden");
  recoveryPanel.classList.add("portal-hidden");
  document.querySelector("#account-settings-panel")?.classList.add("portal-hidden");
  document.querySelector("#portal-menu")?.classList.remove("portal-hidden");
  document.querySelector("#owner-greeting").textContent = `Signed in as ${displayName}`;
  document.querySelector("#account-email").value = "";
  document.querySelector("#account-password").value = "";
  showMessage(accountMessage, "");
  loadTasks();
  loadFinancials();
}

async function verifyOwnerAccess() {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    showLogin();
    return false;
  }

  const { data: owner, error } = await supabase
    .from("owner_access")
    .select("display_name")
    .eq("owner_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !owner) {
    await supabase.auth.signOut();
    showLogin("This account is not authorized to access the owner dashboard.");
    return false;
  }

  currentUserId = user.id;
  currentOwnerName = owner.display_name;
  showDashboard(owner.display_name, user.email || "");
  return true;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginButton.disabled = true;
  loginButton.textContent = "Signing In…";
  showMessage(loginMessage, "");

  const email = document.querySelector("#login-email").value.trim();
  const password = document.querySelector("#login-password").value;
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    showMessage(loginMessage, "Sign-in failed. Check your email and password, then try again.", "error");
  } else {
    await verifyOwnerAccess();
  }

  loginButton.disabled = false;
  loginButton.textContent = "Sign In";
});

document.querySelector("#forgot-password").addEventListener("click", async () => {
  const email = document.querySelector("#login-email").value.trim();
  if (!email) {
    showMessage(loginMessage, "Enter your account email address first.", "error");
    return;
  }
  showMessage(loginMessage, "Sending password reset email…");
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  showMessage(
    loginMessage,
    error ? "Unable to send a reset email. Check the address and try again." : "If that account exists, Supabase will send a password reset email.",
    error ? "error" : "success"
  );
});

document.querySelector("#sign-out").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showLogin("You have been signed out.");
});

function openAccountSettings() {
  dashboardPanel.classList.add("portal-hidden");
  document.querySelector("#account-settings-panel")?.classList.remove("portal-hidden");
  document.querySelector("#portal-menu")?.removeAttribute("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
function openDashboardHome() {
  document.querySelector("#account-settings-panel")?.classList.add("portal-hidden");
  dashboardPanel.classList.remove("portal-hidden");
  document.querySelector("#portal-menu")?.removeAttribute("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
document.querySelector("#menu-account-settings")?.addEventListener("click",openAccountSettings);
document.querySelector("#menu-dashboard")?.addEventListener("click",function(event){event.preventDefault();openDashboardHome();});
document.querySelector("#back-to-dashboard")?.addEventListener("click",openDashboardHome);

accountForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  accountSave.disabled = true;
  accountSave.textContent = "Saving…";
  showMessage(accountMessage, "");

  const newEmail = document.querySelector("#account-email").value.trim();
  const newPassword = document.querySelector("#account-password").value;
  const updates = {};
  if (newEmail) updates.email = newEmail;
  if (newPassword) updates.password = newPassword;

  if (!Object.keys(updates).length) {
    showMessage(accountMessage, "Enter a new email address or password first.", "error");
  } else if (newPassword && newPassword.length < 8) {
    showMessage(accountMessage, "Use a password with at least 8 characters.", "error");
  } else {
    const { error } = await supabase.auth.updateUser(updates);
    if (error) {
      showMessage(accountMessage, error.message, "error");
    } else {
      showMessage(
        accountMessage,
        newEmail && newPassword
          ? "Changes submitted. Check your email for any required verification."
          : newEmail
            ? "Email change submitted. Check your inboxes for verification instructions."
            : "Password updated successfully.",
        "success"
      );
      document.querySelector("#account-email").value = "";
      document.querySelector("#account-password").value = "";
    }
  }

  accountSave.disabled = false;
  accountSave.textContent = "Save Account Changes";
});

recoveryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#recovery-password").value;
  if (password.length < 8) {
    showMessage(recoveryMessage, "Use a password with at least 8 characters.", "error");
    return;
  }
  recoverySave.disabled = true;
  recoverySave.textContent = "Updating…";
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    showMessage(recoveryMessage, error.message, "error");
  } else {
    history.replaceState(null, "", window.location.pathname);
    await verifyOwnerAccess();
    showMessage(accountMessage, "Your password has been updated.", "success");
  }
  recoverySave.disabled = false;
  recoverySave.textContent = "Update Password";
});


// Shared Tasks & Planning
const taskModal = document.querySelector("#task-modal");
const taskForm = document.querySelector("#task-form");
const taskList = document.querySelector("#tasks-list");
const taskSave = document.querySelector("#task-save");
const taskFormMessage = document.querySelector("#task-form-message");

function escapeTaskText(value) {
  return String(value ?? "").replace(/[&<>"']/g, function(char) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char];
  });
}
function localDateTimeValue(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16);
}
function formatTaskDate(value) {
  if (!value) return "";
  const date = new Date(value + (String(value).length === 10 ? "T12:00:00" : ""));
  return date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
function formatTaskTime(value) {
  return value ? new Date(value).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"}) : "";
}
function taskAssigneeName(id) {
  return taskAssignees.find(function(person){return person.owner_id===id;})?.display_name || "Unassigned";
}
function renderTodayTodo() {
  const dueTarget=document.querySelector("#today-due-tasks");
  const undatedTarget=document.querySelector("#today-undated-tasks");
  const progressTarget=document.querySelector("#today-in-progress-tasks");
  if(!dueTarget||!undatedTarget||!progressTarget)return;
  const today=new Date();
  const tomorrow=new Date(today.getFullYear(),today.getMonth(),today.getDate()+1);
  const dateKey=function(date){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");};
  const todayKey=dateKey(today),tomorrowKey=dateKey(tomorrow);
  const relevant=sharedTasks.filter(function(task){
    return task.status!=="completed"&&(!task.assignee_id||task.assignee_id===currentUserId);
  });
  const todo=relevant.filter(function(task){return task.status==="todo";});
  const due=todo.filter(function(task){return task.due_date&&task.due_date>=todayKey&&task.due_date<=tomorrowKey;})
    .sort(function(a,b){return a.due_date.localeCompare(b.due_date)||(a.starts_at||"").localeCompare(b.starts_at||"");});
  const undated=todo.filter(function(task){return !task.due_date;})
    .sort(function(a,b){return (a.starts_at||"9999").localeCompare(b.starts_at||"9999");});
  const inProgress=relevant.filter(function(task){return task.status==="in_progress";})
    .sort(function(a,b){return (b.updated_at||b.created_at||"").localeCompare(a.updated_at||a.created_at||"");});
  const render=function(items,target,emptyText){
    if(!items.length){target.innerHTML='<p class="today-task-empty">'+emptyText+'</p>';return;}
    target.innerHTML=items.map(function(task){
      const dueLabel=task.due_date?"Due "+formatTaskDate(task.due_date):"No due date";
      const assignee=task.assignee_id?taskAssigneeName(task.assignee_id):"Unassigned";
      return '<button type="button" class="today-task-link" data-open-task="'+escapeTaskText(task.id)+'"><span class="today-task-name">'+escapeTaskText(task.title)+'</span><span class="today-task-meta">'+escapeTaskText(dueLabel)+' · '+escapeTaskText(assignee)+'</span></button>';
    }).join("");
  };
  render(inProgress,progressTarget,"No tasks in progress.");
  render(due,dueTarget,"No tasks assigned to you and due today or tomorrow.");
  render(undated,undatedTarget,"No open tasks without a due date.");
}

function populateTaskAssignees() {
  const options = taskAssignees.map(function(person) {
    return '<option value="' + escapeTaskText(person.owner_id) + '">' + escapeTaskText(person.display_name) + '</option>';
  }).join("");
  document.querySelector("#task-assignee").innerHTML = '<option value="">Unassigned</option>' + options;
  document.querySelector("#task-assignee-filter").innerHTML = '<option value="all">Everyone</option><option value="unassigned">Unassigned</option>' + options;
}
function renderTaskStats() {
  const today = financeToday();
  const openCount=sharedTasks.filter(function(t){return t.status!=="completed";}).length;
  const dueCount=sharedTasks.filter(function(t){return t.status!=="completed" && t.due_date===today;}).length;
  document.querySelector("#task-open-count").textContent = openCount;
  document.querySelector("#task-due-count").textContent = dueCount;
  document.querySelector("#task-scheduled-count").textContent = sharedTasks.filter(function(t){return t.status!=="completed" && t.starts_at;}).length;
  document.querySelector("#task-done-count").textContent = sharedTasks.filter(function(t){return t.status==="completed";}).length;
  document.querySelector("#overview-open-tasks").textContent=openCount;
  document.querySelector("#overview-due-tasks").textContent=dueCount+" due today";
  renderTodayTodo();
}
function renderTasks() {
  renderTaskStats();
  const assigneeFilter = document.querySelector("#task-assignee-filter").value;
  let tasks = sharedTasks.slice();
  if (activeTaskFilter !== "all") tasks = tasks.filter(function(t){return t.status===activeTaskFilter;});
  if (assigneeFilter === "unassigned") tasks = tasks.filter(function(t){return !t.assignee_id;});
  else if (assigneeFilter !== "all") tasks = tasks.filter(function(t){return t.assignee_id===assigneeFilter;});
  tasks.sort(function(a,b) {
    if (a.status==="completed" && b.status!=="completed") return 1;
    if (b.status==="completed" && a.status!=="completed") return -1;
    const da = a.starts_at || (a.due_date ? a.due_date+"T23:59:59" : "9999");
    const db = b.starts_at || (b.due_date ? b.due_date+"T23:59:59" : "9999");
    return da.localeCompare(db);
  });
  if (!tasks.length) {
    taskList.innerHTML = '<p class="task-empty">' + (sharedTasks.length ? "No tasks match these filters." : "No tasks yet. Add your first task to get planning.") + '</p>';
    return;
  }
  taskList.innerHTML = tasks.map(function(task) {
    const due = task.due_date ? '<span>Due ' + escapeTaskText(formatTaskDate(task.due_date)) + '</span>' : "";
    const schedule = task.starts_at ? '<span>◷ ' + escapeTaskText(formatTaskDate(task.starts_at.slice(0,10))) + ' · ' + escapeTaskText(formatTaskTime(task.starts_at)) + (task.ends_at ? '–' + escapeTaskText(formatTaskTime(task.ends_at)) : '') + '</span>' : "";
    const overdue = task.due_date && task.status!=="completed" && task.due_date<new Date().toLocaleDateString("en-CA");
    const statusLabel = task.status==="in_progress" ? "In Progress" : task.status==="todo" ? "To Do" : "Completed";
    return '<article class="task-row" data-task-id="' + escapeTaskText(task.id) + '">' +
      '<input class="task-check" type="checkbox" data-task-complete="' + escapeTaskText(task.id) + '" aria-label="Mark task complete" ' + (task.status==="completed" ? "checked" : "") + '>' +
      '<div class="task-main"><div class="task-title-line"><span class="task-title ' + (task.status==="completed" ? "is-complete" : "") + '">' + escapeTaskText(task.title) + '</span><span class="task-tag ' + escapeTaskText(task.priority) + '">' + escapeTaskText(task.priority) + '</span><span class="task-tag ' + escapeTaskText(task.status) + '">' + statusLabel + '</span></div>' +
      (task.description ? '<p class="task-description">' + escapeTaskText(task.description) + '</p>' : "") +
      '<div class="task-meta"><span>Assigned: ' + escapeTaskText(taskAssigneeName(task.assignee_id)) + '</span>' +
      (due ? '<span class="' + (overdue ? "task-overdue" : "") + '">' + due + '</span>' : "") + schedule + '</div></div>' +
      '<div class="task-row-actions">' + (task.starts_at ? '<button type="button" data-task-calendar="' + escapeTaskText(task.id) + '">Add To Calendar</button>' : "") +
      '<button type="button" data-task-edit="' + escapeTaskText(task.id) + '">Edit</button><button type="button" data-task-delete="' + escapeTaskText(task.id) + '">Delete</button></div></article>';
  }).join("");
}
async function loadTasks() {
  if (!currentUserId || !taskList) return;
  taskList.innerHTML = '<p class="task-empty">Loading shared tasks…</p>';
  const results = await Promise.all([supabase.from("owner_access").select("owner_id,display_name").eq("is_active",true),supabase.from("tasks").select("*").order("created_at",{ascending:false})]);
  if (results[0].error || results[1].error) {
    taskList.innerHTML = '<p class="task-empty">Unable to load tasks. Refresh the page and try again.</p>';
    return;
  }
  taskAssignees = results[0].data || [];
  sharedTasks = results[1].data || [];
  populateTaskAssignees();
  renderTasks();
}
function openTaskModal(task) {
  editingTaskId = task ? task.id : null;
  taskForm.reset();
  taskFormMessage.textContent = "";
  document.querySelector("#task-modal-title").textContent = task ? "Edit Task" : "Create A Task";
  document.querySelector("#task-title").value = task ? task.title : "";
  document.querySelector("#task-description").value = task ? task.description : "";
  document.querySelector("#task-assignee").value = task ? (task.assignee_id || "") : "";
  document.querySelector("#task-priority").value = task ? task.priority : "normal";
  document.querySelector("#task-status").value = task ? task.status : "todo";
  document.querySelector("#task-due-date").value = task ? (task.due_date || "") : "";
  document.querySelector("#task-start").value = task ? localDateTimeValue(task.starts_at) : "";
  document.querySelector("#task-end").value = task ? localDateTimeValue(task.ends_at) : "";
  taskSave.textContent = task ? "Save Changes" : "Save Task";
  taskModal.classList.remove("portal-hidden");
  document.querySelector("#task-title").focus();
}
function closeTaskModal() {
  taskModal.classList.add("portal-hidden");
  editingTaskId = null;
}
function downloadTaskCalendar(task) {
  if (!task.starts_at) return;
  const start = new Date(task.starts_at);
  const end = task.ends_at ? new Date(task.ends_at) : new Date(start.getTime()+3600000);
  const toIcs = function(date){return date.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");};
  const esc = function(value){return String(value||"").replace(/\\/g,"\\\\").replace(/,/g,"\\,").replace(/;/g,"\\;").replace(/\n/g,"\\n");};
  const lines = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//JM Business Solutions//Tasks//EN","BEGIN:VEVENT","UID:"+task.id+"@jmb-business-solutions","DTSTAMP:"+toIcs(new Date()),"DTSTART:"+toIcs(start),"DTEND:"+toIcs(end),"SUMMARY:"+esc(task.title),"DESCRIPTION:"+esc(task.description),"END:VEVENT","END:VCALENDAR"];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
  const link = document.createElement("a");
  link.href=url; link.download=(task.title.replace(/[^a-z0-9-_]+/gi,"-").slice(0,60)||"jm-task")+".ics";
  link.click(); URL.revokeObjectURL(url);
}
document.querySelector("#add-task")?.addEventListener("click",function(){openTaskModal(null);});
document.querySelector("#task-close")?.addEventListener("click",closeTaskModal);
document.querySelector("#task-cancel")?.addEventListener("click",closeTaskModal);
taskModal?.addEventListener("click",function(event){if(event.target===taskModal) closeTaskModal();});
document.querySelectorAll("[data-task-filter]").forEach(function(button) {
  button.addEventListener("click",function(){
    activeTaskFilter=button.dataset.taskFilter;
    document.querySelectorAll("[data-task-filter]").forEach(function(item){item.classList.toggle("is-active",item===button);});
    renderTasks();
  });
});
document.querySelector("#task-assignee-filter")?.addEventListener("change",renderTasks);
function navigateToTasks(taskId) {
  const accountPanel=document.querySelector("#account-settings-panel");
  accountPanel?.classList.add("portal-hidden");
  dashboardPanel.classList.remove("portal-hidden");
  const tab=document.querySelector("#tasks-tab");
  if(tab) {
    tab.open=true;
    localStorage.setItem("jmb-dashboard-tab-"+tab.id,"open");
  }
  if(taskId) {
    activeTaskFilter="all";
    document.querySelectorAll("[data-task-filter]").forEach(function(button){button.classList.toggle("is-active",button.dataset.taskFilter==="all");});
    const assigneeFilter=document.querySelector("#task-assignee-filter");
    if(assigneeFilter)assigneeFilter.value="all";
    renderTasks();
    requestAnimationFrame(function(){
      const row=taskList.querySelector('[data-task-id="'+CSS.escape(taskId)+'"]');
      if(row)row.scrollIntoView({behavior:"smooth",block:"center"});
    });
  } else {
    document.querySelector("#tasks-section")?.scrollIntoView({behavior:"smooth",block:"start"});
  }
}
let selectedOverviewTaskId=null;
function openOverviewTask(task) {
  if(!task)return;
  selectedOverviewTaskId=task.id;
  const modal=document.querySelector("#task-detail-modal");
  document.querySelector("#task-detail-title").textContent=task.title;
  document.querySelector("#task-detail-description").textContent=task.description||"No additional details.";
  const due=task.due_date?"Due "+formatTaskDate(task.due_date):"No due date";
  const status=task.status==="in_progress"?"In Progress":"To Do";
  document.querySelector("#task-detail-meta").innerHTML=
    '<span>Assigned: '+escapeTaskText(taskAssigneeName(task.assignee_id))+'</span><span>'+escapeTaskText(due)+'</span><span>Status: '+status+'</span><span>Priority: '+escapeTaskText(task.priority||"normal")+'</span>';
  const primary=document.querySelector("#task-detail-primary");
  primary.textContent=task.status==="in_progress"?"Mark Complete":"Promote To In-Progress";
  modal.classList.remove("portal-hidden");
}
function closeOverviewTask() {
  document.querySelector("#task-detail-modal").classList.add("portal-hidden");
  selectedOverviewTaskId=null;
}
async function updateOverviewTaskStatus(status) {
  const task=sharedTasks.find(function(item){return item.id===selectedOverviewTaskId;});
  if(!task)return;
  const result=await supabase.from("tasks").update({status:status}).eq("id",task.id);
  if(result.error){window.alert("Unable to update this task. Please try again.");return;}
  closeOverviewTask();
  await loadTasks();
}
document.querySelector("#today-todo-section")?.addEventListener("click",function(event){
  const taskLink=event.target.closest("[data-open-task]");
  if(taskLink){
    const task=sharedTasks.find(function(item){return item.id===taskLink.dataset.openTask;});
    openOverviewTask(task);
  }
});
document.querySelector("#task-detail-close")?.addEventListener("click",closeOverviewTask);
document.querySelector("#task-detail-modal")?.addEventListener("click",function(event){if(event.target===this)closeOverviewTask();});
document.querySelector("#task-detail-edit")?.addEventListener("click",function(){
  const task=sharedTasks.find(function(item){return item.id===selectedOverviewTaskId;});
  if(task){closeOverviewTask();openTaskModal(task);}
});
document.querySelector("#task-detail-delete")?.addEventListener("click",async function(){
  const task=sharedTasks.find(function(item){return item.id===selectedOverviewTaskId;});
  if(!task)return;
  if(window.confirm('Delete "'+task.title+'"?')){
    const result=await supabase.from("tasks").delete().eq("id",task.id);
    if(result.error){window.alert("Unable to delete this task. Please try again.");return;}
    closeOverviewTask();
    await loadTasks();
  }
});
document.querySelector("#task-detail-primary")?.addEventListener("click",function(){
  const task=sharedTasks.find(function(item){return item.id===selectedOverviewTaskId;});
  if(task)updateOverviewTaskStatus(task.status==="in_progress"?"completed":"in_progress");
});
document.querySelector("#today-view-all")?.addEventListener("click",function(){navigateToTasks(null);});
document.querySelectorAll("[data-nav-section]").forEach(function(card){
  const navigate=function(){
    const section=card.dataset.navSection;
    const tab=document.querySelector(section==="financials"?"#financials-tab":"#tasks-tab");
    if(tab){tab.open=true;localStorage.setItem("jmb-dashboard-tab-"+tab.id,"open");}
    document.querySelector(section==="financials"?"#finance-section":"#tasks-section")?.scrollIntoView({behavior:"smooth",block:"start"});
  };
  card.addEventListener("click",navigate);
  card.addEventListener("keydown",function(event){if(event.key==="Enter"||event.key===" "){event.preventDefault();navigate();}});
});
taskList?.addEventListener("click",async function(event) {
  const edit=event.target.closest("[data-task-edit]");
  const remove=event.target.closest("[data-task-delete]");
  const calendar=event.target.closest("[data-task-calendar]");
  if (edit) {const task=sharedTasks.find(function(t){return t.id===edit.dataset.taskEdit;});if(task) openTaskModal(task);}
  if (calendar) {const task=sharedTasks.find(function(t){return t.id===calendar.dataset.taskCalendar;});if(task) downloadTaskCalendar(task);}
  if (remove) {
    const task=sharedTasks.find(function(t){return t.id===remove.dataset.taskDelete;});
    if(task && window.confirm('Delete "'+task.title+'"?')) {
      const result=await supabase.from("tasks").delete().eq("id",task.id);
      if(result.error) window.alert("Unable to delete this task. Please try again."); else await loadTasks();
    }
  }
});
taskList?.addEventListener("change",async function(event) {
  const checkbox=event.target.closest("[data-task-complete]");
  if(!checkbox) return;
  const result=await supabase.from("tasks").update({status:checkbox.checked?"completed":"todo"}).eq("id",checkbox.dataset.taskComplete);
  if(result.error){window.alert("Unable to update this task. Please try again.");checkbox.checked=!checkbox.checked;} else await loadTasks();
});
taskForm?.addEventListener("submit",async function(event) {
  event.preventDefault();
  const startValue=document.querySelector("#task-start").value;
  const endValue=document.querySelector("#task-end").value;
  if(startValue && !endValue){taskFormMessage.textContent="Add an end time for this scheduled task.";return;}
  if(!startValue && endValue){taskFormMessage.textContent="Add a start time or clear the end time.";return;}
  if(startValue && endValue && new Date(endValue)<=new Date(startValue)){taskFormMessage.textContent="The end time must be after the start time.";return;}
  const payload={
    title:document.querySelector("#task-title").value.trim(),
    description:document.querySelector("#task-description").value.trim(),
    assignee_id:document.querySelector("#task-assignee").value||null,
    priority:document.querySelector("#task-priority").value,
    status:document.querySelector("#task-status").value,
    due_date:document.querySelector("#task-due-date").value||null,
    starts_at:startValue?new Date(startValue).toISOString():null,
    ends_at:endValue?new Date(endValue).toISOString():null
  };
  taskSave.disabled=true;taskSave.textContent="Saving…";taskFormMessage.textContent="";
  const result=editingTaskId
    ? await supabase.from("tasks").update(payload).eq("id",editingTaskId)
    : await supabase.from("tasks").insert({...payload,created_by:currentUserId});
  taskSave.disabled=false;taskSave.textContent=editingTaskId?"Save Changes":"Save Task";
  if(result.error){taskFormMessage.textContent="Unable to save this task. Please check your connection and try again.";return;}
  closeTaskModal();await loadTasks();
});


// Business Overview: operating activity, flipping activity, and owner capital ledger.
let financeOwners = [];
let activityRecords = [];
let capitalEntries = [];
let investmentHoldings = [];
let editingInvestmentId = null;
let inventoryItems = [];
let editingInventoryId = null;

function financeEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, function(char) {
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char];
  });
}
function financeToday() {
  const now=new Date();
  return now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
}
function financeMoney(value) {
  return new Intl.NumberFormat(undefined,{style:"currency",currency:"USD"}).format(Number(value)||0);
}
function financeDate(value) {
  if (!value) return "—";
  return new Date(value+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
function financeTimestampDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
function financeOwnerName(id) {
  return financeOwners.find(function(owner){return owner.owner_id===id;})?.display_name || "Former Owner";
}
function financeSetMessage(id,message) {
  document.querySelector("#"+id).textContent=message||"";
}
function openFinanceModal(id) {
  const modal=document.querySelector("#"+id);
  modal.classList.remove("portal-hidden");
}
function closeFinanceModal(id) {
  document.querySelector("#"+id).classList.add("portal-hidden");
}
function renderActivityRows(type,targetId) {
  const rows=activityRecords.filter(function(item){return item.activity_type===type;});
  const target=document.querySelector("#"+targetId);
  if(!rows.length){target.innerHTML='<tr><td colspan="6" class="finance-empty">No '+(type==="business"?"business":"flipping")+' activity recorded yet.</td></tr>';return;}
  target.innerHTML=rows.map(function(item){
    const label=item.direction==="income"?"Income":"Expense";
    const amountClass=item.direction==="income"?"income":"expense";
    const category=[item.category,item.platform].filter(Boolean).join(" · ");
    return '<tr><td>'+financeEscape(financeDate(item.occurred_on))+'</td><td>'+financeEscape(item.description)+'</td><td>'+financeEscape(category||"Other")+'</td><td>'+label+'</td><td class="finance-amount '+amountClass+'">'+(item.direction==="income"?"+":"−")+financeMoney(item.amount)+'</td><td><button class="finance-delete" type="button" data-delete-activity="'+financeEscape(item.id)+'">Delete</button></td></tr>';
  }).join("");
}
function renderCapitalRows() {
  const target=document.querySelector("#owner-capital-rows");
  if(!capitalEntries.length){target.innerHTML='<tr><td colspan="6" class="finance-empty">No owner deposits or withdrawals recorded yet.</td></tr>';return;}
  target.innerHTML=capitalEntries.map(function(item){
    const deposit=item.entry_type==="deposit";
    return '<tr><td>'+financeEscape(financeDate(item.occurred_on))+'</td><td>'+financeEscape(financeOwnerName(item.owner_id))+'</td><td>'+(deposit?"Deposit":"Withdrawal")+'</td><td>'+financeEscape(item.note||"—")+'</td><td class="finance-amount '+(deposit?"deposit":"withdrawal")+'">'+(deposit?"+":"−")+financeMoney(item.amount)+'</td><td><button class="finance-delete" type="button" data-delete-capital="'+financeEscape(item.id)+'">Delete</button></td></tr>';
  }).join("");
}
function renderOwnerCapitalSummary() {
  const target=document.querySelector("#owner-capital-summary");
  if(!financeOwners.length){target.innerHTML='<div class="finance-empty">No active owners found.</div>';return;}
  target.innerHTML=financeOwners.map(function(owner){
    const entries=capitalEntries.filter(function(item){return item.owner_id===owner.owner_id;});
    const deposited=entries.filter(function(item){return item.entry_type==="deposit";}).reduce(function(sum,item){return sum+Number(item.amount);},0);
    const withdrawn=entries.filter(function(item){return item.entry_type==="withdrawal";}).reduce(function(sum,item){return sum+Number(item.amount);},0);
    return '<article class="owner-capital-card"><h4>'+financeEscape(owner.display_name)+'</h4><div class="owner-capital-values"><div><span>Deposited</span><strong>'+financeMoney(deposited)+'</strong></div><div><span>Withdrawn</span><strong>'+financeMoney(withdrawn)+'</strong></div><div><span>Net In</span><strong>'+financeMoney(deposited-withdrawn)+'</strong></div></div></article>';
  }).join("");
}
function renderInventory() {
  const total=inventoryItems.reduce(function(sum,item){
    const value=item.estimated_value===null||item.estimated_value===""?0:Number(item.estimated_value);
    return Number.isFinite(value)?sum+value:sum;
  },0);
  document.querySelector("#inventory-total-value").textContent=financeMoney(total);
  document.querySelector("#inventory-item-count").textContent=String(inventoryItems.length);
  const target=document.querySelector("#inventory-item-rows");
  if(!inventoryItems.length){
    target.innerHTML='<tr><td colspan="4" class="finance-empty">No inventory recorded yet. Add your first item to get started.</td></tr>';
    return;
  }
  target.innerHTML=inventoryItems.map(function(item){
    const name=item.name?financeEscape(item.name):"";
    const hasValue=item.estimated_value!==null&&item.estimated_value!=="";
    const value=hasValue?financeMoney(item.estimated_value):"";
    const actions='<div class="investment-actions"><button type="button" data-edit-inventory="'+financeEscape(item.id)+'">Edit</button><button type="button" data-delete-inventory="'+financeEscape(item.id)+'">Delete</button></div>';
    return '<tr><td class="'+(name?"":"inventory-missing")+'">'+name+'</td><td class="'+(hasValue?"":"inventory-missing")+'">'+value+'</td><td>'+financeDate(item.date_added)+'</td><td>'+actions+'</td></tr>';
  }).join("");
}
function openInventoryModal(item) {
  editingInventoryId=item?item.id:null;
  const form=document.querySelector("#inventory-form");
  form.reset();
  financeSetMessage("inventory-message","");
  document.querySelector("#inventory-modal-title").textContent=item?"Edit Inventory Item":"Add Inventory Item";
  document.querySelector("#inventory-save").textContent=item?"Save Changes":"Save Inventory Item";
  document.querySelector("#inventory-name").value=item?.name||"";
  document.querySelector("#inventory-value").value=item?.estimated_value??"";
  openFinanceModal("inventory-modal");
}
document.querySelector("#add-inventory-item")?.addEventListener("click",function(){openInventoryModal(null);});
["inventory-close","inventory-cancel"].forEach(function(id){document.querySelector("#"+id)?.addEventListener("click",function(){closeFinanceModal("inventory-modal");});});
document.querySelector("#inventory-form")?.addEventListener("submit",async function(event){
  event.preventDefault();
  const rawValue=document.querySelector("#inventory-value").value.trim();
  const value=rawValue===""?null:Number(rawValue);
  if(value!==null&&(!Number.isFinite(value)||value<0)){
    financeSetMessage("inventory-message","Enter a valid non-negative estimated value, or leave it blank.");
    return;
  }
  const payload={
    name:document.querySelector("#inventory-name").value.trim()||null,
    estimated_value:value
  };
  const save=document.querySelector("#inventory-save");
  save.disabled=true;save.textContent="Saving…";
  const result=editingInventoryId
    ? await supabase.from("owner_inventory_items").update(payload).eq("id",editingInventoryId)
    : await supabase.from("owner_inventory_items").insert({...payload,created_by:currentUserId});
  save.disabled=false;save.textContent=editingInventoryId?"Save Changes":"Save Inventory Item";
  if(result.error){financeSetMessage("inventory-message","Unable to save this inventory item. Please try again.");return;}
  closeFinanceModal("inventory-modal");
  await loadFinancials();
});
document.querySelector("#inventory-section")?.addEventListener("click",async function(event){
  const edit=event.target.closest("[data-edit-inventory]");
  const remove=event.target.closest("[data-delete-inventory]");
  if(edit){
    const item=inventoryItems.find(function(row){return row.id===edit.dataset.editInventory;});
    if(item)openInventoryModal(item);
  }
  if(remove){
    const item=inventoryItems.find(function(row){return row.id===remove.dataset.deleteInventory;});
    if(item&&window.confirm('Delete inventory item "'+(item.name||"Unnamed Item")+'"?')){
      const result=await supabase.from("owner_inventory_items").delete().eq("id",item.id);
      if(result.error)window.alert("Unable to delete this inventory item.");else await loadFinancials();
    }
  }
});

function renderFinance() {
  ["business","flipping"].forEach(function(type){
    const records=activityRecords.filter(function(item){return item.activity_type===type;});
    const income=records.filter(function(item){return item.direction==="income";}).reduce(function(sum,item){return sum+Number(item.amount);},0);
    const expenses=records.filter(function(item){return item.direction==="expense";}).reduce(function(sum,item){return sum+Number(item.amount);},0);
    const prefix=type==="business"?"business":"flipping";
    document.querySelector("#"+prefix+"-income").textContent=financeMoney(income);
    document.querySelector("#"+prefix+"-expenses").textContent=financeMoney(expenses);
    document.querySelector("#"+prefix+"-net").textContent=financeMoney(income-expenses);
  });
  renderActivityRows("business","business-activity-rows");
  renderActivityRows("flipping","flipping-activity-rows");
  renderOwnerCapitalSummary();
  renderCapitalRows();
  renderInvestments();
  renderInventory();
  const businessNet=activityRecords.filter(function(x){return x.activity_type==="business"&&x.direction==="income";}).reduce(function(a,x){return a+Number(x.amount);},0)-activityRecords.filter(function(x){return x.activity_type==="business"&&x.direction==="expense";}).reduce(function(a,x){return a+Number(x.amount);},0);
  const flippingNet=activityRecords.filter(function(x){return x.activity_type==="flipping"&&x.direction==="income";}).reduce(function(a,x){return a+Number(x.amount);},0)-activityRecords.filter(function(x){return x.activity_type==="flipping"&&x.direction==="expense";}).reduce(function(a,x){return a+Number(x.amount);},0);
  const ownerNet=capitalEntries.reduce(function(a,x){return a+(x.entry_type==="deposit"?1:-1)*Number(x.amount);},0);
  document.querySelector("#overview-business-net").textContent=financeMoney(businessNet);
  document.querySelector("#overview-flipping-net").textContent=financeMoney(flippingNet);
  document.querySelector("#overview-owner-capital").textContent=financeMoney(ownerNet);

}
async function loadFinancials() {
  if(!currentUserId) return;
  const results=await Promise.all([
    supabase.from("owner_access").select("owner_id,display_name").eq("is_active",true),
    supabase.from("activity_transactions").select("*").order("occurred_on",{ascending:false}).order("created_at",{ascending:false}),
    supabase.from("owner_capital_entries").select("*").order("occurred_on",{ascending:false}).order("created_at",{ascending:false}),
    supabase.from("owner_investment_holdings").select("*").order("created_at",{ascending:false}),
    supabase.from("owner_inventory_items").select("*").order("date_added",{ascending:false}).order("created_at",{ascending:false})
  ]);
  if(results.some(function(result){return result.error;})){
    document.querySelector("#business-activity-rows").innerHTML='<tr><td colspan="6" class="finance-empty">Unable to load financial records. Refresh and try again.</td></tr>';
    document.querySelector("#flipping-activity-rows").innerHTML='<tr><td colspan="6" class="finance-empty">Unable to load financial records.</td></tr>';
    document.querySelector("#owner-capital-rows").innerHTML='<tr><td colspan="6" class="finance-empty">Unable to load owner entries.</td></tr>';
    document.querySelector("#investment-holding-rows").innerHTML='<tr><td colspan="10" class="finance-empty">Unable to load investment holdings. Refresh and try again.</td></tr>';
    return;
  }
  financeOwners=results[0].data||[];
  activityRecords=results[1].data||[];
  capitalEntries=results[2].data||[];
  investmentHoldings=results[3].data||[];
  inventoryItems=results[4].data||[];
  renderFinance();
}
document.querySelector("#add-activity")?.addEventListener("click",function(){
  document.querySelector("#activity-form").reset();
  document.querySelector("#activity-date").value=new Date().toLocaleDateString("en-CA");
  financeSetMessage("activity-message","");
  openFinanceModal("activity-modal");
});
document.querySelector("#add-capital-entry")?.addEventListener("click",function(){
  document.querySelector("#capital-form").reset();
  document.querySelector("#capital-date").value=new Date().toLocaleDateString("en-CA");
  document.querySelector("#capital-owner-label").textContent="This entry will be recorded under "+currentOwnerName+" based on your signed-in account.";
  financeSetMessage("capital-message","");
  openFinanceModal("capital-modal");
});
["activity-close","activity-cancel"].forEach(function(id){document.querySelector("#"+id)?.addEventListener("click",function(){closeFinanceModal("activity-modal");});});
["capital-close","capital-cancel"].forEach(function(id){document.querySelector("#"+id)?.addEventListener("click",function(){closeFinanceModal("capital-modal");});});
document.querySelectorAll(".finance-modal").forEach(function(modal){
  modal.addEventListener("click",function(event){if(event.target===modal) closeFinanceModal(modal.id);});
});
document.querySelector("#activity-form")?.addEventListener("submit",async function(event){
  event.preventDefault();
  const save=document.querySelector("#activity-save");
  const amount=Number(document.querySelector("#activity-amount").value);
  if(!Number.isFinite(amount)||amount<=0){financeSetMessage("activity-message","Enter an amount greater than zero.");return;}
  const payload={
    activity_type:document.querySelector("#activity-type").value,
    direction:document.querySelector("#activity-direction").value,
    amount:amount,
    occurred_on:document.querySelector("#activity-date").value,
    category:document.querySelector("#activity-category").value.trim()||"Other",
    platform:document.querySelector("#activity-platform").value.trim()||null,
    description:document.querySelector("#activity-description").value.trim(),
    created_by:currentUserId
  };
  save.disabled=true;save.textContent="Saving…";
  const result=await supabase.from("activity_transactions").insert(payload);
  save.disabled=false;save.textContent="Save Activity";
  if(result.error){financeSetMessage("activity-message","Unable to save this entry. Check the amount and try again.");return;}
  closeFinanceModal("activity-modal");await loadFinancials();
});
document.querySelector("#capital-form")?.addEventListener("submit",async function(event){
  event.preventDefault();
  const save=document.querySelector("#capital-save");
  const amount=Number(document.querySelector("#capital-amount").value);
  if(!Number.isFinite(amount)||amount<=0){financeSetMessage("capital-message","Enter an amount greater than zero.");return;}
  const payload={
    owner_id:currentUserId,
    entry_type:document.querySelector("#capital-type").value,
    amount:amount,
    occurred_on:document.querySelector("#capital-date").value,
    note:document.querySelector("#capital-note").value.trim()||null,
    created_by:currentUserId
  };
  save.disabled=true;save.textContent="Saving…";
  const result=await supabase.from("owner_capital_entries").insert(payload);
  save.disabled=false;save.textContent="Save Owner Entry";
  if(result.error){financeSetMessage("capital-message","Unable to save this owner entry. Check the details and try again.");return;}
  closeFinanceModal("capital-modal");await loadFinancials();
});
document.querySelector("#finance-section")?.addEventListener("click",async function(event){
  const activityDelete=event.target.closest("[data-delete-activity]");
  const capitalDelete=event.target.closest("[data-delete-capital]");
  if(activityDelete){
    const item=activityRecords.find(function(record){return record.id===activityDelete.dataset.deleteActivity;});
    if(item&&window.confirm('Delete the activity entry "'+item.description+'"?')){
      const result=await supabase.from("activity_transactions").delete().eq("id",item.id);
      if(result.error)window.alert("Unable to delete this entry.");else await loadFinancials();
    }
  }
  if(capitalDelete){
    const item=capitalEntries.find(function(record){return record.id===capitalDelete.dataset.deleteCapital;});
    if(item&&window.confirm("Delete this owner deposit / withdrawal entry?")){
      const result=await supabase.from("owner_capital_entries").delete().eq("id",item.id);
      if(result.error)window.alert("Unable to delete this owner entry.");else await loadFinancials();
    }
  }
});


function investmentAmounts(item) {
  const multiplier=1;
  const positionSign=item.asset_type==="option"&&item.option_position==="sold"?-1:1;
  const cost=Number(item.quantity)*Number(item.average_cost)*multiplier*positionSign;
  const value=Number(item.quantity)*Number(item.current_price)*multiplier*positionSign;
  return {cost:cost,value:value,profit:value-cost};
}
function renderInvestments() {
  const total=investmentHoldings.reduce(function(acc,item){const a=investmentAmounts(item);acc.cost+=a.cost;acc.value+=a.value;return acc;},{cost:0,value:0});
  const profit=total.value-total.cost;
  // Estimated total assets combines entered investment values and inventory estimates.
  const estimatedInvestmentValue=investmentHoldings.reduce(function(sum,item){
    const value=investmentAmounts(item).value;
    return Number.isFinite(value)?sum+value:sum;
  },0);
  const estimatedInventoryValue=inventoryItems.reduce(function(sum,item){
    const value=item.estimated_value===null||item.estimated_value===""?0:Number(item.estimated_value);
    return Number.isFinite(value)?sum+value:sum;
  },0);
  const overviewAssets=document.querySelector("#overview-total-assets");
  if(overviewAssets) overviewAssets.textContent=financeMoney(estimatedInvestmentValue+estimatedInventoryValue);
  document.querySelector("#investment-cost-basis").textContent=financeMoney(total.cost);
  document.querySelector("#investment-market-value").textContent=financeMoney(total.value);
  const profitEl=document.querySelector("#investment-unrealized");
  profitEl.textContent=(profit>0?"+":profit<0?"−":"")+financeMoney(Math.abs(profit));
  profitEl.classList.toggle("investment-positive",profit>0);
  profitEl.classList.toggle("investment-negative",profit<0);
  const target=document.querySelector("#investment-holding-rows");
  if(!investmentHoldings.length){target.innerHTML='<tr><td colspan="10" class="finance-empty">No stocks or options recorded yet. Add your first holding to get started.</td></tr>';return;}
  target.innerHTML=investmentHoldings.map(function(item){
    const a=investmentAmounts(item);
    const isOption=item.asset_type==="option";
    const details=isOption
      ? (item.option_position.toUpperCase()+" "+item.option_type.toUpperCase()+" · $"+financeEscape(Number(item.strike_price).toLocaleString(undefined,{maximumFractionDigits:4}))+" · Exp "+financeEscape(financeDate(item.expiration_date)))
      : "Common stock";
    const qty=Number(item.quantity).toLocaleString(undefined,{maximumFractionDigits:6})+(isOption?" contracts":" shares");
    const pnlClass=a.profit>0?"investment-positive":a.profit<0?"investment-negative":"";
    const actions='<div class="investment-actions"><button type="button" data-edit-investment="'+financeEscape(item.id)+'">Edit</button><button type="button" data-delete-investment="'+financeEscape(item.id)+'">Delete</button></div>';
    return '<tr><td><span class="investment-holding-name">'+financeEscape(item.symbol)+'</span><br><span style="font-size:10px;color:#8493a0">'+details+'</span></td><td><span class="investment-type-pill">'+(isOption?"Option":"Stock")+'</span></td><td>'+qty+'</td><td>'+financeMoney(item.average_cost)+'</td><td>'+financeMoney(item.current_price)+'</td><td>'+financeTimestampDate(item.price_last_updated_at)+'</td><td>'+financeMoney(a.cost)+'</td><td>'+financeMoney(a.value)+'</td><td class="'+pnlClass+'">'+(a.profit>0?"+":a.profit<0?"−":"")+financeMoney(Math.abs(a.profit))+'</td><td>'+actions+'</td></tr>';
  }).join("");
}
function updateInvestmentFormFields() {
  const isOption=document.querySelector("#investment-asset-type").value==="option";
  document.querySelectorAll(".investment-option-only").forEach(function(field){field.classList.toggle("portal-hidden",!isOption);});
  document.querySelector("#investment-quantity-label").textContent=isOption?"Number Of Contracts":"Number Of Shares";
  document.querySelector("#investment-average-cost-label").textContent=isOption?"Entry Price Per Contract ($)":"Purchase Price Per Share ($)";
  document.querySelector("#investment-current-price-label").textContent=isOption?"Estimated Price Per Contract ($)":"Estimated Price Per Share ($)";
  document.querySelector("#investment-strike").required=isOption;
  document.querySelector("#investment-expiration").required=isOption;
}
function openInvestmentModal(item) {
  editingInvestmentId=item?item.id:null;
  const form=document.querySelector("#investment-form");
  form.reset();
  financeSetMessage("investment-message","");
  document.querySelector("#investment-modal-title").textContent=item?"Edit Holding":"Add Holding";
  document.querySelector("#investment-save").textContent=item?"Save Changes":"Save Holding";
  document.querySelector("#investment-asset-type").value=item?item.asset_type:"stock";
  document.querySelector("#investment-symbol").value=item?item.symbol:"";
  document.querySelector("#investment-quantity").value=item?item.quantity:"";
  document.querySelector("#investment-average-cost").value=item?item.average_cost:"";
  document.querySelector("#investment-current-price").value=item?item.current_price:"";
  document.querySelector("#investment-option-type").value=item?(item.option_type||"call"):"call";
  document.querySelector("#investment-option-position").value=item?(item.option_position||"buy"):"buy";
  document.querySelector("#investment-strike").value=item?(item.strike_price??""):"";
  document.querySelector("#investment-expiration").value=item?(item.expiration_date||""):"";
  updateInvestmentFormFields();
  openFinanceModal("investment-modal");
}
document.querySelector("#add-investment")?.addEventListener("click",function(){openInvestmentModal(null);});
document.querySelector("#investment-asset-type")?.addEventListener("change",updateInvestmentFormFields);
["investment-close","investment-cancel"].forEach(function(id){document.querySelector("#"+id)?.addEventListener("click",function(){closeFinanceModal("investment-modal");});});
document.querySelector("#investment-form")?.addEventListener("submit",async function(event){
  event.preventDefault();
  const assetType=document.querySelector("#investment-asset-type").value;
  const quantity=Number(document.querySelector("#investment-quantity").value);
  const averageCost=Number(document.querySelector("#investment-average-cost").value);
  const currentPrice=Number(document.querySelector("#investment-current-price").value);
  const symbol=document.querySelector("#investment-symbol").value.trim().toUpperCase();
  if(!/^[A-Z0-9.]{1,12}$/.test(symbol)){financeSetMessage("investment-message","Enter a valid ticker symbol.");return;}
  if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(averageCost)||averageCost<0||!Number.isFinite(currentPrice)||currentPrice<0){financeSetMessage("investment-message","Enter a valid quantity and non-negative prices.");return;}
  const payload={
    owner_id:currentUserId,
    asset_type:assetType,
    symbol:symbol,
    quantity:quantity,
    average_cost:averageCost,
    current_price:currentPrice,
    option_type:assetType==="option"?document.querySelector("#investment-option-type").value:null,
    option_position:assetType==="option"?document.querySelector("#investment-option-position").value:null,
    strike_price:assetType==="option"?Number(document.querySelector("#investment-strike").value):null,
    expiration_date:assetType==="option"?document.querySelector("#investment-expiration").value:null,
    created_by:currentUserId
  };
  if(assetType==="option"&&(!Number.isFinite(payload.strike_price)||payload.strike_price<0||!payload.expiration_date||!["buy","sold"].includes(payload.option_position))){financeSetMessage("investment-message","Enter a valid strike price and expiration date.");return;}
  const save=document.querySelector("#investment-save");
  save.disabled=true;save.textContent="Saving…";
  const result=editingInvestmentId
    ? await supabase.from("owner_investment_holdings").update(payload).eq("id",editingInvestmentId)
    : await supabase.from("owner_investment_holdings").insert(payload);
  save.disabled=false;save.textContent=editingInvestmentId?"Save Changes":"Save Holding";
  if(result.error){financeSetMessage("investment-message","Unable to save this holding. Check the details and try again.");return;}
  closeFinanceModal("investment-modal");await loadFinancials();
});
document.querySelector("#investment-section")?.addEventListener("click",async function(event){
  const edit=event.target.closest("[data-edit-investment]");
  const remove=event.target.closest("[data-delete-investment]");
  if(edit){const item=investmentHoldings.find(function(row){return row.id===edit.dataset.editInvestment;});if(item)openInvestmentModal(item);}
  if(remove){
    const item=investmentHoldings.find(function(row){return row.id===remove.dataset.deleteInvestment;});
    if(item&&window.confirm("Delete your "+item.symbol+" holding?")){
      const result=await supabase.from("owner_investment_holdings").delete().eq("id",item.id);
      if(result.error)window.alert("Unable to delete this holding.");else await loadFinancials();
    }
  }
});

// Persist each accordion panel's open/closed state across refreshes.
const dashboardTabs=[...document.querySelectorAll(".dashboard-tab")];
dashboardTabs.forEach(function(tab){
  const saved=localStorage.getItem("jmb-dashboard-tab-"+tab.id);
  if(saved!==null) tab.open=saved==="open";
  tab.addEventListener("toggle",function(){
    localStorage.setItem("jmb-dashboard-tab-"+tab.id,tab.open?"open":"closed");
  });
});

async function initializePortal() {
  const { data: { session } } = await supabase.auth.getSession();
  const isRecovery = window.location.hash.includes("type=recovery");
  if (isRecovery && session) {
    loginPanel.classList.add("portal-hidden");
    dashboardPanel.classList.add("portal-hidden");
    recoveryPanel.classList.remove("portal-hidden");
    return;
  }
  await verifyOwnerAccess();
}

initializePortal();


// Persist the Owner Dashboard's Light / System / Dark appearance preference.
const portalThemeButtons = document.querySelectorAll("#portal-theme-menu [data-theme-choice]");
const portalThemeRoot = document.documentElement;
const portalSavedTheme = (() => {
  try { return localStorage.getItem("jmb-site-theme"); } catch { return null; }
})();
const portalValidThemes = ["light", "system", "dark"];
const portalInitialTheme = portalValidThemes.includes(portalSavedTheme) ? portalSavedTheme : "system";
portalThemeRoot.dataset.theme = portalInitialTheme;

function applyPortalTheme(theme) {
  if (!portalValidThemes.includes(theme)) return;
  portalThemeRoot.dataset.theme = theme;
  portalThemeButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme));
  });
  try { localStorage.setItem("jmb-site-theme", theme); } catch { /* Storage may be unavailable. */ }
}
portalThemeButtons.forEach((button) => {
  button.addEventListener("click", () => applyPortalTheme(button.dataset.themeChoice));
});
applyPortalTheme(portalInitialTheme);

// The selector expands from the bulb and collapses on outside interaction, matching the public site.
const portalThemeControl = document.querySelector(".portal-theme-control");
const portalThemeToggle = portalThemeControl?.querySelector(".theme-toggle");
const portalThemeMenu = document.querySelector("#portal-theme-menu");
if (portalThemeControl && portalThemeToggle && portalThemeMenu) {
  const setPortalThemeMenuOpen = (open) => {
    portalThemeControl.classList.toggle("is-open", open);
    portalThemeToggle.setAttribute("aria-expanded", String(open));
    portalThemeMenu.setAttribute("aria-hidden", String(!open));
    portalThemeMenu.inert = !open;
  };

  portalThemeToggle.addEventListener("click", (event) => {
    event.stopPropagation();
    setPortalThemeMenuOpen(!portalThemeControl.classList.contains("is-open"));
  });
  portalThemeMenu.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => setPortalThemeMenuOpen(false));
  });
  document.addEventListener("click", (event) => {
    if (!portalThemeControl.contains(event.target)) setPortalThemeMenuOpen(false);
  });
  document.addEventListener("focusin", (event) => {
    if (!portalThemeControl.contains(event.target)) setPortalThemeMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && portalThemeControl.classList.contains("is-open")) {
      setPortalThemeMenuOpen(false);
      portalThemeToggle.focus();
    }
  });
}
