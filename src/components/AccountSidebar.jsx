import { useContext } from "react";
import { UserContext } from "../context/UserContext";

export default function AccountSidebar({ isOpen, onClose }) {
  const { currentUser, switchUser, logout } = useContext(UserContext);

  const accounts = JSON.parse(localStorage.getItem("userAccounts")) || [];

  return (
    <>
      {/* Background Blur Overlay */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 
          ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}
        onClick={onClose}
      />

      {/* Sidebar Panel */}
      <div
        className={`fixed top-0 right-0 h-full w-72 bg-gray-900 text-white shadow-xl p-5 
        transform transition-transform duration-300 
        ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        <h2 className="text-xl font-bold mb-5">Account</h2>

        {/* Current User */}
        <div className="mb-4 p-3 rounded bg-gray-800">
          <p className="font-semibold">Logged in as:</p>
          <p className="text-blue-400">@{currentUser?.username}</p>
        </div>

        {/* Other Accounts */}
        <div className="mt-4">
          <p className="text-gray-400 mb-2">Switch Account</p>
          {accounts.map((user) => (
            <button
              key={user.id}
              onClick={() => {
                switchUser(user);
                onClose();
              }}
              className="w-full text-left px-3 py-2 mb-1 bg-gray-800 hover:bg-gray-700 rounded"
            >
              @{user.username}
            </button>
          ))}

          {/* Add Account */}
          <button
            onClick={() => (window.location.href = "/login")}
            className="w-full text-left px-3 py-2 mt-3 bg-blue-600 hover:bg-blue-500 rounded"
          >
            + Add Account
          </button>

          {/* Logout */}
          <button
            onClick={logout}
            className="w-full text-left px-3 py-2 mt-3 bg-red-600 hover:bg-red-500 rounded"
          >
            Log Out
          </button>
        </div>
      </div>
    </>
  );
}
