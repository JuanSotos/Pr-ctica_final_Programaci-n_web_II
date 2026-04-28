import { z } from 'zod';

const addressSchema = z
  .object({
    street: z.string().trim().optional(),
    number: z.string().trim().optional(),
    postal: z.string().trim().optional(),
    city: z.string().trim().optional(),
    province: z.string().trim().optional()
  })
  .optional();

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(120),
  projectCode: z.string().trim().min(1).max(60),
  client: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Id de cliente invalido'),
  address: addressSchema,
  email: z.string().email().optional(),
  notes: z.string().trim().optional(),
  active: z.boolean().optional()
});

export const updateProjectSchema = createProjectSchema.partial();

export const listProjectsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  client: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  name: z.string().trim().optional(),
  active: z.coerce.boolean().optional(),
  sort: z.string().trim().optional()
});
