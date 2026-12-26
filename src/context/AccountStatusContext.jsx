
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback
} from "react";
import { useNavigate } from "react-router-dom";
import { apiGet } from "../utils/api";

const AccountStatusContext = createContext(null);

export function AccountStatusProvider({ children }) {
  const navigate = useNavigate();

  const [suspension, setSuspension] = useState(null);
  const [checking, setChecking] = useState(false);

  const logoutSuspendedUser = useCallback((reason, until) => {
    setSuspension({ reason, until });

    localStorage.removeItem("mintza_token");
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("access_token");

    // Clear the popup only when the user acknowledges it.
  }, []);

  useEffect(() => {
    let active = true;
    let interval;

    const checkAccount = async () => {
      const token =
        localStorage.getItem("mintza_token") ||
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token || checking) return;

      setChecking(true);

      try {
        await apiGet("/api/account/status");
      } catch (error) {
        const data = error.response?.data;

        if (
          active &&
          error.status === 403 &&
          data?.code === "ACCOUNT_SUSPENDED"
        ) {
          logoutSuspendedUser(
            data.reason,
            data.until
          );
        }
      } finally {
        if (active) setChecking(false);
      }
    };

    checkAccount();
    interval = setInterval(checkAccount, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [logoutSuspendedUser]);

  const acknowledgeSuspension = () => {
    setSuspension(null);
    navigate("/auth", { replace: true });
  };

  return (
    <AccountStatusContext.Provider value={{ suspension }}>
      {children}

      {suspension && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/80 p-5">
          <div className="w-full max-w-md rounded-2xl bg-[#181818] p-7 text-center text-white shadow-2xl">
            <div className="mb-4 text-5xl">⚠️</div>

            <h2 className="mb-3 text-2xl font-bold">
              Account Suspended
            </h2>

            <p className="mb-4 text-gray-300">
              {suspension.reason}
            </p>

            {suspension.until && (
              <p className="mb-5 text-sm text-gray-400">
                Suspension ends:{" "}
                {new Date(suspension.until).toLocaleString()}
              </p>
            )}

            <button
              onClick={acknowledgeSuspension}
              className="w-full rounded-xl bg-red-600 px-5 py-3 font-semibold hover:bg-red-700"
            >
              Continue
            </button>
          </div>
        </div>
      )}
    </AccountStatusContext.Provider>
  );
}

export function useAccountStatus() {
  return useContext(AccountStatusContext);
}
