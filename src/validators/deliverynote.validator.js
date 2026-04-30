import { z } from 'zod';

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Id invalido');

const workerSchema = z.object({
  name: z.string().trim().min(1),
  hours: z.coerce.number().nonnegative()
});

const baseFields = {
  client: objectId,
  project: objectId,
  description: z.string().trim().optional(),
  workDate: z.coerce.date().optional()
};

const materialSchema = z.object({
  format: z.literal('material'),
  material: z.string().trim().min(1, 'Material requerido'),
  quantity: z.coerce.number().nonnegative(),
  unit: z.string().trim().min(1),
  ...baseFields
});

const hoursSchema = z.object({
  format: z.literal('hours'),
  hours: z.coerce.number().nonnegative().optional(),
  workers: z.array(workerSchema).optional(),
  ...baseFields
});

export const createDeliveryNoteSchema = z.discriminatedUnion('format', [materialSchema, hoursSchema])
  .refine(
    (d) => d.format !== 'hours' || (d.hours !== undefined && d.hours > 0) || (d.workers && d.workers.length > 0),
    { message: 'Debe indicar horas o trabajadores' }
  );

export const listDeliveryNotesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  project: objectId.optional(),
  client: objectId.optional(),
  format: z.enum(['material', 'hours']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  sort: z.string().trim().optional()
});
