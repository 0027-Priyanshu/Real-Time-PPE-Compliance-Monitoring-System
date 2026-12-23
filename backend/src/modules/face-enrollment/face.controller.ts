import { FastifyRequest, FastifyReply } from 'fastify';
import { faceService } from './face.service.js';
import { employeeFaceParamSchema } from './face.schema.js';
import { sendSuccess } from '../../utils/response.js';

export class FaceController {
  async enrollFace(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeFaceParamSchema.parse(request.params);

    let buffer: Buffer | undefined;
    let mimeType = 'image/jpeg';

    if (request.isMultipart()) {
      const data = await (request as any).file();
      if (data) {
        buffer = await data.toBuffer();
        mimeType = data.mimetype;
      }
    } else if (request.body && typeof request.body === 'object') {
      const body = request.body as any;
      if (body.image_base64) {
        buffer = Buffer.from(body.image_base64.replace(/^data:image\/\w+;base64,/, ''), 'base64');
      }
    }

    const result = await faceService.enrollFace(id, buffer, mimeType);
    return sendSuccess(reply, result, 200);
  }

  async getStatus(request: FastifyRequest, reply: FastifyReply) {
    const { id } = employeeFaceParamSchema.parse(request.params);
    const result = await faceService.getEmbeddingStatus(id);
    return sendSuccess(reply, result, 200);
  }

  async getAllEmbeddings(_request: FastifyRequest, reply: FastifyReply) {
    const records = await faceService.getAllRegisteredEmbeddings();
    return sendSuccess(reply, records, 200);
  }
}

export const faceController = new FaceController();
