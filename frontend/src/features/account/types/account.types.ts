/** Wire types for `backend/app/features/customers/schemas.py`. */

export type Customer = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
};

export type ProfileInput = {
  firstName: string;
  lastName: string;
  phone: string;
};

export type RegisterInput = ProfileInput & { email: string; password: string };
