import { FastifyRequest, FastifyReply } from 'fastify';
import { departmentService } from './department.service.js';
import {
  createDepartmentSchema,
  updateDepartmentSchema,
  departmentIdParamSchema,
} from './department.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class DepartmentController {
  async getAll(request: FastifyRequest, reply: FastifyReply) {
    const { search } = request.query as { search?: string };
    const departments = await departmentService.getAllDepartments(search);
    return sendSuccess(reply, departments, 200);
  }

  async getById(request: FastifyRequest, reply: FastifyReply) {
    const { id } = departmentIdParamSchema.parse(request.params);
    const department = await departmentService.getDepartmentById(id);
    return sendSuccess(reply, department, 200);
  }

  async create(request: FastifyRequest, reply: FastifyReply) {
    const validated = createDepartmentSchema.parse(request.body);
    const created = await departmentService.createDepartment(validated);
    return sendSuccess(reply, created, 201);
  }

  async update(request: FastifyRequest, reply: FastifyReply) {
    const { id } = departmentIdParamSchema.parse(request.params);
    const validated = updateDepartmentSchema.parse(request.body);
    const updated = await departmentService.updateDepartment(id, validated);
    return sendSuccess(reply, updated, 200);
  }

  async delete(request: FastifyRequest, reply: FastifyReply) {
    const { id } = departmentIdParamSchema.parse(request.params);
    const deleted = await departmentService.deleteDepartment(id);
    return sendSuccess(reply, deleted, 200);
  }
}

export const departmentController = new DepartmentController();
