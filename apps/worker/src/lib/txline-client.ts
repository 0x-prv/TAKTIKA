import axios from "axios";
import { TXLINE_BASE_URL, API_TOKEN } from "../config/env";

export { TXLINE_BASE_URL, API_TOKEN };

export async function getJWT(): Promise<string> {
  const { data } = await axios.post(`${TXLINE_BASE_URL}/auth/guest/start`);
  return data.token;
}