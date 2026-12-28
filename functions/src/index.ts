import * as admin from 'firebase-admin';
import { onRequest } from 'firebase-functions/v2/https';
import { PklApiController } from './presentation/controllers/PklApiController';

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const apiController = new PklApiController(admin.firestore());

export const api = onRequest(
  { region: 'asia-southeast2' },
  apiController.expressApp
);
