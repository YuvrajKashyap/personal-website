export function AdminSignOutButton() {
  return (
    <form method="post" action="/admin/logout">
      <button type="submit" className="admin-sign-out focus-ring">Sign out</button>
    </form>
  );
}
