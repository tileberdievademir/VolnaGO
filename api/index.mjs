import { handleApiRequest } from './_app.mjs';

export default async function handler(req, res) {
  await handleApiRequest(req, res);
}
