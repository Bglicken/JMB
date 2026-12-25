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

function showMessage(element, message, type = "") {
  element.textContent = message;
  element.className = "portal-message" + (type ? " " + type : "");
}

function showLogin(message = "") {
  loginPanel.classList.remove("portal-hidden");
  dashboardPanel.classList.add("portal-hidden");
  recoveryPanel.classList.add("portal-hidden");
  if (message) showMessage(loginMessage, message, "error");
}

function showDashboard(displayName, email) {
  loginPanel.classList.add("portal-hidden");
  dashboardPanel.classList.remove("portal-hidden");
  recoveryPanel.classList.add("portal-hidden");
  document.querySelector("#owner-greeting").textContent = `Signed in as ${displayName} · ${email}`;
  document.querySelector("#account-email").value = "";
  document.querySelector("#account-password").value = "";
  showMessage(accountMessage, "");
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
    const authorized = await     if (!authorized && !loginMessage.textContent) {
      showMessage(loginMessage, "This account is not authorized to access the owner dashboard.", "error");
    }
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
      await verifyOwnerAccess();
    }
  }

  accountSave.disabled = false;
  accountSave.textContent = "Save Account Changes";
});

verifyOwnerAccess();

const recoveryForm = document.querySelector("#recovery-form");
const recoveryMessage = document.querySelector("#recovery-message");
const recoverySave = document.querySelector("#recovery-save");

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
