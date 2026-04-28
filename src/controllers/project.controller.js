import Project from '../models/Project.js';
import Client from '../models/Client.js';
import AppError from '../utils/AppError.js';

export const createProject = async (req, res, next) => {
  try {
    const company = req.user.company;
    if (!company) throw AppError.badRequest('El usuario no tiene compania asignada');

    const client = await Client.findOne({ _id: req.body.client, company, deleted: false });
    if (!client) throw AppError.notFound('Cliente no existe en esta compania');

    const exists = await Project.findOne({ company, projectCode: req.body.projectCode });
    if (exists) throw AppError.conflict('Ya existe un proyecto con ese codigo');

    const project = await Project.create({ ...req.body, user: req.user._id, company });
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
};

export const updateProject = async (req, res, next) => {
  try {
    const company = req.user.company;
    if (req.body.client) {
      const client = await Client.findOne({ _id: req.body.client, company, deleted: false });
      if (!client) throw AppError.notFound('Cliente no existe en esta compania');
    }
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company, deleted: false },
      req.body,
      { new: true, runValidators: true }
    );
    if (!project) throw AppError.notFound('Proyecto no encontrado');
    res.json({ project });
  } catch (err) {
    next(err);
  }
};

export const listProjects = async (req, res, next) => {
  try {
    const company = req.user.company;
    const { page = 1, limit = 10, client, name, active, sort = '-createdAt' } = req.validatedQuery || req.query;
    const filter = { company, deleted: false };
    if (client) filter.client = client;
    if (name) filter.name = { $regex: name, $options: 'i' };
    if (active !== undefined) filter.active = active === true || active === 'true';

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      Project.find(filter).populate('client', 'name cif').sort(sort).skip(skip).limit(Number(limit)),
      Project.countDocuments(filter)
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

export const getProject = async (req, res, next) => {
  try {
    const company = req.user.company;
    const project = await Project.findOne({ _id: req.params.id, company, deleted: false }).populate('client');
    if (!project) throw AppError.notFound('Proyecto no encontrado');
    res.json({ project });
  } catch (err) {
    next(err);
  }
};

export const deleteProject = async (req, res, next) => {
  try {
    const company = req.user.company;
    const soft = req.query.soft === 'true' || req.query.soft === true;
    const filter = { _id: req.params.id, company };

    if (soft) {
      const project = await Project.findOneAndUpdate(filter, { deleted: true }, { new: true });
      if (!project) throw AppError.notFound('Proyecto no encontrado');
      return res.json({ message: 'Proyecto archivado', project });
    }

    const result = await Project.findOneAndDelete(filter);
    if (!result) throw AppError.notFound('Proyecto no encontrado');
    res.json({ message: 'Proyecto eliminado' });
  } catch (err) {
    next(err);
  }
};

export const listArchivedProjects = async (req, res, next) => {
  try {
    const company = req.user.company;
    const items = await Project.find({ company, deleted: true }).sort('-updatedAt');
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
};

export const restoreProject = async (req, res, next) => {
  try {
    const company = req.user.company;
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, company, deleted: true },
      { deleted: false },
      { new: true }
    );
    if (!project) throw AppError.notFound('Proyecto archivado no encontrado');
    res.json({ project });
  } catch (err) {
    next(err);
  }
};
