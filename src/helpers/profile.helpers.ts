type BasicUser = {
  name?: string;
  email?: string;
};

export const isProfileComplete = (user: BasicUser | null): boolean => {
  if (!user) return false;
  return Boolean(user.name && user.email);
};
