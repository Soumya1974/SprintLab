import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import useAuthStore from "../../store/authStore";
import useWorkspaceStore from "../../store/workspaceStore";

export default function GoogleAuthButton({ mode = "signin" }) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setAccessToken = useAuthStore((state) => state.setAccessToken);
  const inviteToken = useAuthStore((state) => state.inviteToken);
  const clearInviteToken = useAuthStore((state) => state.clearInviteToken);
  const setUser = useWorkspaceStore((state) => state.setUser);

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
    return null;
  }

  async function handleSuccess(credentialResponse) {
    const credential = credentialResponse?.credential;
    if (!credential) {
      toast.error("Google sign-in did not return a credential");
      return;
    }

    try {
      setLoading(true);
      const response = await api.post(
        "/api/google-auth",
        { credential },
        { withCredentials: true }
      );

      if (response.status === 200) {
        setAccessToken(response.data.accessToken);

        const userResponse = await api.get("/api/users/profile/get-userdata", {
          withCredentials: true,
        });

        if (userResponse.status === 200) {
          setUser(userResponse.data.user);
        }

        if (inviteToken) {
          try {
            const inviteResponse = await api.post(
              `/api/accept-invitations/${inviteToken}`,
              {},
              { withCredentials: true }
            );

            if (inviteResponse.status === 200) {
              toast.success(inviteResponse.data.message);
            }
          } catch (inviteErr) {
            toast.error(inviteErr.response?.data?.message || "Could not accept invitation");
          } finally {
            clearInviteToken();
          }
        }

        navigate("/dashboard");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Google authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-5">
      <div className="relative flex items-center justify-center mb-4">
        <div className="w-full border-t border-slate-200" />
        <span className="bg-white px-3 text-xs uppercase tracking-wider text-slate-400">
          or
        </span>
      </div>

      <div className={`w-full flex justify-center ${loading ? "pointer-events-none opacity-60" : ""}`}>
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => toast.error("Google sign-in failed")}
          text={mode === "signup" ? "signup_with" : "signin_with"}
          width="360"
        />
      </div>
    </div>
  );
}
