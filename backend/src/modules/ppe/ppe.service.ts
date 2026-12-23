import { ppeRepository } from './ppe.repository.js';
import {
  CreatePpeItemInput,
  UpdatePpeItemInput,
  UpdateZonePpeRequirementsInput,
} from './ppe.schema.js';
import { NotFoundError } from '../../utils/errors.js';

export class PpeService {
  async getAllPpeItems(search?: string) {
    return ppeRepository.findAll(search);
  }

  async getPpeItemById(id: string) {
    const item = await ppeRepository.findById(id);
    if (!item) throw new NotFoundError(`PPE item with ID ${id}`);
    return item;
  }

  async createPpeItem(input: CreatePpeItemInput) {
    return ppeRepository.create({
      name: input.name,
    });
  }

  async updatePpeItem(id: string, input: UpdatePpeItemInput) {
    await this.getPpeItemById(id);
    return ppeRepository.update(id, input);
  }

  async deletePpeItem(id: string) {
    await this.getPpeItemById(id);
    return ppeRepository.delete(id);
  }

  async setZonePpeRequirements(zoneId: string, input: UpdateZonePpeRequirementsInput) {
    return ppeRepository.setZoneRequirements(zoneId, input.ppe_item_ids);
  }
}

export const ppeService = new PpeService();
