import DeliveryNote from '../models/DeliveryNote.js';
import Project from '../models/Project.js';
import Client from '../models/Client.js';
import AppError from '../utils/AppError.js';
import { generateDeliveryNotePdf } from '../services/pdf.service.js';

export const createDeliveryNote = async (req, res, next) => {
  try {
    const company = req.user.company;
    if (!company) throw AppError.badRequest('El usuario no tiene compania asignada');

    const project = await Project.findOne({ _id: req.body.project, company, deleted: false });
    if (!project) throw AppError.notFound('Proyecto no existe en esta compania');

    const client = await Client.findOne({ _id: req.body.client, company, deleted: false });
    if (!client) throw AppError.notFound('Cliente no existe en esta compania');

    const note = await DeliveryNote.create({ ...req.body, user: req.user._id, company });
    res.status(201).json({ deliveryNote: note });
  } catch (err) {
    next(err);
  }
};

export const listDeliveryNotes = async (req, res, next) => {
  try {
    const company = req.user.company;
    const { page = 1, limit = 10, project, client, format, from, to, sort = '-workDate' } = req.validatedQuery || req.query;
    const filter = { company, deleted: false };
    if (project) filter.project = project;
    if (client) filter.client = client;
    if (format) filter.format = format;
    if (from || to) {
      filter.workDate = {};
      if (from) filter.workDate.$gte = new Date(from);
      if (to) filter.workDate.$lte = new Date(to);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      DeliveryNote.find(filter)
        .populate('client', 'name cif')
        .populate('project', 'name projectCode')
        .sort(sort)
        .skip(skip)
        .limit(Number(limit)),
      DeliveryNote.countDocuments(filter)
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

export const getDeliveryNote = async (req, res, next) => {
  try {
    const company = req.user.company;
    const note = await DeliveryNote.findOne({ _id: req.params.id, company, deleted: false })
      .populate('user', 'name lastName email')
      .populate('client')
      .populate('project');
    if (!note) throw AppError.notFound('Albaran no encontrado');
    res.json({ deliveryNote: note });
  } catch (err) {
    next(err);
  }
};

export const downloadDeliveryNotePdf = async (req, res, next) => {
  try {
    const company = req.user.company;
    const note = await DeliveryNote.findOne({ _id: req.params.id, company, deleted: false })
      .populate('user', 'name lastName email')
      .populate('client')
      .populate('project');
    if (!note) throw AppError.notFound('Albaran no encontrado');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="albaran-${note._id}.pdf"`);
    const stream = generateDeliveryNotePdf(note);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
};

export const deleteDeliveryNote = async (req, res, next) => {
  try {
    const company = req.user.company;
    const note = await DeliveryNote.findOneAndUpdate(
      { _id: req.params.id, company, deleted: false },
      { deleted: true },
      { new: true }
    );
    if (!note) throw AppError.notFound('Albaran no encontrado');
    res.json({ message: 'Albaran eliminado' });
  } catch (err) {
    next(err);
  }
};
