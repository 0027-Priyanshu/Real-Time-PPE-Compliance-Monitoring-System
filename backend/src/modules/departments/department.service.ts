import { departmentRepository } from './department.repository.js';
import { CreateDepartmentInput, UpdateDepartmentInput } from './department.schema.js';
import { NotFoundError } from '../../utils/errors.js';

export class DepartmentService {
  async getAllDepartments(search?: string) {
    return departmentRepository.findAll(search);
  }

  async getDepartmentById(id: string) {
    const dept = await departmentRepository.findById(id);
    if (!dept) throw new NotFoundError(`Department with ID ${id}`);
    return dept;
  }

  async createDepartment(input: CreateDepartmentInput) {
    return departmentRepository.create({
      name: input.name,
    });
  }

  async updateDepartment(id: string, input: UpdateDepartmentInput) {
    await this.getDepartmentById(id);
    return departmentRepository.update(id, input);
  }

  async deleteDepartment(id: string) {
    await this.getDepartmentById(id);
    return departmentRepository.delete(id);
  }
}

export const departmentService = new DepartmentService();
