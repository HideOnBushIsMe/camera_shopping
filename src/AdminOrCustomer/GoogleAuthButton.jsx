import { GoogleLogin } from "@react-oauth/google";
import { authenticateWithGoogleCredential } from "./authUtils";

/**
 * Reusable Google Sign-In button synced with MockAPI user records.
 */
export default function GoogleAuthButton({
  onSuccessUser,
  onError,
  onLoadingChange,
  disabled = false,
  text = "continue_with",
}) {
  const hasClientId = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

  const handleSuccess = async (credentialResponse) => {
    onLoadingChange?.(true);
    try {
      const user = await authenticateWithGoogleCredential(
        credentialResponse?.credential,
      );
      onSuccessUser?.(user);
    } catch (err) {
      console.error("Google authentication error:", err);
      onError?.(
        err?.message ||
          "Unable to sign in with Google right now. Please try again!",
      );
    } finally {
      onLoadingChange?.(false);
    }
  };

  const handleError = () => {
    onError?.("Google Sign-In was cancelled or failed. Please try again.");
  };

  return (
    <>
      <div className="auth-divider">
        <span>OR</span>
      </div>

      {hasClientId ? (
        <div
          className={`google-login-wrapper ${disabled ? "is-disabled" : ""}`}
        >
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={handleError}
            text={text}
            theme="outline"
            size="large"
            shape="rectangular"
          />
        </div>
      ) : (
        <div className="google-missing-config">
          Google Sign-In is not configured (missing VITE_GOOGLE_CLIENT_ID).
        </div>
      )}
    </>
  );
}
