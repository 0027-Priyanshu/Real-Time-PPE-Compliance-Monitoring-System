import { employeeRepository } from './employee.repository.js';
import {
  CreateEmployeeInput,
  UpdateEmployeeInput,
  EmployeeQueryInput,
} from './employee.schema.js';
import { NotFoundError, ConflictError } from '../../utils/errors.js';
import { storageService } from '../../integrations/supabase/storage.service.js';

export class EmployeeService {
  async getEmployees(query: EmployeeQueryInput) {
    const result = await employeeRepository.findPaginated(query);
    // Enrich photo paths with public URLs if configured
    const enriched = result.items.map((emp) => ({
      ...emp,
      photoUrl: emp.photo_storage_path
        ? emp.photo_storage_path.startsWith('http')
          ? emp.photo_storage_path
          : storageService.getPublicUrl(emp.photo_storage_path)
        : null,
    }));

    return {
      items: enriched,
      pagination: result.pagination,
    };
  }

  async getEmployeeById(id: string) {
    const emp = await employeeRepository.findById(id);
    if (!emp) throw new NotFoundError(`Employee with ID ${id}`);

    return {
      ...emp,
      photoUrl: emp.photo_storage_path
        ? emp.photo_storage_path.startsWith('http')
          ? emp.photo_storage_path
          : storageService.getPublicUrl(emp.photo_storage_path)
        : null,
    };
  }

  async createEmployee(input: CreateEmployeeInput) {
    let employeeCode = input.employee_code;
    const existing = await employeeRepository.findByCode(employeeCode);
    if (existing) {
      employeeCode = `${input.employee_code}-${Math.floor(100 + Math.random() * 900)}`;
    }

    return employeeRepository.create({
      employee_code: employeeCode,
      name: input.name,
      designation: input.designation || 'Worker',
      department_name: input.department_name || null,
      joining_date: input.joining_date || null,
      email: input.email || null,
      phone: input.phone || null,
      whatsapp_opt_in: input.whatsapp_opt_in,
      rfid_badge_id: input.rfid_badge_id || null,
      department_id: input.department_id || null,
      zone_id: input.zone_id || null,
      supervisor_id: input.supervisor_id || null,
      photo_storage_path: input.photo_storage_path || null,
      status: input.status,
    });
  }

  async updateEmployee(id: string, input: UpdateEmployeeInput) {
    await this.getEmployeeById(id);

    if (input.employee_code) {
      const existing = await employeeRepository.findByCode(input.employee_code);
      if (existing && existing.id !== id) {
        throw new ConflictError(`Employee with code '${input.employee_code}' already exists`);
      }
    }

    return employeeRepository.update(id, input as any);
  }

  async deleteEmployee(id: string) {
    await this.getEmployeeById(id);
    return employeeRepository.delete(id);
  }

  async uploadPhoto(employeeId: string, fileBuffer: Buffer, contentType: string, filename: string) {
    await this.getEmployeeById(employeeId);
    const storagePath = storageService.getEmployeePhotoPath(employeeId, filename);
    await storageService.uploadFile({
      path: storagePath,
      fileBuffer,
      contentType,
    });

    await employeeRepository.update(employeeId, {
      photo_storage_path: storagePath,
    });

    return {
      storagePath,
      url: storageService.getPublicUrl(storagePath),
    };
  }
}

export const employeeService = new EmployeeService();
