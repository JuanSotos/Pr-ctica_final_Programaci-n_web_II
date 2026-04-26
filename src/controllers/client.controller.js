import Client from '../models/Client.js';
import AppError from '../utils/AppError.js';

export const createClient = async (req, res, next) => {
  try {
    const company = req.user.company;
    if (!company) throw AppError.badRequest('El usuario no tiene compania asignada');

    const exists = await Client.findOne({ company, cif: req.body.cif });
    if (exists) throw AppError.conflict('Ya existe un cliente con ese CIF en esta compania');

    const client = await Client.create({ ...req.body, user: req.user._id, company });
    res.status(201).json({ client });
  } catch (err) {
    next(err);
  }
};

export const updateClient = async (req, res, next) => {
  try {
    const company = req.user.company;
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company, deleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!client) throw AppError.notFound('Cliente no encontrado');
    res.json({ client });
  } catch (err) {
    next(err);
  }
};

export const listClients = async (req, res, next) => {
  try {
    const company = req.user.company;
    const { page = 1, limit = 10, name, sort = '-createdAt' } = req.validatedQuery || req.query;
    const filter = { company, deleted: false };
    if (name) filter.name = { $regex: name, $options: 'i' };

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Client.find(filter).sort(sort).skip(skip).limit(Number(limit)),
      Client.countDocuments(filter)
    ]);

    res.json({
      data: items,
      currentPage: Number(page),
      totalPages: Math.ceil(total / limit) || 1,
      totalItems: total
    });
  } catch (err) {
    next(err);
  }
};

export const getClient = async (req, res, next) => {
  try {
    const company = req.user.company;
    const client = await Client.findOne({ _id: req.params.id, company, deleted: false });
    if (!client) throw AppError.notFound('Cliente no encontrado');
    res.json({ client });
  } catch (err) {
    next(err);
  }
};

export const deleteClient = async (req, res, next) => {
  try {
    const company = req.user.company;
    const soft = req.query.soft === 'true' || req.query.soft === true;
    const filter = { _id: req.params.id, company };

    if (soft) {
      const client = await Client.findOneAndUpdate(filter, { deleted: true }, { new: true });
      if (!client) throw AppError.notFound('Cliente no encontrado');
      return res.json({ message: 'Cliente archivado', client });
    }

    const result = await Client.findOneAndDelete(filter);
    if (!result) throw AppError.notFound('Cliente no encontrado');
    res.json({ message: 'Cliente eliminado' });
  } catch (err) {
    next(err);
  }
};

export const listArchivedClients = async (req, res, next) => {
  try {
    const company = req.user.company;
    const items = await Client.find({ company, deleted: true }).sort('-updatedAt');
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
};

export const restoreClient = async (req, res, next) => {
  try {
    const company = req.user.company;
    const client = await Client.findOneAndUpdate(
      { _id: req.params.id, company, deleted: true },
      { deleted: false },
      { new: true }
    );
    if (!client) throw AppError.notFound('Cliente archivado no encontrado');
    res.json({ client });
  } catch (err) {
    next(err);
  }
};
