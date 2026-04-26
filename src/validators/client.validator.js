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

export const createClientSchema = z.object({
  name: z.string().trim().min(1, 'Nombre requerido').max(120),
  cif: z.string().trim().min(8, 'CIF invalido').max(20),
  email: z.string().email('Email invalido').optional(),
  phone: z.string().trim().optional(),
  address: addressSchema
});

export const updateClientSchema = createClientSchema.partial();

export const listClientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  name: z.string().trim().optional(),
  sort: z.string().trim().optional()
});
