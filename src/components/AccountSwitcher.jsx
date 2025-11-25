import { useState, useContext } from "react";
import { UserContext } from "../context/UserContext";

export default function AccountSwitcher() {
  const { currentUser, switchUser, logout } = useContext(UserContext);
  const [open, setOpen] = useState(false);

  // Example list of accounts (you can fetch this from backend)
  const accounts = JSON.parse(localStorage.getItem("userAccounts")) || [];

  const handleSwitch = (user) => {
    switchUser(user);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="px-3 py-1 bg-gray-700 rounded hover:bg-gray-600"
      >
        {currentUser?.username || "Account"}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-gray-800 text-white rounded shadow-lg z-50">
          <div className="p-2 border-b border-gray-700 font-semibold">Switch Account</div>
          {accounts.map((user) => (
            <button
              key={user.id}
              onClick={() => handleSwitch(user)}
              className="w-full text-left px-3 py-2 hover:bg-gray-700"
            >
              {user.username}
            </button>
          ))}

          <div className="p-2 border-t border-gray-700">
            <button
              onClick={() => alert("Redirect to login/add account page")}
              className="w-full text-left px-3 py-2 hover:bg-gray-700"
            >
              Add Account
            </button>
            <button
              onClick={() => logout()}
              className="w-full text-left px-3 py-2 hover:bg-gray-700 text-red-400"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
