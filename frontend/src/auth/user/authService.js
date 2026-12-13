const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
const AUTH_STORAGE_KEY = "gramsetu.auth";
const AUTH_CHANGE_EVENT = "gramsetu:auth-change";

function getStoredAuth() {
  const storedAuth =
    window.sessionStorage.getItem(AUTH_STORAGE_KEY) ||
    window.localStorage.getItem(AUTH_STORAGE_KEY);

  if (!storedAuth) {
    return null;
  }

  try {
    const auth = JSON.parse(storedAuth);
    return typeof auth?.token === "string" && auth.user ? auth : null;
  } catch {
    return null;
  }
}

export function getAuthenticatedUser() {
  return getStoredAuth()?.user || null;
}

export function getAuthToken() {
  return getStoredAuth()?.token || null;
}

export async function updateUserProfile(profile) {
  const auth = getStoredAuth();
  if (!auth) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/auth/me`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${auth.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profile),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to connect to Gramsetu. Check that the backend is running.");
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success || !result.data?.user) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  const storage = window.localStorage.getItem(AUTH_STORAGE_KEY)
    ? window.localStorage
    : window.sessionStorage;
  storage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ ...auth, user: result.data.user }),
  );
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));

  return result.data.user;
}

async function submitAuthRequest(
  endpoint,
  payload,
  rememberMe = false,
  requiredRole,
) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to connect to Gramsetu. Check that the backend is running.");
    }

    throw error;
  }

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || `Request failed (${response.status}).`);
  }

  if (!result.token || !result.data?.user) {
    throw new Error("The server returned an invalid authentication response.");
  }

  if (requiredRole && result.data.user.role !== requiredRole) {
    throw new Error("This account does not have administrator access.");
  }

  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  const storage = rememberMe ? window.localStorage : window.sessionStorage;
  storage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ token: result.token, user: result.data.user }),
  );
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));

  return result.data.user;
}

export function loginUser(credentials, rememberMe) {
  return submitAuthRequest("login", credentials, rememberMe);
}

export function loginAdmin(credentials, rememberMe) {
  return submitAuthRequest("login", credentials, rememberMe, "admin");
}

export function registerUser(account) {
  return submitAuthRequest("register", account);
}

export function logoutUser() {
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
  window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export async function submitArtisanApplication(application) {
  const auth = getStoredAuth();
  if (!auth) {
    throw new Error("Sign in again before submitting your artisan application.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/artisans/verification`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.token}`,
      },
      body: application,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Unable to connect to Gramsetu. Check that the backend is running.");
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || `Application submission failed (${response.status}).`,
    );
  }

  return result.data;
}

export async function submitSHGProfile(profile) {
  const auth = getStoredAuth();
  if (!auth) {
    throw new Error("Sign in again before submitting your SHG profile.");
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}/shgs/profile`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(profile),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to connect to Gramsetu. Check that the backend is running.",
        { cause: error },
      );
    }

    throw error;
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || `SHG profile submission failed (${response.status}).`,
    );
  }

  return result.data;
}
