import { zoneRepository } from './zone.repository.js';
import { CreateZoneInput, UpdateZoneInput } from './zone.schema.js';
import { NotFoundError } from '../../utils/errors.js';

export class ZoneService {
  async getAllZones(departmentId?: string, search?: string) {
    return zoneRepository.findAll(departmentId, search);
  }

  async getZoneById(id: string) {
    const zone = await zoneRepository.findById(id);
    if (!zone) throw new NotFoundError(`Zone with ID ${id}`);
    const ppeRequirements = await zoneRepository.getZonePpeRequirements(id);
    return {
      ...zone,
      ppeRequirements,
    };
  }

  async getZonePpe(zoneId: string) {
    await this.getZoneById(zoneId);
    return zoneRepository.getZonePpeRequirements(zoneId);
  }

  async createZone(input: CreateZoneInput) {
    return zoneRepository.create({
      name: input.name,
      department_id: input.department_id,
      risk_level: input.risk_level,
    });
  }

  async updateZone(id: string, input: UpdateZoneInput) {
    await this.getZoneById(id);
    return zoneRepository.update(id, input);
  }

  async deleteZone(id: string) {
    await this.getZoneById(id);
    return zoneRepository.delete(id);
  }
}

export const zoneService = new ZoneService();
