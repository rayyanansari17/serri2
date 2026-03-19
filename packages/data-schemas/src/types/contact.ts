import { Types } from 'mongoose';

export interface IContact {
  _id?: Types.ObjectId;
  userId: Types.ObjectId;
  name?: string;
  company?: string;
  role?: string;
  email?: string;
  notes?: string;
  attributes?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
}
