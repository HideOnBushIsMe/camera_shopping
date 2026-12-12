import { jwtDecode } from "jwt-decode";
import userApi from "../userApi";

/**
 * Redirects authenticated user based on role and optional returnToDetailId target.
 */
export function navigateAfterAuth({ user, navigate, location }) {
  if (user?.role === "admin") {
    navigate("/detail");
    return;
  }

  const returnId =
    location?.state?.returnToDetailId ||
    sessionStorage.getItem("returnToDetailId");

  if (returnId) {
    sessionStorage.removeItem("returnToDetailId");
    navigate("/", {
      state: { returnToDetailId: returnId },
      replace: true,
    });
  } else {
    navigate("/");
  }
}

/**
 * Decodes Google ID token credential and finds or creates the corresponding MockAPI user.
 */
export async function authenticateWithGoogleCredential(credential) {
  if (!credential) {
    throw new Error("Missing Google credential token.");
  }

  const decoded = jwtDecode(credential);
  const rawEmail = decoded?.email;
  if (!rawEmail) {
    throw new Error("Google account did not return an email address.");
  }
  if (decoded.email_verified === false) {
    throw new Error("Google email address is not verified.");
  }

  const normalizedEmail = rawEmail.trim().toLowerCase();
  const displayName = (decoded.name || normalizedEmail.split("@")[0]).trim();
  const avatarUrl = decoded.picture || "";
  const googleSub = decoded.sub || "";

  const res = await userApi.get("/");
  const users = Array.isArray(res.data) ? res.data : [];
  const existingUser = users.find(
    (u) => u.username?.trim().toLowerCase() === normalizedEmail,
  );

  if (existingUser) {
    const needsProfileSync =
      (!existingUser.avatar && avatarUrl) ||
      (!existingUser.googleId && googleSub);

    if (!needsProfileSync) {
      return existingUser;
    }

    const syncedPayload = {
      ...existingUser,
      avatar: existingUser.avatar || avatarUrl,
      googleId: existingUser.googleId || googleSub,
    };

    try {
      const updateRes = await userApi.put(`/${existingUser.id}`, syncedPayload);
      return updateRes.data || syncedPayload;
    } catch {
      // Keep login resilient even if MockAPI profile sync fails
      return syncedPayload;
    }
  }

  const newUser = {
    name: displayName,
    username: normalizedEmail,
    role: "customer",
    avatar: avatarUrl,
    googleId: googleSub,
    authProvider: "google",
  };

  const createRes = await userApi.post("/", newUser);
  return createRes.data || newUser;
}
