import { FastifyRequest, FastifyReply } from 'fastify';
import { employeeService } from './employee.service.js';
import {
  createEmployeeSchema,
  updateEmployeeSchema,
  employeeQuerySchema,
  employeeIdParamSchema,
} from './employee.schema.js';
import { sendSuccess, sendPaginated } from '../../utils/response.js';
import { BadRequestError } from '../../utils/errors.js';

export class EmployeeController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const query = employeeQuerySchema.parse(request.query);
    const result = await employeeService.getEmployees(query);
    return sendPaginated(reply, result, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeIdParamSchema.parse(request.params);
    const employee = await employeeService.getEmployeeById(id);
    return sendSuccess(reply, employee, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createEmployeeSchema.parse(request.body);
    const created = await employeeService.createEmployee(validated);
    return sendSuccess(reply, created, 201);
  }

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeIdParamSchema.parse(request.params);
    const validated = updateEmployeeSchema.parse(request.body);
    const updated = await employeeService.updateEmployee(id, validated);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeIdParamSchema.parse(request.params);
    const deleted = await employeeService.deleteEmployee(id);
    return sendSuccess(reply, deleted, 200);
  }

  async uploadPhoto(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeIdParamSchema.parse(request.params);
    const data = await (request as any).file();

    if (!data) {
      throw new BadRequestError('No image file provided in multipart request');
    }

    const buffer = await data.toBuffer();
    const result = await employeeService.uploadPhoto(
      id,
      buffer,
      data.mimetype,
      data.filename || 'face.jpg'
    );

    return sendSuccess(reply, result, 200);
  }
}

export const employeeController = new EmployeeController();
