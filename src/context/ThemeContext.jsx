<div className="mt-4">
  <label className="font-semibold">Theme</label>
  <select
    className="w-full p-3 rounded bg-gray-800 border border-gray-600 mt-1"
    value={theme}
    onChange={(e) => setTheme(e.target.value)}
  >
    <option value="system">System Default</option>
    <option value="dark">Dark</option>
    <option value="light">Light</option>
    <option value="blue">Blue</option>
    <option value="green">Green</option>
    <option value="yellow">Yellow</option>
    <option value="red">Red</option>
    <option value="purple">Purple</option>
    <option value="black">Blackout</option>
  </select>
</div>
