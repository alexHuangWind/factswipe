const USER_ID_KEY = "fs_user_id";

export function getAnonymousUserId(): string {
  const storedUserId = localStorage.getItem(USER_ID_KEY);

  if (storedUserId) {
    return storedUserId;
  }

  const userId = crypto.randomUUID();
  localStorage.setItem(USER_ID_KEY, userId);
  return userId;
}
