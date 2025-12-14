// inside UserContext.jsx
export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);

  const switchUser = (user) => {
    setCurrentUser(user);
    localStorage.setItem("currentUser", JSON.stringify(user));
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem("currentUser");
    // Optionally redirect to login
    window.location.href = "/login";
  };

  return (
    <UserContext.Provider value={{ currentUser, switchUser, logout }}>
      {children}
    </UserContext.Provider>
  );
};
